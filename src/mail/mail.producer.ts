import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

const EMAIL_JOB_OPTS = {
  attempts: 3,
  backoff: {
    type: 'fixed' as const,
    delay: 5000,
  },
};

@Injectable()
export class MailProducer {
  constructor(@InjectQueue('email-queue') private emailQueue: Queue) {}

  async enqueueVerifyEmail(to: string, otp: string) {
    await this.emailQueue.add(
      'verify-email',
      { to, template: 'verify-email', vars: { otp } },
      EMAIL_JOB_OPTS,
    );
  }

  async enqueueWelcome(to: string, name: string) {
    await this.emailQueue.add(
      'welcome',
      { to, template: 'welcome', vars: { name } },
      EMAIL_JOB_OPTS,
    );
  }

  async enqueueApplicationReceived(
    to: string,
    vars: { jobTitle: string; applicantName: string },
  ) {
    await this.emailQueue.add(
      'application-received',
      { to, template: 'application-received', vars },
      EMAIL_JOB_OPTS,
    );
  }

  async enqueueApplicationStatus(
    to: string,
    vars: { jobTitle: string; status: string },
  ) {
    await this.emailQueue.add(
      'application-status',
      { to, template: 'application-status', vars },
      EMAIL_JOB_OPTS,
    );
  }
}