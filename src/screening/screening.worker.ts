import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import Groq from 'groq-sdk';
import { PrismaService } from '../prisma/prisma.service';
import {
  SCREENING_SYSTEM_PROMPT,
  buildScreeningUserPrompt,
} from './prompts/screening-prompt';

interface ScreeningResult {
  score: number;
  strengths: string[];
  concerns: string[];
  summary: string;
  recommendation: 'STRONG_MATCH' | 'POSSIBLE_MATCH' | 'NOT_A_MATCH';
}

const ALLOWED_RECOMMENDATIONS = [
  'STRONG_MATCH',
  'POSSIBLE_MATCH',
  'NOT_A_MATCH',
] as const;

function isValidScreeningResult(x: unknown): x is ScreeningResult {
  if (typeof x !== 'object' || x === null) return false;
  const obj = x as Record<string, unknown>;

  if (typeof obj.score !== 'number' || !Number.isInteger(obj.score)) {
    return false;
  }
  if (obj.score < 0 || obj.score > 100) return false;

  if (
    !Array.isArray(obj.strengths) ||
    !obj.strengths.every((s) => typeof s === 'string')
  ) {
    return false;
  }
  if (
    !Array.isArray(obj.concerns) ||
    !obj.concerns.every((c) => typeof c === 'string')
  ) {
    return false;
  }

  if (typeof obj.summary !== 'string' || obj.summary.trim().length === 0) {
    return false;
  }

  if (
    typeof obj.recommendation !== 'string' ||
    !ALLOWED_RECOMMENDATIONS.includes(obj.recommendation as any)
  ) {
    return false;
  }

  return true;
}

@Processor('screen-resume')
export class ScreeningWorker extends WorkerHost {
  private readonly logger = new Logger(ScreeningWorker.name);
  private readonly groq: Groq;

  constructor(private prisma: PrismaService) {
    super();
    this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case 'screen-resume':
        await this.handleScreenResume(job);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private async handleScreenResume(job: Job): Promise<void> {
    const { applicationId } = job.data as { applicationId: number };

    const existing = await this.prisma.applicationScreening.findUnique({
      where: { applicationId },
    });
    if (existing) {
      this.logger.log(
        `Screening already exists for application ${applicationId}, skipping.`,
      );
      return;
    }

    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: true },
    });
    if (!application) {
      this.logger.error(
        `Application ${applicationId} not found, cannot screen.`,
      );
      return;
    }

    const userPrompt = buildScreeningUserPrompt({
      jobTitle: application.job.title,
      jobRequirements: application.job.requriments,
      coverLetter: application.coverLetter,
    });

    let rawContent: string;
    try {
      const completion = await this.groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: SCREENING_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });
      rawContent = completion.choices[0]?.message?.content ?? '';
    } catch (err) {
      this.logger.error(
        `Groq API call failed for application ${applicationId}: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
      throw err; // let BullMQ retry
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      this.logger.error(
        `Groq returned non-JSON output for application ${applicationId}. Raw output logged for debugging: ${rawContent}`,
      );
      throw new Error('AI response was not valid JSON');
    }

    if (!isValidScreeningResult(parsed)) {
      this.logger.error(
        `Groq JSON failed shape validation for application ${applicationId}. Raw parsed output: ${JSON.stringify(parsed)}`,
      );
      throw new Error('AI response failed shape validation');
    }

    await this.prisma.applicationScreening.create({
      data: {
        applicationId,
        score: parsed.score,
        strengths: parsed.strengths,
        concerns: parsed.concerns,
        summary: parsed.summary,
        recommendation: parsed.recommendation,
      },
    });

    this.logger.log(
      `Screening saved for application ${applicationId} (score: ${parsed.score}).`,
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, err: Error) {
    if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
      this.logger.error(
        `Screening job for application ${job.data?.applicationId} exhausted all retries: ${err.message}`,
      );
    }
  }
}