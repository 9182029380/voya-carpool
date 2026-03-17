import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig } from 'axios';

export const SERVICE_URLS = {
  employee: process.env.EMPLOYEE_SERVICE_URL || 'http://localhost:3001',
  ride: process.env.RIDE_SERVICE_URL || 'http://localhost:3002',
  booking: process.env.BOOKING_SERVICE_URL || 'http://localhost:3003',
  notification: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3004',
};

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);

  constructor(private readonly httpService: HttpService) {}

  async forward(
    serviceKey: keyof typeof SERVICE_URLS,
    method: string,
    path: string,
    body?: any,
    params?: any,
  ): Promise<any> {
    const baseUrl = SERVICE_URLS[serviceKey];
    const url = `${baseUrl}/api/v1${path}`;
    this.logger.log(`→ ${method.toUpperCase()} ${url}`);

    const config: AxiosRequestConfig = {
      method: method as any,
      url,
      params,
      data: body,
      headers: { 'Content-Type': 'application/json' },
      timeout: 10000,
    };

    try {
      const response = await firstValueFrom(this.httpService.request(config));
      return response.data;
    } catch (err) {
      const status = err.response?.status || HttpStatus.INTERNAL_SERVER_ERROR;
      const message = err.response?.data?.message || err.message || 'Service error';
      this.logger.error(`← ${status} from ${url}: ${message}`);
      throw new HttpException(message, status);
    }
  }
}
