import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { PrismaService } from '../common/prisma.service';
import { EventsGateway } from '../common/events.gateway';
import { NotifyModule } from '../common/notify.module';

@Module({
  imports: [NotifyModule],
  controllers: [TicketsController],
  providers: [TicketsService, PrismaService, EventsGateway],
})
export class TicketsModule {}
