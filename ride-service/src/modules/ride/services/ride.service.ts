import {
  Injectable, NotFoundException, BadRequestException, Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Ride, RideDocument, RideStatus } from '../schemas/ride.schema';
import { OfferRideDto, SearchRideDto, UpdateRideStatusDto } from '../dto/ride.dto';
import { KafkaProducerService } from '../../../kafka/kafka-producer.service';

const TOPICS = {
  RIDE_OFFERED: 'voya.ride.offered',
  RIDE_UPDATED: 'voya.ride.updated',
  RIDE_CANCELLED: 'voya.ride.cancelled',
  RIDE_COMPLETED: 'voya.ride.completed',
  RIDE_SEAT_UPDATED: 'voya.ride.seat.updated',
};

@Injectable()
export class RideService {
  private readonly logger = new Logger(RideService.name);

  constructor(
    @InjectModel(Ride.name) private rideModel: Model<RideDocument>,
    private kafkaProducer: KafkaProducerService,
  ) {}

  async offerRide(dto: OfferRideDto): Promise<Ride> {
    const rideId = uuidv4();

    const ride = new this.rideModel({
      rideId,
      ...dto,
      availableSeats: dto.totalSeats,
      departureTime: new Date(dto.departureTime),
      status: 'OPEN',
      bookedBy: [],
    });

    const saved = await ride.save();
    this.logger.log(`Ride offered: ${rideId} by ${dto.offeredBy}`);

    await this.kafkaProducer.publish(TOPICS.RIDE_OFFERED, {
      eventId: uuidv4(),
      eventType: 'RIDE_OFFERED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        rideId: saved.rideId,
        offeredBy: saved.offeredBy,
        vehicleType: saved.vehicleType,
        vehicleNumber: saved.vehicleNumber,
        route: saved.route,
        departureTime: saved.departureTime,
        availableSeats: saved.availableSeats,
        totalSeats: saved.totalSeats,
        notes: saved.notes,
      },
    }, rideId);

    return saved;
  }

  async searchRides(query: SearchRideDto): Promise<Ride[]> {
    const filter: any = { status: 'OPEN', availableSeats: { $gte: query.seatsNeeded || 1 } };

    if (query.from) {
      filter['route.from'] = { $regex: query.from, $options: 'i' };
    }
    if (query.to) {
      filter['route.to'] = { $regex: query.to, $options: 'i' };
    }
    if (query.vehicleType) {
      filter.vehicleType = query.vehicleType;
    }
    if (query.date) {
      const start = new Date(query.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(query.date);
      end.setHours(23, 59, 59, 999);
      filter.departureTime = { $gte: start, $lte: end };
    }

    return this.rideModel.find(filter).sort({ departureTime: 1 }).exec();
  }

  async findAll(): Promise<Ride[]> {
    return this.rideModel.find().sort({ createdAt: -1 }).exec();
  }

  async findByRideId(rideId: string): Promise<Ride> {
    const ride = await this.rideModel.findOne({ rideId }).exec();
    if (!ride) throw new NotFoundException(`Ride ${rideId} not found`);
    return ride;
  }

  async findByEmployee(empId: string): Promise<Ride[]> {
    return this.rideModel.find({ offeredBy: empId }).sort({ createdAt: -1 }).exec();
  }

  async findBookedByEmployee(empId: string): Promise<Ride[]> {
    return this.rideModel.find({ bookedBy: empId }).sort({ createdAt: -1 }).exec();
  }

  async updateRideStatus(rideId: string, status: RideStatus): Promise<Ride> {
    const ride = await this.rideModel
      .findOneAndUpdate({ rideId }, { status }, { new: true })
      .exec();
    if (!ride) throw new NotFoundException(`Ride ${rideId} not found`);

    await this.kafkaProducer.publish(TOPICS.RIDE_UPDATED, {
      eventId: uuidv4(),
      eventType: 'RIDE_UPDATED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: { rideId, status, availableSeats: ride.availableSeats },
    });

    return ride;
  }

  async cancelRide(rideId: string, empId: string): Promise<Ride> {
    const ride = await this.findByRideId(rideId);

    if (ride.offeredBy !== empId) {
      throw new BadRequestException('Only the ride offerer can cancel this ride');
    }
    if (['COMPLETED', 'CANCELLED'].includes(ride.status)) {
      throw new BadRequestException(`Ride is already ${ride.status}`);
    }

    const updated = await this.rideModel
      .findOneAndUpdate({ rideId }, { status: 'CANCELLED' }, { new: true })
      .exec();

    await this.kafkaProducer.publish(TOPICS.RIDE_CANCELLED, {
      eventId: uuidv4(),
      eventType: 'RIDE_CANCELLED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: { rideId, cancelledBy: empId, bookedBy: ride.bookedBy },
    });

    return updated;
  }

  async decrementSeats(rideId: string, seats: number): Promise<void> {
    const result = await this.rideModel.findOneAndUpdate(
      { rideId, availableSeats: { $gte: seats } },
      {
        $inc: { availableSeats: -seats },
        $set: {
          status: {
            $cond: {
              if: { $lte: ['$availableSeats', seats] },
              then: 'FULL',
              else: 'OPEN',
            },
          },
        },
      },
      { new: true },
    ).exec();

    if (result && result.availableSeats === 0) {
      await this.rideModel.findOneAndUpdate({ rideId }, { status: 'FULL' }).exec();
    }

    await this.kafkaProducer.publish(TOPICS.RIDE_SEAT_UPDATED, {
      eventId: uuidv4(),
      eventType: 'RIDE_SEAT_UPDATED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: { rideId, seatsDecremented: seats },
    });
  }

  async incrementSeats(rideId: string, seats: number): Promise<void> {
    await this.rideModel.findOneAndUpdate(
      { rideId },
      { $inc: { availableSeats: seats }, status: 'OPEN' },
    ).exec();
  }
}
