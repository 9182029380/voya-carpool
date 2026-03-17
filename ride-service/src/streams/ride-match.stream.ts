import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Kafka, Consumer, Producer, EachMessagePayload, CompressionTypes } from 'kafkajs';
import { v4 as uuidv4 } from 'uuid';

/**
 * RideMatchStreamProcessor
 *
 * Implements a Kafka Streams-style pattern using KafkaJS:
 *  - Consumes from: voya.employee.registered  +  voya.ride.offered
 *  - Maintains in-memory state stores (employee home-locations, open rides)
 *  - Joins ride offers ↔ employee locations to find route matches
 *  - Produces RIDE_MATCH_FOUND events to: voya.ride.match.found
 *
 * In production this would use a proper Kafka Streams / ksqlDB topology.
 */
@Injectable()
export class RideMatchStreamProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RideMatchStreamProcessor.name);

  private consumer: Consumer;
  private producer: Producer;

  // ── In-memory state stores ────────────────────────────────
  // employeeStore: empId → { homeLocation, officeLocation }
  private employeeStore = new Map<string, { homeLocation: string; officeLocation: string; email: string; name: string }>();

  // openRideStore: rideId → ride payload
  private openRideStore = new Map<string, any>();

  async onModuleInit() {
    const kafka = new Kafka({
      clientId: 'ride-stream-processor',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });

    this.consumer = kafka.consumer({ groupId: 'voya-stream-processor-group' });
    this.producer = kafka.producer({ allowAutoTopicCreation: true });

    await this.consumer.connect();
    await this.producer.connect();

    await this.consumer.subscribe({
      topics: ['voya.employee.registered', 'voya.ride.offered', 'voya.ride.cancelled'],
      fromBeginning: true,   // replay to rebuild state
    });

    await this.consumer.run({
      eachMessage: async (payload: EachMessagePayload) => {
        await this.processStreamEvent(payload);
      },
    });

    this.logger.log('🔄 Ride Match Stream Processor started');
  }

  async onModuleDestroy() {
    await this.consumer.disconnect();
    await this.producer.disconnect();
  }

  // ── Stream Processing Logic ───────────────────────────────
  private async processStreamEvent({ topic, message }: EachMessagePayload) {
    const event = JSON.parse(message.value.toString());

    switch (topic) {
      // 1. Update employee state store
      case 'voya.employee.registered':
        this.updateEmployeeStore(event.payload);
        break;

      // 2. New ride offered → find matching employees
      case 'voya.ride.offered':
        this.openRideStore.set(event.payload.rideId, event.payload);
        await this.findAndEmitMatches(event.payload);
        break;

      // 3. Ride cancelled → remove from state store
      case 'voya.ride.cancelled':
        this.openRideStore.delete(event.payload.rideId);
        break;
    }
  }

  private updateEmployeeStore(payload: any) {
    this.employeeStore.set(payload.empId, {
      homeLocation: payload.homeLocation,
      officeLocation: payload.officeLocation,
      email: payload.email,
      name: payload.name,
    });
    this.logger.debug(`Employee store updated: ${payload.empId} — total: ${this.employeeStore.size}`);
  }

  /**
   * Route matching algorithm:
   * A ride from A→B matches an employee if:
   *   - Employee's home location contains keywords from ride's "from" location, OR
   *   - Employee's office location contains keywords from ride's "to" location
   * Returns a match score 0–100
   */
  private async findAndEmitMatches(ride: any) {
    const rideFrom: string = (ride.route?.from || '').toLowerCase();
    const rideTo: string = (ride.route?.to || '').toLowerCase();

    for (const [empId, emp] of this.employeeStore.entries()) {
      // Skip the ride offerer
      if (empId === ride.offeredBy) continue;

      const score = this.calculateMatchScore(
        rideFrom, rideTo,
        emp.homeLocation.toLowerCase(),
        emp.officeLocation.toLowerCase(),
      );

      if (score >= 30) {
        this.logger.log(`Match found: ride ${ride.rideId} ↔ emp ${empId} (score: ${score})`);
        await this.emitMatchEvent(ride, empId, emp, score);
      }
    }
  }

  private calculateMatchScore(
    rideFrom: string, rideTo: string,
    empHome: string, empOffice: string,
  ): number {
    let score = 0;

    // Extract city/area keywords (split by comma/space)
    const rideFromKeywords = this.extractKeywords(rideFrom);
    const rideToKeywords = this.extractKeywords(rideTo);
    const homeKeywords = this.extractKeywords(empHome);
    const officeKeywords = this.extractKeywords(empOffice);

    // Home matches pickup area
    const homeMatch = rideFromKeywords.some(k => homeKeywords.some(h => h.includes(k) || k.includes(h)));
    if (homeMatch) score += 50;

    // Office matches drop-off area
    const officeMatch = rideToKeywords.some(k => officeKeywords.some(o => o.includes(k) || k.includes(o)));
    if (officeMatch) score += 50;

    // Partial substring match fallback
    if (!homeMatch && rideFrom.split(' ').some(w => w.length > 3 && empHome.includes(w))) score += 20;
    if (!officeMatch && rideTo.split(' ').some(w => w.length > 3 && empOffice.includes(w))) score += 20;

    return Math.min(score, 100);
  }

  private extractKeywords(location: string): string[] {
    return location
      .split(/[,\s]+/)
      .map(k => k.trim().toLowerCase())
      .filter(k => k.length > 3);
  }

  private async emitMatchEvent(ride: any, empId: string, emp: any, score: number) {
    const event = {
      eventId: uuidv4(),
      eventType: 'RIDE_MATCH_FOUND',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        rideId: ride.rideId,
        offererEmpId: ride.offeredBy,
        matchedEmpId: empId,
        matchedEmpEmail: emp.email,
        matchedEmpName: emp.name,
        matchScore: score,
        commonRoute: `${ride.route?.from} → ${ride.route?.to}`,
        rideDetails: {
          vehicleType: ride.vehicleType,
          departureTime: ride.departureTime,
          availableSeats: ride.availableSeats,
          route: ride.route,
        },
      },
    };

    await this.producer.send({
      topic: 'voya.ride.match.found',
      compression: CompressionTypes.GZIP,
      messages: [{
        key: empId,
        value: JSON.stringify(event),
      }],
    });
  }
}
