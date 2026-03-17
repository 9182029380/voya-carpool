import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { ProxyService } from './modules/proxy.service';
import { EmployeeGatewayController } from './modules/employee/employee-gateway.controller';
import { RideGatewayController } from './modules/ride/ride-gateway.controller';
import { BookingGatewayController } from './modules/booking/booking-gateway.controller';
import { HealthController } from './modules/health.controller';
import { LoggerMiddleware } from './middleware/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule.register({ timeout: 10000, maxRedirects: 5 }),
  ],
  controllers: [
    HealthController,
    EmployeeGatewayController,
    RideGatewayController,
    BookingGatewayController,
  ],
  providers: [ProxyService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
