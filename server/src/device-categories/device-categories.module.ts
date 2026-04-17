import { Module } from '@nestjs/common';
import { DeviceCategoriesController } from './device-categories.controller';
import { DeviceCategoriesService } from './device-categories.service';
import { PrismaService } from '../common/prisma.service';

@Module({
  controllers: [DeviceCategoriesController],
  providers: [DeviceCategoriesService, PrismaService],
})
export class DeviceCategoriesModule {}
