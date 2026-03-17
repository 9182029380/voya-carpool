import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Booking } from './entities/booking.entity';
import { BookingAudit } from './entities/booking-audit.entity';
import { BookingController } from './controllers/booking.controller';
import { BookingService } from './services/booking.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';
import { KafkaConsumerService } from '../../kafka/kafka-consumer.service';

@Module({
  imports: [TypeOrmModule.forFeature([Booking, BookingAudit])],
  controllers: [BookingController],
  providers: [BookingService, KafkaProducerService, KafkaConsumerService],
})
export class BookingModule {}
