import { Controller, Get } from '@nestjs/common';
import { NotificationConsumerService } from '../services/notification-consumer.service';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationConsumerService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'notification-service' };
  }

  @Get('log')
  getLog() {
    return { success: true, data: this.notificationService.getNotificationLog() };
  }
}
