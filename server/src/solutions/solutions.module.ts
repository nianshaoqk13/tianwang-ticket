import { Module } from '@nestjs/common';
import { SolutionsController } from './solutions.controller';
import { SolutionsService } from './solutions.service';
import { PrismaService } from '../common/prisma.service';

@Module({
  controllers: [SolutionsController],
  providers: [SolutionsService, PrismaService],
  exports: [SolutionsService],
})
export class SolutionsModule {}
