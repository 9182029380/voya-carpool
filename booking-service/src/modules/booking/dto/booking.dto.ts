import { IsNotEmpty, IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';

export class CreateBookingDto {
  @IsNotEmpty() @IsString()
  rideId: string;

  @IsNotEmpty() @IsString()
  bookerEmpId: string;

  @IsOptional() @IsString()
  pickupPoint?: string;

  @IsOptional() @IsNumber() @Min(1) @Max(4)
  seatsRequested?: number;
}

export class UpdateBookingDto {
  @IsNotEmpty() @IsString()
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
}
