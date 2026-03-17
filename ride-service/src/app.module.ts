import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RideModule } from './modules/ride/ride.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(
      process.env.MONGODB_URI ||
        'mongodb://voya:voya%402024@localhost:27017/voya_db?authSource=admin',
    ),
    RideModule,
  ],
})
export class AppModule {}
