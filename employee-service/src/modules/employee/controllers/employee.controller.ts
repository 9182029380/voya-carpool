import {
  Controller,
  Post,
  Get,
  Put,
  Param,
  Body,
  Query,
  HttpCode,
  HttpStatus,
  ValidationPipe,
} from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EmployeeService } from '../services/employee.service';
import { RegisterEmployeeDto, UpdateEmployeeDto } from '../dto/employee.dto';

@Controller('employees')
export class EmployeeController {
  constructor(private readonly employeeService: EmployeeService) {}

  // ── REST Endpoints ──────────────────────────────────────────

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body(new ValidationPipe()) dto: RegisterEmployeeDto) {
    const employee = await this.employeeService.register(dto);
    return {
      success: true,
      message: 'Employee registered successfully',
      data: employee,
    };
  }

  @Get()
  async findAll() {
    const employees = await this.employeeService.findAll();
    return { success: true, data: employees, count: employees.length };
  }

  @Get('search')
  async searchByRoute(@Query('from') from: string, @Query('to') to: string) {
    const employees = await this.employeeService.searchByRoute(from, to);
    return { success: true, data: employees };
  }

  @Get(':empId')
  async findOne(@Param('empId') empId: string) {
    const employee = await this.employeeService.findByEmpId(empId);
    return { success: true, data: employee };
  }

  @Put(':empId')
  async update(
    @Param('empId') empId: string,
    @Body(new ValidationPipe()) dto: UpdateEmployeeDto,
  ) {
    const employee = await this.employeeService.update(empId, dto);
    return { success: true, message: 'Employee updated', data: employee };
  }

  // ── Kafka Message Patterns (for inter-service calls) ────────

  @MessagePattern('get_employee')
  async getEmployee(@Payload() data: { empId: string }) {
    return this.employeeService.findByEmpId(data.empId);
  }

  @MessagePattern('validate_employee')
  async validateEmployee(@Payload() data: { empId: string }) {
    try {
      const emp = await this.employeeService.findByEmpId(data.empId);
      return { valid: true, employee: emp };
    } catch {
      return { valid: false, employee: null };
    }
  }
}
