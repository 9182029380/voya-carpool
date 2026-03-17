import {
  IsNotEmpty, IsString, IsEnum, IsNumber, IsOptional,
  IsBoolean, IsArray, IsDateString, Min, Max, ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class RouteDto {
  @IsNotEmpty() @IsString() from: string;
  @IsNotEmpty() @IsString() to: string;
  @IsOptional() fromCoords?: { lat: number; lng: number };
  @IsOptional() toCoords?: { lat: number; lng: number };
  @IsOptional() @IsArray() waypoints?: string[];
  @IsOptional() @IsNumber() estimatedDistanceKm?: number;
}

export class OfferRideDto {
  @IsNotEmpty() @IsString()
  offeredBy: string;   // empId

  @IsNotEmpty() @IsEnum(['CAR', 'BIKE'])
  vehicleType: 'CAR' | 'BIKE';

  @IsNotEmpty() @IsString()
  vehicleNumber: string;

  @ValidateNested() @Type(() => RouteDto)
  route: RouteDto;

  @IsNotEmpty() @IsDateString()
  departureTime: string;

  @IsNumber() @Min(1) @Max(6)
  totalSeats: number;

  @IsOptional() @IsString()
  notes?: string;

  @IsOptional() @IsBoolean()
  isRecurring?: boolean;

  @IsOptional() @IsArray()
  recurringDays?: string[];
}

export class SearchRideDto {
  @IsOptional() @IsString() from?: string;
  @IsOptional() @IsString() to?: string;
  @IsOptional() @IsDateString() date?: string;
  @IsOptional() @IsEnum(['CAR', 'BIKE']) vehicleType?: 'CAR' | 'BIKE';
  @IsOptional() @IsNumber() @Min(1) seatsNeeded?: number;
}

export class UpdateRideStatusDto {
  @IsNotEmpty() @IsEnum(['OPEN', 'FULL', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'])
  status: string;
}
