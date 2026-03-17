import {
  Injectable, NotFoundException, BadRequestException,
  ConflictException, Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Booking, BookingStatus } from '../entities/booking.entity';
import { BookingAudit } from '../entities/booking-audit.entity';
import { CreateBookingDto, UpdateBookingDto } from '../dto/booking.dto';
import { KafkaProducerService } from '../../../kafka/kafka-producer.service';

const TOPICS = {
  BOOKING_REQUESTED: 'voya.booking.requested',
  BOOKING_CONFIRMED: 'voya.booking.confirmed',
  BOOKING_CANCELLED: 'voya.booking.cancelled',
  BOOKING_COMPLETED: 'voya.booking.completed',
  NOTIFICATION_EMAIL: 'voya.notification.email',
};

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(
    @InjectRepository(Booking) private bookingRepo: Repository<Booking>,
    @InjectRepository(BookingAudit) private auditRepo: Repository<BookingAudit>,
    private kafkaProducer: KafkaProducerService,
  ) {}

  // ── Book a ride ─────────────────────────────────────────────
  async bookRide(dto: CreateBookingDto, rideDetails: any): Promise<Booking> {
    // Prevent double booking
    const existing = await this.bookingRepo.findOne({
      where: {
        rideId: dto.rideId,
        bookerEmpId: dto.bookerEmpId,
        status: 'CONFIRMED',
      },
    });
    if (existing) {
      throw new ConflictException('You have already booked this ride');
    }

    // Prevent self-booking
    if (rideDetails.offeredBy === dto.bookerEmpId) {
      throw new BadRequestException('You cannot book your own ride');
    }

    if (rideDetails.availableSeats < (dto.seatsRequested || 1)) {
      throw new BadRequestException(
        `Only ${rideDetails.availableSeats} seat(s) available`,
      );
    }

    const bookingId = uuidv4();
    const booking = this.bookingRepo.create({
      id: bookingId,
      rideId: dto.rideId,
      bookerEmpId: dto.bookerEmpId,
      offererEmpId: rideDetails.offeredBy,
      status: 'PENDING',
      pickupPoint: dto.pickupPoint,
      seatsBooked: dto.seatsRequested || 1,
      routeFrom: rideDetails.route?.from,
      routeTo: rideDetails.route?.to,
      departureTime: new Date(rideDetails.departureTime),
    });

    const saved = await this.bookingRepo.save(booking);
    this.logger.log(`Booking created: ${bookingId}`);

    // Publish booking requested event
    const event = {
      eventId: uuidv4(),
      eventType: 'BOOKING_REQUESTED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        bookingId,
        rideId: dto.rideId,
        bookerEmpId: dto.bookerEmpId,
        offererEmpId: rideDetails.offeredBy,
        seatsRequested: dto.seatsRequested || 1,
        pickupPoint: dto.pickupPoint,
        route: rideDetails.route,
        departureTime: rideDetails.departureTime,
      },
    };

    await this.kafkaProducer.publish(TOPICS.BOOKING_REQUESTED, event, bookingId);

    // Audit
    await this.auditRepo.save({
      bookingId,
      eventType: 'BOOKING_REQUESTED',
      eventData: event.payload,
      kafkaTopic: TOPICS.BOOKING_REQUESTED,
    });

    return saved;
  }

  // ── Confirm booking (offerer accepts) ───────────────────────
  async confirmBooking(bookingId: string, offererEmpId: string): Promise<Booking> {
    const booking = await this.findById(bookingId);

    if (booking.offererEmpId !== offererEmpId) {
      throw new BadRequestException('Only the ride offerer can confirm this booking');
    }
    if (booking.status !== 'PENDING') {
      throw new BadRequestException(`Booking is already ${booking.status}`);
    }

    booking.status = 'CONFIRMED';
    const saved = await this.bookingRepo.save(booking);

    const event = {
      eventId: uuidv4(),
      eventType: 'BOOKING_CONFIRMED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        bookingId,
        rideId: booking.rideId,
        bookerEmpId: booking.bookerEmpId,
        offererEmpId: booking.offererEmpId,
        confirmedSeats: booking.seatsBooked,
        departureTime: booking.departureTime,
        route: { from: booking.routeFrom, to: booking.routeTo },
      },
    };

    await this.kafkaProducer.publish(TOPICS.BOOKING_CONFIRMED, event, bookingId);

    // Notification to booker
    await this.kafkaProducer.publish(TOPICS.NOTIFICATION_EMAIL, {
      eventId: uuidv4(),
      eventType: 'NOTIFICATION',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        recipientEmpId: booking.bookerEmpId,
        subject: '✅ Voya Carpool — Ride Booking Confirmed!',
        message: `Your booking for the ride from ${booking.routeFrom} to ${booking.routeTo} has been confirmed.`,
        type: 'BOOKING_CONFIRMED',
        metadata: { bookingId, rideId: booking.rideId },
      },
    });

    await this.auditRepo.save({
      bookingId,
      eventType: 'BOOKING_CONFIRMED',
      eventData: event.payload,
      kafkaTopic: TOPICS.BOOKING_CONFIRMED,
    });

    return saved;
  }

  // ── Cancel booking ──────────────────────────────────────────
  async cancelBooking(bookingId: string, empId: string): Promise<Booking> {
    const booking = await this.findById(bookingId);

    if (booking.bookerEmpId !== empId && booking.offererEmpId !== empId) {
      throw new BadRequestException('You are not authorized to cancel this booking');
    }
    if (['CANCELLED', 'COMPLETED'].includes(booking.status)) {
      throw new BadRequestException(`Booking is already ${booking.status}`);
    }

    booking.status = 'CANCELLED';
    const saved = await this.bookingRepo.save(booking);

    const event = {
      eventId: uuidv4(),
      eventType: 'BOOKING_CANCELLED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        bookingId,
        rideId: booking.rideId,
        bookerEmpId: booking.bookerEmpId,
        offererEmpId: booking.offererEmpId,
        seatsBooked: booking.seatsBooked,
        cancelledBy: empId,
      },
    };

    await this.kafkaProducer.publish(TOPICS.BOOKING_CANCELLED, event, bookingId);

    await this.auditRepo.save({
      bookingId,
      eventType: 'BOOKING_CANCELLED',
      eventData: event.payload,
      kafkaTopic: TOPICS.BOOKING_CANCELLED,
    });

    return saved;
  }

  // ── Complete booking ────────────────────────────────────────
  async completeBooking(bookingId: string, offererEmpId: string): Promise<Booking> {
    const booking = await this.findById(bookingId);

    if (booking.offererEmpId !== offererEmpId) {
      throw new BadRequestException('Only the ride offerer can complete this booking');
    }
    if (booking.status !== 'CONFIRMED') {
      throw new BadRequestException('Only confirmed bookings can be completed');
    }

    booking.status = 'COMPLETED';
    const saved = await this.bookingRepo.save(booking);

    const event = {
      eventId: uuidv4(),
      eventType: 'BOOKING_COMPLETED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        bookingId,
        rideId: booking.rideId,
        bookerEmpId: booking.bookerEmpId,
        offererEmpId: booking.offererEmpId,
      },
    };

    await this.kafkaProducer.publish(TOPICS.BOOKING_COMPLETED, event, bookingId);

    await this.auditRepo.save({
      bookingId,
      eventType: 'BOOKING_COMPLETED',
      eventData: event.payload,
      kafkaTopic: TOPICS.BOOKING_COMPLETED,
    });

    return saved;
  }

  // ── Queries ─────────────────────────────────────────────────
  async findAll(): Promise<Booking[]> {
    return this.bookingRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findById(id: string): Promise<Booking> {
    const b = await this.bookingRepo.findOne({ where: { id } });
    if (!b) throw new NotFoundException(`Booking ${id} not found`);
    return b;
  }

  async findByEmployee(empId: string): Promise<Booking[]> {
    return this.bookingRepo.find({
      where: [{ bookerEmpId: empId }, { offererEmpId: empId }],
      order: { createdAt: 'DESC' },
    });
  }

  async findByRide(rideId: string): Promise<Booking[]> {
    return this.bookingRepo.find({
      where: { rideId },
      order: { createdAt: 'DESC' },
    });
  }

  async getAuditLog(bookingId: string): Promise<BookingAudit[]> {
    return this.auditRepo.find({
      where: { bookingId },
      order: { createdAt: 'ASC' },
    });
  }
}
