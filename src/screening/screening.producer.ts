import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

const SCREENING_JOB_OPTS = {
  attempts: 3,
  backoff: {
    type: 'fixed' as const,
    delay: 5000,
  },
};

@Injectable()
export class ScreeningProducer {
  constructor(
    @InjectQueue('screen-resume') private screeningQueue: Queue,
  ) {}

  async enqueueScreening(applicationId: number) {
    await this.screeningQueue.add(
      'screen-resume',
      { applicationId },
      {
        ...SCREENING_JOB_OPTS,
        jobId: `screen-resume-${applicationId}`,
      },
    );
  }
}