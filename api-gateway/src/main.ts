import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('API-Gateway');
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: '*' });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  logger.log(`🌐 API Gateway running on http://localhost:${port}/api/v1`);
  logger.log(`   ├── /employees   → employee-service :3001`);
  logger.log(`   ├── /rides       → ride-service     :3002`);
  logger.log(`   ├── /bookings    → booking-service  :3003`);
  logger.log(`   └── /health      → all services`);
}
bootstrap();
