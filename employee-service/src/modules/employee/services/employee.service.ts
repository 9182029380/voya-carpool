import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { Employee, EmployeeDocument } from '../schemas/employee.schema';
import { RegisterEmployeeDto, UpdateEmployeeDto } from '../dto/employee.dto';
import { KafkaProducerService } from '../../../kafka/kafka-producer.service';
import { KAFKA_TOPICS } from '../../../config/kafka-topics';

@Injectable()
export class EmployeeService {
  private readonly logger = new Logger(EmployeeService.name);

  constructor(
    @InjectModel(Employee.name)
    private employeeModel: Model<EmployeeDocument>,
    private kafkaProducer: KafkaProducerService,
  ) {}

  async register(dto: RegisterEmployeeDto): Promise<Employee> {
    // Check uniqueness
    const existing = await this.employeeModel.findOne({
      $or: [
        { empId: dto.empId.toUpperCase() },
        { email: dto.email.toLowerCase() },
      ],
    });

    if (existing) {
      if (existing.empId === dto.empId.toUpperCase()) {
        throw new ConflictException(`Employee ID "${dto.empId}" already exists`);
      }
      throw new ConflictException(`Email "${dto.email}" already registered`);
    }

    const employee = new this.employeeModel({
      ...dto,
      empId: dto.empId.toUpperCase(),
      email: dto.email.toLowerCase(),
    });

    const saved = await employee.save();
    this.logger.log(`Employee registered: ${saved.empId}`);

    // Publish to Kafka
    await this.kafkaProducer.publish(KAFKA_TOPICS.EMPLOYEE_REGISTERED, {
      eventId: uuidv4(),
      eventType: 'EMPLOYEE_REGISTERED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: {
        empId: saved.empId,
        name: saved.name,
        email: saved.email,
        department: saved.department,
        officeLocation: saved.officeLocation,
        homeLocation: saved.homeLocation,
        phone: saved.phone,
      },
    });

    return saved;
  }

  async findAll(): Promise<Employee[]> {
    return this.employeeModel.find({ status: 'ACTIVE' }).exec();
  }

  async findByEmpId(empId: string): Promise<Employee> {
    const emp = await this.employeeModel
      .findOne({ empId: empId.toUpperCase() })
      .exec();
    if (!emp) throw new NotFoundException(`Employee ${empId} not found`);
    return emp;
  }

  async update(empId: string, dto: UpdateEmployeeDto): Promise<Employee> {
    const emp = await this.employeeModel
      .findOneAndUpdate({ empId: empId.toUpperCase() }, dto, { new: true })
      .exec();
    if (!emp) throw new NotFoundException(`Employee ${empId} not found`);

    await this.kafkaProducer.publish(KAFKA_TOPICS.EMPLOYEE_UPDATED, {
      eventId: uuidv4(),
      eventType: 'EMPLOYEE_UPDATED',
      timestamp: new Date().toISOString(),
      version: '1.0',
      payload: { empId: emp.empId, ...dto },
    });

    return emp;
  }

  async searchByRoute(from: string, to: string): Promise<Employee[]> {
    // Find employees whose home→office route might overlap
    return this.employeeModel
      .find({
        status: 'ACTIVE',
        $or: [
          { homeLocation: { $regex: from, $options: 'i' } },
          { officeLocation: { $regex: to, $options: 'i' } },
        ],
      })
      .exec();
  }
}
