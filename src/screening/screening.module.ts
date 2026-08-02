import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ScreeningProducer } from './screening.producer';
import { ScreeningWorker } from './screening.worker';
import { PrismaModule } from '../prisma/prisma.module';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'screen-resume' }),
    BullBoardModule.forFeature({
      name: 'screen-resume',
      adapter: BullMQAdapter,
    }),
    PrismaModule,
  ],
  providers: [ScreeningProducer, ScreeningWorker],
  exports: [ScreeningProducer],
})
export class ScreeningModule {}