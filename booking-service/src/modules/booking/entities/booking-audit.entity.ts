import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index,
} from 'typeorm';

@Entity('booking_audit')
export class BookingAudit {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Index()
  @Column({ name: 'booking_id', type: 'varchar', length: 36 })
  bookingId: string;

  @Column({ name: 'event_type', type: 'varchar', length: 50 })
  eventType: string;

  @Column({ name: 'event_data', type: 'json', nullable: true })
  eventData: object;

  @Column({ name: 'kafka_topic', type: 'varchar', length: 100, nullable: true })
  kafkaTopic: string;

  @Column({ name: 'kafka_offset', type: 'bigint', nullable: true })
  kafkaOffset: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
