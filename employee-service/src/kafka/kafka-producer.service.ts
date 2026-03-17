import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { Kafka, Producer, CompressionTypes } from 'kafkajs';

@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaProducerService.name);
  private kafka: Kafka;
  private producer: Producer;

  async onModuleInit() {
    this.kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'employee-service-client',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
      retry: { initialRetryTime: 100, retries: 8 },
    });

    this.producer = this.kafka.producer({
      allowAutoTopicCreation: true,
      transactionTimeout: 30000,
    });

    await this.producer.connect();
    this.logger.log('Kafka Producer connected');
  }

  async onModuleDestroy() {
    await this.producer.disconnect();
    this.logger.log('Kafka Producer disconnected');
  }

  async publish(topic: string, message: object, key?: string): Promise<void> {
    try {
      await this.producer.send({
        topic,
        compression: CompressionTypes.GZIP,
        messages: [
          {
            key: key || null,
            value: JSON.stringify(message),
            headers: {
              'content-type': 'application/json',
              source: 'employee-service',
              timestamp: Date.now().toString(),
            },
          },
        ],
      });
      this.logger.debug(`Published to ${topic}`);
    } catch (error) {
      this.logger.error(`Failed to publish to ${topic}: ${error.message}`);
      throw error;
    }
  }
}
