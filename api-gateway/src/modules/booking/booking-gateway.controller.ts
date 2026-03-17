import {
  Controller, Post, Get, Put, Param, Body, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ProxyService } from '../proxy.service';

@Controller('bookings')
export class BookingGatewayController {
  constructor(private proxy: ProxyService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  bookRide(@Body() body: any) {
    return this.proxy.forward('booking', 'POST', '/bookings', body);
  }

  @Put(':bookingId/confirm/:offererEmpId')
  confirm(@Param('bookingId') bookingId: string, @Param('offererEmpId') empId: string) {
    return this.proxy.forward('booking', 'PUT', `/bookings/${bookingId}/confirm/${empId}`);
  }

  @Put(':bookingId/cancel/:empId')
  cancel(@Param('bookingId') bookingId: string, @Param('empId') empId: string) {
    return this.proxy.forward('booking', 'PUT', `/bookings/${bookingId}/cancel/${empId}`);
  }

  @Put(':bookingId/complete/:offererEmpId')
  complete(@Param('bookingId') bookingId: string, @Param('offererEmpId') empId: string) {
    return this.proxy.forward('booking', 'PUT', `/bookings/${bookingId}/complete/${empId}`);
  }

  @Get()
  findAll() {
    return this.proxy.forward('booking', 'GET', '/bookings');
  }

  @Get('employee/:empId')
  byEmployee(@Param('empId') empId: string) {
    return this.proxy.forward('booking', 'GET', `/bookings/employee/${empId}`);
  }

  @Get('ride/:rideId')
  byRide(@Param('rideId') rideId: string) {
    return this.proxy.forward('booking', 'GET', `/bookings/ride/${rideId}`);
  }

  @Get(':bookingId')
  findOne(@Param('bookingId') bookingId: string) {
    return this.proxy.forward('booking', 'GET', `/bookings/${bookingId}`);
  }

  @Get(':bookingId/audit')
  audit(@Param('bookingId') bookingId: string) {
    return this.proxy.forward('booking', 'GET', `/bookings/${bookingId}/audit`);
  }
}
