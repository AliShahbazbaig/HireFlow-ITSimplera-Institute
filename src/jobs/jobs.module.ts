import { Module } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { NotificationsModule } from 'src/notifications/notifications.module';

@Module({
  imports:[PrismaModule,NotificationsModule],
  controllers: [JobsController],
  providers: [JobsService],
  exports:[JobsService], 
})
export class JobsModule {}
