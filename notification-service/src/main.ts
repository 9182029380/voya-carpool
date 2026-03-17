import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('NotificationService');
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.enableCors();

  const port = process.env.PORT || 3004;
  await app.listen(port);
  logger.log(`🚀 Notification Service running on http://localhost:${port}/api/v1`);
  logger.log(`📬 Listening to Kafka topics for notifications...`);
}
bootstrap();
