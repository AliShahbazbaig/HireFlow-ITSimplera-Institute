import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from 'src/prisma/prisma.module';
import { NotificationsGateway } from './notification.gateway';

@Module({
  imports:[
    PrismaModule,
    JwtModule.register({
      secret:process.env.JWT_ACCESS_SECRET,
    }),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService,NotificationsGateway],
  exports: [NotificationsService,NotificationsGateway],
})
export class NotificationsModule {}
