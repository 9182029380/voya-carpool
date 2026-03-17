import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Ride, RideSchema } from './schemas/ride.schema';
import { RideController } from './controllers/ride.controller';
import { RideService } from './services/ride.service';
import { KafkaProducerService } from '../../kafka/kafka-producer.service';
import { KafkaConsumerService } from '../../kafka/kafka-consumer.service';
import { RideMatchStreamProcessor } from '../../streams/ride-match.stream';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Ride.name, schema: RideSchema }]),
  ],
  controllers: [RideController],
  providers: [
    RideService,
    KafkaProducerService,
    KafkaConsumerService,
    RideMatchStreamProcessor,
  ],
})
export class RideModule {}
