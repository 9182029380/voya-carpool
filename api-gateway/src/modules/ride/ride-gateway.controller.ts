import {
  Controller, Post, Get, Put, Delete, Param, Body, Query,
  HttpCode, HttpStatus,
} from '@nestjs/common';
import { ProxyService } from '../proxy.service';

@Controller('rides')
export class RideGatewayController {
  constructor(private proxy: ProxyService) {}

  @Post('offer')
  @HttpCode(HttpStatus.CREATED)
  offerRide(@Body() body: any) {
    return this.proxy.forward('ride', 'POST', '/rides/offer', body);
  }

  @Get('search')
  search(@Query() query: any) {
    return this.proxy.forward('ride', 'GET', '/rides/search', undefined, query);
  }

  @Get()
  findAll() {
    return this.proxy.forward('ride', 'GET', '/rides');
  }

  @Get('offered-by/:empId')
  offeredByEmp(@Param('empId') empId: string) {
    return this.proxy.forward('ride', 'GET', `/rides/offered-by/${empId}`);
  }

  @Get('booked-by/:empId')
  bookedByEmp(@Param('empId') empId: string) {
    return this.proxy.forward('ride', 'GET', `/rides/booked-by/${empId}`);
  }

  @Get(':rideId')
  findOne(@Param('rideId') rideId: string) {
    return this.proxy.forward('ride', 'GET', `/rides/${rideId}`);
  }

  @Put(':rideId/status')
  updateStatus(@Param('rideId') rideId: string, @Body() body: any) {
    return this.proxy.forward('ride', 'PUT', `/rides/${rideId}/status`, body);
  }

  @Delete(':rideId/cancel/:empId')
  cancelRide(@Param('rideId') rideId: string, @Param('empId') empId: string) {
    return this.proxy.forward('ride', 'DELETE', `/rides/${rideId}/cancel/${empId}`);
  }
}
