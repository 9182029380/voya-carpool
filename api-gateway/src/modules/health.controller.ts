import { Controller, Get } from '@nestjs/common';
import {ProxyService, SERVICE_URLS} from "./proxy.service";


@Controller('health')
export class HealthController {
  constructor(private proxy: ProxyService) {}

  @Get()
  async health() {
    const checks = await Promise.allSettled([
      this.proxy.forward('employee', 'GET', '/employees').then(() => 'ok').catch(() => 'down'),
      this.proxy.forward('ride', 'GET', '/rides').then(() => 'ok').catch(() => 'down'),
      this.proxy.forward('booking', 'GET', '/bookings').then(() => 'ok').catch(() => 'down'),
      this.proxy.forward('notification', 'GET', '/notifications/health').then(() => 'ok').catch(() => 'down'),
    ]);

    const [employee, ride, booking, notification] = checks.map(r =>
      r.status === 'fulfilled' ? r.value : 'down',
    );

    return {
      gateway: 'ok',
      timestamp: new Date().toISOString(),
      services: {
        'employee-service': { status: employee, url: SERVICE_URLS.employee },
        'ride-service': { status: ride, url: SERVICE_URLS.ride },
        'booking-service': { status: booking, url: SERVICE_URLS.booking },
        'notification-service': { status: notification, url: SERVICE_URLS.notification },
      },
    };
  }
}
