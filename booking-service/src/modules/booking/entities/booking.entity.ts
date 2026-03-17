import {
  Entity, PrimaryColumn, Column, CreateDateColumn, UpdateDateColumn, Index,
} from 'typeorm';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

@Entity('bookings')
export class Booking {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id: string;

  @Index()
  @Column({ name: 'ride_id', type: 'varchar', length: 36 })
  rideId: string;

  @Index()
  @Column({ name: 'booker_emp_id', type: 'varchar', length: 20 })
  bookerEmpId: string;

  @Column({ name: 'offerer_emp_id', type: 'varchar', length: 20 })
  offererEmpId: string;

  @Index()
  @Column({
    type: 'enum',
    enum: ['PENDING', 'CONFIRMED', 'CANCELLED', 'COMPLETED'],
    default: 'PENDING',
  })
  status: BookingStatus;

  @Column({ name: 'pickup_point', type: 'varchar', length: 255, nullable: true })
  pickupPoint: string;

  @Column({ name: 'seats_booked', type: 'int', default: 1 })
  seatsBooked: number;

  @Column({ name: 'route_from', type: 'varchar', length: 255, nullable: true })
  routeFrom: string;

  @Column({ name: 'route_to', type: 'varchar', length: 255, nullable: true })
  routeTo: string;

  @Column({ name: 'departure_time', type: 'datetime', nullable: true })
  departureTime: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
