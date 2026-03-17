import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import { RideService } from '../modules/ride/services/ride.service';

const TOPICS = {
  BOOKING_CONFIRMED: 'voya.booking.confirmed',
  BOOKING_CANCELLED: 'voya.booking.cancelled',
  BOOKING_COMPLETED: 'voya.booking.completed',
};

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConsumerService.name);
  private consumer: Consumer;

  constructor(private readonly rideService: RideService) {}

  async onModuleInit() {
    const kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'ride-service-client',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });

    this.consumer = kafka.consumer({
      groupId: process.env.KAFKA_GROUP_ID || 'voya-ride-service-group',
    });

    await this.consumer.connect();
    await this.consumer.subscribe({
      topics: Object.values(TOPICS),
      fromBeginning: false,
    });

    await this.consumer.run({
      eachMessage: async (payload: EachMessagePayload) => {
        await this.handleMessage(payload);
      },
    });

    this.logger.log('Kafka Consumer running for ride-service');
  }

  async onModuleDestroy() {
    await this.consumer.disconnect();
  }

  private async handleMessage({ topic, message }: EachMessagePayload) {
    const value = JSON.parse(message.value.toString());
    this.logger.debug(`Received [${topic}]: ${JSON.stringify(value)}`);

    switch (topic) {
      case TOPICS.BOOKING_CONFIRMED:
        // Decrease available seats when booking is confirmed
        await this.rideService.decrementSeats(
          value.payload.rideId,
          value.payload.confirmedSeats || 1,
        );
        break;

      case TOPICS.BOOKING_CANCELLED:
        // Restore seats when booking is cancelled
        await this.rideService.incrementSeats(
          value.payload.rideId,
          value.payload.seatsBooked || 1,
        );
        break;

      case TOPICS.BOOKING_COMPLETED:
        await this.rideService.updateRideStatus(value.payload.rideId, 'COMPLETED');
        break;

      default:
        this.logger.warn(`Unhandled topic: ${topic}`);
    }
  }
}
