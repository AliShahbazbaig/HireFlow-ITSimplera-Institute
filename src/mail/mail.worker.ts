import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { MailService } from '../mail/mail.service';
import {
  verifyEmailTemplate,
  welcomeTemplate,
  applicationReceivedTemplate,
  applicationStatusTemplate,
} from './templates';

type EmailJobData = {
  to: string;
  template: string;
  vars: Record<string, any>;
};

@Processor('email-queue')
export class MailWorker extends WorkerHost {
  private readonly logger = new Logger(EmailWorker.name);

  constructor(private mailService: MailService) {
    super();
  }

  async process(job: Job<EmailJobData>): Promise<void> {
    const { to, vars } = job.data;
    const { subject, html } = this.renderTemplate(job.name, vars);

    this.logger.log(`Processing job ${job.id} (${job.name}) -> ${to}`);
    await this.mailService.send(to, subject, html);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<EmailJobData>) {
    const maxAttempts = job.opts.attempts ?? 1;
    if (job.attemptsMade >= maxAttempts) {
      this.logger.error(
        `Job ${job.id} (${job.name}) to ${job.data.to} FAILED after ${job.attemptsMade} attempts. Last error: ${job.failedReason}`,
      );
    } else {
      this.logger.warn(
        `Job ${job.id} (${job.name}) attempt ${job.attemptsMade} failed, will retry: ${job.failedReason}`,
      );
    }
  }

  private renderTemplate(templateName: string, vars: any) {
    switch (templateName) {
      case 'verify-email':
        return verifyEmailTemplate(vars);
      case 'welcome':
        return welcomeTemplate(vars);
      case 'application-received':
        return applicationReceivedTemplate(vars);
      case 'application-status':
        return applicationStatusTemplate(vars);
      default:
        throw new Error(`Unknown email template: ${templateName}`);
    }
  }
}