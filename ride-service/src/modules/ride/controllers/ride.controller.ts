import {
  Controller, Post, Get, Put, Delete, Param, Body, Query,
  HttpCode, HttpStatus, ValidationPipe,
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { RideService } from '../services/ride.service';
import { OfferRideDto, SearchRideDto, UpdateRideStatusDto } from '../dto/ride.dto';

@Controller('rides')
export class RideController {
  constructor(private readonly rideService: RideService) {}

  // ── Offer a ride ────────────────────────────────────────────
  @Post('offer')
  @HttpCode(HttpStatus.CREATED)
  async offerRide(@Body(new ValidationPipe({ transform: true })) dto: OfferRideDto) {
    const ride = await this.rideService.offerRide(dto);
    return { success: true, message: 'Ride offered successfully', data: ride };
  }

  // ── Search available rides by route ─────────────────────────
  @Get('search')
  async searchRides(@Query(new ValidationPipe({ transform: true })) query: SearchRideDto) {
    const rides = await this.rideService.searchRides(query);
    return { success: true, data: rides, count: rides.length };
  }

  // ── All rides ────────────────────────────────────────────────
  @Get()
  async findAll() {
    const rides = await this.rideService.findAll();
    return { success: true, data: rides, count: rides.length };
  }

  // ── My offered rides ─────────────────────────────────────────
  @Get('offered-by/:empId')
  async myOfferedRides(@Param('empId') empId: string) {
    const rides = await this.rideService.findByEmployee(empId);
    return { success: true, data: rides };
  }

  // ── My booked rides ──────────────────────────────────────────
  @Get('booked-by/:empId')
  async myBookedRides(@Param('empId') empId: string) {
    const rides = await this.rideService.findBookedByEmployee(empId);
    return { success: true, data: rides };
  }

  // ── Get single ride ──────────────────────────────────────────
  @Get(':rideId')
  async findOne(@Param('rideId') rideId: string) {
    const ride = await this.rideService.findByRideId(rideId);
    return { success: true, data: ride };
  }

  // ── Update ride status ───────────────────────────────────────
  @Put(':rideId/status')
  async updateStatus(
    @Param('rideId') rideId: string,
    @Body(new ValidationPipe()) dto: UpdateRideStatusDto,
  ) {
    const ride = await this.rideService.updateRideStatus(rideId, dto.status as any);
    return { success: true, message: 'Ride status updated', data: ride };
  }

  // ── Cancel a ride ────────────────────────────────────────────
  @Delete(':rideId/cancel/:empId')
  async cancelRide(@Param('rideId') rideId: string, @Param('empId') empId: string) {
    const ride = await this.rideService.cancelRide(rideId, empId);
    return { success: true, message: 'Ride cancelled', data: ride };
  }

  // ── Kafka MessagePattern (inter-service) ─────────────────────
  @MessagePattern('get_ride')
  async getRide(@Payload() data: { rideId: string }) {
    return this.rideService.findByRideId(data.rideId);
  }

  @MessagePattern('decrement_seats')
  async decrementSeats(@Payload() data: { rideId: string; seats: number }) {
    return this.rideService.decrementSeats(data.rideId, data.seats);
  }
}
