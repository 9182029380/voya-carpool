import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BookingAudit } from '../modules/booking/entities/booking-audit.entity';

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaConsumerService.name);
  private consumer: Consumer;

  constructor(
    @InjectRepository(BookingAudit)
    private auditRepo: Repository<BookingAudit>,
  ) {}

  async onModuleInit() {
    const kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'booking-service-client',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });

    this.consumer = kafka.consumer({
      groupId: process.env.KAFKA_GROUP_ID || 'voya-booking-service-group',
    });

    await this.consumer.connect();
    await this.consumer.subscribe({
      topics: [
        'voya.ride.cancelled',
        'voya.ride.match.found',
        'voya.booking.requested',
        'voya.booking.confirmed',
        'voya.booking.cancelled',
        'voya.booking.completed',
      ],
      fromBeginning: false,
    });

    await this.consumer.run({
      eachMessage: async (payload: EachMessagePayload) => {
        await this.handleMessage(payload);
      },
    });

    this.logger.log('Kafka Consumer running for booking-service');
  }

  async onModuleDestroy() {
    await this.consumer.disconnect();
  }

  private async handleMessage({ topic, partition, message }: EachMessagePayload) {
    const value = JSON.parse(message.value.toString());
    this.logger.debug(`[${topic}] offset=${message.offset} event=${value.eventType}`);

    // Persist all events to audit table for event sourcing
    if (value.payload?.bookingId) {
      await this.auditRepo.save({
        bookingId: value.payload.bookingId,
        eventType: value.eventType,
        eventData: value.payload,
        kafkaTopic: topic,
        kafkaOffset: Number(message.offset),
      });
    }

    switch (topic) {
      case 'voya.ride.cancelled':
        // Auto-cancel all pending bookings for this ride
        this.logger.warn(`Ride ${value.payload?.rideId} cancelled — downstream bookings should be cancelled`);
        break;

      case 'voya.ride.match.found':
        this.logger.log(
          `Match found: emp ${value.payload?.matchedEmpId} ↔ ride ${value.payload?.rideId} (score: ${value.payload?.matchScore})`,
        );
        break;

      default:
        break;
    }
  }
}
