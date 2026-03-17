import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingModule } from './modules/booking/booking.module';
import { Booking } from './modules/booking/entities/booking.entity';
import { BookingAudit } from './modules/booking/entities/booking-audit.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.MYSQL_HOST || 'localhost',
      port: parseInt(process.env.MYSQL_PORT) || 3306,
      username: process.env.MYSQL_USER || 'voya',
      password: process.env.MYSQL_PASSWORD || 'voya@2024',
      database: process.env.MYSQL_DATABASE || 'voya_bookings',
      entities: [Booking, BookingAudit],
      synchronize: true,   // auto-sync schema in dev (disable in prod)
      logging: false,
      retryAttempts: 5,
      retryDelay: 3000,
    }),
    BookingModule,
  ],
})
export class AppModule {}
