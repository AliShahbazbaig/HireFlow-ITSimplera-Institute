import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { BullModule } from '@nestjs/bullmq';
import {MailProducer} from './mail.producer';
import { MailWorker } from './mail.worker';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';

@Module({
  providers: [MailService,MailProducer,MailWorker],
  exports:[MailService,MailProducer],
  imports:[BullModule.registerQueue({
    name:"email-queue",
  }),
  BullBoardModule.forFeature({
      name: 'email-queue',
      adapter: BullMQAdapter,
  }),
]
})
export class MailModule {}
