import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type EmployeeDocument = Employee & Document;

@Schema({ timestamps: true, collection: 'employees' })
export class Employee {
  @Prop({ required: true, unique: true, trim: true, uppercase: true })
  empId: string;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ required: true })
  department: string;

  @Prop({ required: true })
  designation: string;

  @Prop({ required: true })
  officeLocation: string;    // e.g. "Voya HQ, HITEC City, Hyderabad"

  @Prop({ required: true })
  homeLocation: string;      // e.g. "Kondapur, Hyderabad"

  @Prop({
    type: {
      lat: { type: Number },
      lng: { type: Number },
    },
    default: null,
  })
  homeCoords: { lat: number; lng: number } | null;

  @Prop({ default: 'ACTIVE', enum: ['ACTIVE', 'INACTIVE'] })
  status: string;
}

export const EmployeeSchema = SchemaFactory.createForClass(Employee);
