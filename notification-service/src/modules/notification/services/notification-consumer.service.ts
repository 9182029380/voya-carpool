import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';

@Injectable()
export class NotificationConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationConsumerService.name);
  private consumer: Consumer;

  // In-memory notification log (replace with DB in production)
  private notificationLog: Array<{ ts: string; type: string; recipient: string; subject: string }> = [];

  async onModuleInit() {
    const kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'notification-service-client',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });

    this.consumer = kafka.consumer({
      groupId: process.env.KAFKA_GROUP_ID || 'voya-notification-service-group',
    });

    await this.consumer.connect();

    await this.consumer.subscribe({
      topics: [
        'voya.notification.email',
        'voya.notification.push',
        'voya.ride.match.found',
        'voya.booking.confirmed',
        'voya.booking.cancelled',
        'voya.ride.cancelled',
      ],
      fromBeginning: false,
    });

    await this.consumer.run({
      eachMessage: async (payload: EachMessagePayload) => {
        await this.handleNotification(payload);
      },
    });

    this.logger.log('📬 Notification Consumer running');
  }

  async onModuleDestroy() {
    await this.consumer.disconnect();
  }

  private async handleNotification({ topic, message }: EachMessagePayload) {
    const event = JSON.parse(message.value.toString());
    const payload = event.payload;

    switch (topic) {
      case 'voya.notification.email':
        await this.sendEmailNotification(payload);
        break;

      case 'voya.ride.match.found':
        await this.sendRideMatchNotification(payload);
        break;

      case 'voya.booking.confirmed':
        await this.sendBookingConfirmedNotification(payload);
        break;

      case 'voya.booking.cancelled':
        await this.sendBookingCancelledNotification(payload);
        break;

      case 'voya.ride.cancelled':
        await this.sendRideCancelledNotification(payload);
        break;

      default:
        this.logger.debug(`Unhandled notification topic: ${topic}`);
    }
  }

  // ── Notification Handlers ────────────────────────────────────

  private async sendEmailNotification(payload: any) {
    // In production: integrate with SendGrid / SES / SMTP
    this.logger.log(`📧 EMAIL → ${payload.recipientEmail || payload.recipientEmpId}`);
    this.logger.log(`   Subject : ${payload.subject}`);
    this.logger.log(`   Message : ${payload.message}`);

    this.notificationLog.push({
      ts: new Date().toISOString(),
      type: 'EMAIL',
      recipient: payload.recipientEmpId,
      subject: payload.subject,
    });
  }

  private async sendRideMatchNotification(payload: any) {
    this.logger.log(
      `🎯 RIDE MATCH ALERT → emp ${payload.matchedEmpId} | ride ${payload.rideId} | score ${payload.matchScore}%`,
    );
    this.logger.log(`   Route  : ${payload.commonRoute}`);
    this.logger.log(`   Vehicle: ${payload.rideDetails?.vehicleType} | Seats: ${payload.rideDetails?.availableSeats}`);
    this.logger.log(`   Departs: ${payload.rideDetails?.departureTime}`);

    // Simulate email notification to matched employee
    await this.sendEmailNotification({
      recipientEmpId: payload.matchedEmpId,
      recipientEmail: payload.matchedEmpEmail,
      subject: `🚗 Voya — Ride Match Found! ${payload.commonRoute}`,
      message: `A ride from ${payload.commonRoute} is available. Match score: ${payload.matchScore}%. Book now!`,
      type: 'RIDE_MATCH',
    });

    this.notificationLog.push({
      ts: new Date().toISOString(),
      type: 'RIDE_MATCH',
      recipient: payload.matchedEmpId,
      subject: `Ride match: ${payload.commonRoute}`,
    });
  }

  private async sendBookingConfirmedNotification(payload: any) {
    this.logger.log(`✅ BOOKING CONFIRMED → booker ${payload.bookerEmpId}, ride ${payload.rideId}`);

    await this.sendEmailNotification({
      recipientEmpId: payload.bookerEmpId,
      subject: '✅ Voya — Your ride booking is confirmed!',
      message: `Your ride booking (ID: ${payload.bookingId}) has been confirmed. Departure: ${payload.departureTime}`,
      type: 'BOOKING_CONFIRMED',
    });
  }

  private async sendBookingCancelledNotification(payload: any) {
    this.logger.log(`❌ BOOKING CANCELLED → booking ${payload.bookingId}`);

    // Notify both parties
    for (const empId of [payload.bookerEmpId, payload.offererEmpId]) {
      if (empId !== payload.cancelledBy) {
        await this.sendEmailNotification({
          recipientEmpId: empId,
          subject: '❌ Voya — Booking Cancelled',
          message: `Booking ${payload.bookingId} has been cancelled by ${payload.cancelledBy}.`,
          type: 'BOOKING_CANCELLED',
        });
      }
    }
  }

  private async sendRideCancelledNotification(payload: any) {
    this.logger.log(`🚫 RIDE CANCELLED → ride ${payload.rideId} | notifying ${payload.bookedBy?.length || 0} bookers`);

    for (const empId of (payload.bookedBy || [])) {
      await this.sendEmailNotification({
        recipientEmpId: empId,
        subject: '🚫 Voya — Ride Cancelled',
        message: `The ride you booked (ID: ${payload.rideId}) has been cancelled by the offerer. Please find an alternative.`,
        type: 'RIDE_CANCELLED',
      });
    }
  }

  getNotificationLog() {
    return this.notificationLog.slice(-100); // last 100
  }
}
