import {
  Controller, Post, Get, Put, Param, Body,
  HttpCode, HttpStatus, ValidationPipe, Logger,
} from '@nestjs/common';
import { BookingService } from '../services/booking.service';
import { CreateBookingDto } from '../dto/booking.dto';

// Simple HTTP client to fetch ride details from ride-service
async function fetchRideDetails(rideId: string): Promise<any> {
  const url = `http://localhost:3002/api/v1/rides/${rideId}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Ride ${rideId} not found`);
  const json = await res.json() as any;
  return json.data;
}

@Controller('bookings')
export class BookingController {
  private readonly logger = new Logger(BookingController.name);

  constructor(private readonly bookingService: BookingService) {}

  // ── Create a booking (employee books a ride) ────────────────
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async bookRide(@Body(new ValidationPipe({ transform: true })) dto: CreateBookingDto) {
    const rideDetails = await fetchRideDetails(dto.rideId);
    const booking = await this.bookingService.bookRide(dto, rideDetails);
    return { success: true, message: 'Booking requested — awaiting offerer confirmation', data: booking };
  }

  // ── Confirm booking (offerer accepts the request) ───────────
  @Put(':bookingId/confirm/:offererEmpId')
  async confirmBooking(
    @Param('bookingId') bookingId: string,
    @Param('offererEmpId') offererEmpId: string,
  ) {
    const booking = await this.bookingService.confirmBooking(bookingId, offererEmpId);
    return { success: true, message: 'Booking confirmed', data: booking };
  }

  // ── Cancel booking ──────────────────────────────────────────
  @Put(':bookingId/cancel/:empId')
  async cancelBooking(
    @Param('bookingId') bookingId: string,
    @Param('empId') empId: string,
  ) {
    const booking = await this.bookingService.cancelBooking(bookingId, empId);
    return { success: true, message: 'Booking cancelled', data: booking };
  }

  // ── Complete booking (ride finished) ────────────────────────
  @Put(':bookingId/complete/:offererEmpId')
  async completeBooking(
    @Param('bookingId') bookingId: string,
    @Param('offererEmpId') offererEmpId: string,
  ) {
    const booking = await this.bookingService.completeBooking(bookingId, offererEmpId);
    return { success: true, message: 'Booking completed', data: booking };
  }

  // ── Get all bookings ────────────────────────────────────────
  @Get()
  async findAll() {
    const bookings = await this.bookingService.findAll();
    return { success: true, data: bookings, count: bookings.length };
  }

  // ── Get single booking ──────────────────────────────────────
  @Get(':bookingId')
  async findOne(@Param('bookingId') bookingId: string) {
    const booking = await this.bookingService.findById(bookingId);
    return { success: true, data: booking };
  }

  // ── Bookings by employee ────────────────────────────────────
  @Get('employee/:empId')
  async byEmployee(@Param('empId') empId: string) {
    const bookings = await this.bookingService.findByEmployee(empId);
    return { success: true, data: bookings };
  }

  // ── Bookings for a ride ─────────────────────────────────────
  @Get('ride/:rideId')
  async byRide(@Param('rideId') rideId: string) {
    const bookings = await this.bookingService.findByRide(rideId);
    return { success: true, data: bookings };
  }

  // ── Audit log for a booking ─────────────────────────────────
  @Get(':bookingId/audit')
  async auditLog(@Param('bookingId') bookingId: string) {
    const logs = await this.bookingService.getAuditLog(bookingId);
    return { success: true, data: logs };
  }
}
