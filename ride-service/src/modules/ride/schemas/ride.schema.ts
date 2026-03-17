import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type RideDocument = Ride & Document;

export type RideStatus = 'OPEN' | 'FULL' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type VehicleType = 'CAR' | 'BIKE';

@Schema({ _id: false })
class RouteInfo {
  @Prop({ required: true }) from: string;
  @Prop({ required: true }) to: string;
  @Prop({ type: Object }) fromCoords: { lat: number; lng: number };
  @Prop({ type: Object }) toCoords: { lat: number; lng: number };
  @Prop({ type: [String], default: [] }) waypoints: string[];
  @Prop() estimatedDistanceKm: number;
}

@Schema({ timestamps: true, collection: 'rides' })
export class Ride {
  @Prop({ required: true, unique: true })
  rideId: string;

  @Prop({ required: true })
  offeredBy: string;   // empId of the driver

  @Prop({ required: true, enum: ['CAR', 'BIKE'] })
  vehicleType: VehicleType;

  @Prop({ required: true })
  vehicleNumber: string;

  @Prop({ type: RouteInfo, required: true })
  route: RouteInfo;

  @Prop({ required: true })
  departureTime: Date;

  @Prop({ required: true, min: 1, max: 6 })
  totalSeats: number;

  @Prop({ required: true, min: 0 })
  availableSeats: number;

  @Prop({ default: 'OPEN', enum: ['OPEN', 'FULL', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] })
  status: RideStatus;

  @Prop({ default: [] })
  bookedBy: string[];   // array of empIds who booked this ride

  @Prop()
  notes: string;

  @Prop({ default: false })
  isRecurring: boolean;

  @Prop({ type: [String], default: [] })
  recurringDays: string[];   // ['MON', 'TUE', 'WED', 'THU', 'FRI']
}

export const RideSchema = SchemaFactory.createForClass(Ride);
RideSchema.index({ 'route.from': 1, 'route.to': 1 });
RideSchema.index({ status: 1 });
RideSchema.index({ offeredBy: 1 });
RideSchema.index({ departureTime: 1 });
