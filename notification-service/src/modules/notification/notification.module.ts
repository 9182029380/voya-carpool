// notification.module.ts
import { Module } from '@nestjs/common';
import { NotificationController } from './controllers/notification.controller';
import { NotificationConsumerService } from './services/notification-consumer.service';

@Module({
  controllers: [NotificationController],
  providers: [NotificationConsumerService],
})
export class NotificationModule {}
