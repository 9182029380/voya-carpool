import {
  Controller, Post, Get, Put, Param, Body, Query,
  HttpCode, HttpStatus,
} from '@nestjs/common';
import { ProxyService } from '../proxy.service';

@Controller('employees')
export class EmployeeGatewayController {
  constructor(private proxy: ProxyService) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() body: any) {
    return this.proxy.forward('employee', 'POST', '/employees/register', body);
  }

  @Get()
  findAll() {
    return this.proxy.forward('employee', 'GET', '/employees');
  }

  @Get('search')
  search(@Query() query: any) {
    return this.proxy.forward('employee', 'GET', '/employees/search', undefined, query);
  }

  @Get(':empId')
  findOne(@Param('empId') empId: string) {
    return this.proxy.forward('employee', 'GET', `/employees/${empId}`);
  }

  @Put(':empId')
  update(@Param('empId') empId: string, @Body() body: any) {
    return this.proxy.forward('employee', 'PUT', `/employees/${empId}`, body);
  }
}
