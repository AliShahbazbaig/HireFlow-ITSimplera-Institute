import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  Min,
  IsEnum,
} from 'class-validator';
import { JobType } from '@prisma/client';

export class CreateJobDto {
  @ApiProperty({ example: 'Backend Developer' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'Build and maintain REST APIs...' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: '2+ years NestJS experience' })
  @IsString()
  @IsNotEmpty()
  requriments: string;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  salaryMin?: number;

  @ApiPropertyOptional({ example: 90000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  salaryMax?: number;

  @ApiProperty({ example: 'Lahore, Pakistan' })
  @IsString()
  @IsNotEmpty()
  location: string;

  @ApiProperty({ enum: JobType, example: JobType.FULL_TIME })
  @IsEnum(JobType)
  type: JobType;
}
