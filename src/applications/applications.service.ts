import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ApplicationStatus, Role, NotificationType } from '@prisma/client';
import { SupabaseService } from 'src/supabase/supabase.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { NotificationsService } from 'src/notifications/notifications.service';
import { NotificationsGateway } from 'src/notifications/notification.gateway';
import { MailProducer } from 'src/mail/mail.producer';
import { ScreeningProducer } from 'src/screening/screening.producer';

@Injectable()
export class ApplicationsService {
  constructor(
    private prisma: PrismaService,
    private supabaseService: SupabaseService,
    private notificationsService: NotificationsService,
    private notificationsGateway: NotificationsGateway,
    private mailProducer: MailProducer,
    private screeningProducer: ScreeningProducer
  ) {}

  async apply(
    jobId: number,
    applicantId: number,
    dto: CreateApplicationDto,
    file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Resume id required');
    }

    const job = await this.prisma.job.findUnique({ where: { id: jobId } });

    if (!job) {
      throw new NotFoundException(`Job with id ${jobId} not found`);
    }

    if (job.status !== 'APPROVED') {
      throw new BadRequestException(
        'You can not apply to a job thats not approved',
      );
    }

    const existing = await this.prisma.application.findUnique({
      where: { jobId_applicantId: { jobId, applicantId } },
    });

    if (existing) {
      throw new ConflictException('You have already applied to this job.');
    }

    const resumePath = await this.supabaseService.uploadResume(
      file.buffer,
      file.originalname,
      file.mimetype,
    );

    const application = await this.prisma.application.create({
      data: {
        jobId,
        applicantId,
        resumePath,
        coverLetter: dto.coverLetter,
      },
    });

    const notification = await this.notificationsService.create({
      userId: job.employerId,
      type: NotificationType.APPLICATION_RECEVIED,
      title: 'New Application Received',
      message: `You have a new application for "${job.title}"`,
    });
    this.notificationsGateway.emitToUser(job.employerId, notification);

    const employer = await this.prisma.user.findUnique({
      where: { id: job.employerId },
      select: { email: true },
    });
    const applicant = await this.prisma.user.findUnique({
      where: { id: applicantId },
      select: { name: true },
    });
    if (employer) {
      await this.mailProducer.enqueueApplicationReceived(employer.email, {
        jobTitle: job.title,
        applicantName: applicant?.name ?? 'A candidate',
      });
    }

    return application;
  }

  async findApplicationForJob(jobId: number, employerId: number) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Job with Id ${jobId} not found`);
    }

    if (job.employerId != employerId) {
      throw new ForbiddenException(`You dont own this Job posting`);
    }

    const applications = await this.prisma.application.findMany({
      where: { jobId },
      include: { applicant: { select: { id: true, name: true, email: true } } },
    });

    const withSiginedUrls = await Promise.all(
      applications.map(async (app) => ({
        ...app,
        resumeUrl: await this.supabaseService.getSignedUrl(app.resumePath),
      })),
    );

    return withSiginedUrls;
  }

  async updateStatus(
    jobId: number,
    applicationId: number,
    employerId: number,
    status: ApplicationStatus,
  ) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Job with id ${jobId} not Found`);
    }

    if (job.employerId !== employerId) {
      throw new ForbiddenException('You dont own this Job.');
    }

    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { applicant: { select: { email: true } } },
    });

    if (!application || application.jobId !== jobId) {
      throw new NotFoundException(`Application with Id: ${jobId} not found`);
    }

    const updated = await this.prisma.application.update({
      where: { id: applicationId },
      data: { status },
    });

    const notification = await this.notificationsService.create({
      userId: application.applicantId,
      type: NotificationType.APPLICATION_STATUS_CHANGED,
      title: 'Application Status Updated',
      message: `Your application for "${job.title}" is now ${status}`,
    });
    this.notificationsGateway.emitToUser(application.applicantId, notification);

   

    await this.mailProducer.enqueueApplicationStatus(
      application.applicant.email,
      {
        jobTitle: job.title,
        status,
      },
    );

    return updated;
  }

  async findOne(applicationId: number, employerId: number) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        job: true,
        applicant: { select: { id: true, name: true, email: true } },
        screening: true,
      },
    });

    if (!application) {
      throw new NotFoundException(
        `Application with id ${applicationId} not found`,
      );
    }

    if (application.job.employerId !== employerId) {
      throw new ForbiddenException('You dont own this Job posting');
    }

    const resumeUrl = await this.supabaseService.getSignedUrl(
      application.resumePath,
    );

    if (!application.screening) {
      await this.screeningProducer.enqueueScreening(application.id);

      return {
        ...application,
        resumeUrl,
        screening: null,
        status_screening: 'pending' as const,
      };
    }

    return {
      ...application,
      resumeUrl,
      status_screening: 'complete' as const,
    };
  }

  async findRankedApplications(jobId: number, employerId: number) {
    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Job with id ${jobId} not found`);
    }

    if (job.employerId !== employerId) {
      throw new ForbiddenException('You dont own this Job posting');
    }

    const applications = await this.prisma.application.findMany({
      where: { jobId },
      include: {
        applicant: { select: { id: true, name: true, email: true } },
        screening: true,
      },
    });

    const sorted = applications.sort((a, b) => {
      const scoreA = a.screening?.score;
      const scoreB = b.screening?.score;

      if (scoreA == null && scoreB == null) return 0;
      if (scoreA == null) return 1;
      if (scoreB == null) return -1;
      return scoreB - scoreA;
    });

    return sorted;
  }
}
