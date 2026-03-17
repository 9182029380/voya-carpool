import {
  IsEmail,
  IsNotEmpty,
  IsString,
  IsOptional,
  Matches,
  MinLength,
} from 'class-validator';

export class RegisterEmployeeDto {
  @IsNotEmpty()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]+$/, { message: 'empId must be alphanumeric' })
  empId: string;

  @IsNotEmpty()
  @IsString()
  @MinLength(2)
  name: string;

  @IsNotEmpty()
  @IsEmail({}, { message: 'Invalid email address' })
  email: string;

  @IsNotEmpty()
  @IsString()
  @Matches(/^[6-9]\d{9}$/, { message: 'Invalid Indian phone number' })
  phone: string;

  @IsNotEmpty()
  @IsString()
  department: string;

  @IsNotEmpty()
  @IsString()
  designation: string;

  @IsNotEmpty()
  @IsString()
  officeLocation: string;

  @IsNotEmpty()
  @IsString()
  homeLocation: string;

  @IsOptional()
  homeCoords?: { lat: number; lng: number };
}

export class UpdateEmployeeDto {
  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  homeLocation?: string;

  @IsOptional()
  homeCoords?: { lat: number; lng: number };

  @IsOptional()
  @IsString()
  designation?: string;
}
