import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, ParseIntPipe } from '@nestjs/common';
import { JobsService } from './jobs.service';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { JwtAuthGuard } from 'src/auth/gard/jwt-auth.gard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role, JobType } from '@prisma/client';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  @Post()
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles(Role.EMPLOYEE)
  @ApiBearerAuth()
  create(@CurrentUser()user:any,@Body()dto:CreateJobDto) {
    return this.jobsService.create(user.userId,dto);
  }
  @Get()
  findAll( @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('location') location?: string,
    @Query('type') type?: JobType,
    @Query('search') search?: string,) {

    return this.jobsService.findAll({
      page:page?parseInt(page,10):undefined,
      limit:limit?parseInt(limit,10):undefined,
      location,
      type,
      search,
    });

  }

  @Get(':id')
  findOne(@Param('id',ParseIntPipe) id: number) {
    return this.jobsService.findOne(+id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles(Role.EMPLOYEE)
  @ApiBearerAuth()
  update(@Param('id',ParseIntPipe) id: number, @CurrentUser()user:any,@Body() dto:UpdateJobDto) {
    return this.jobsService.update(id, user.userId,dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard,RolesGuard)
  @Roles(Role.EMPLOYEE)
  @ApiBearerAuth()
  remove(@Param('id',ParseIntPipe) id: number,@CurrentUser()user:any) {
    return this.jobsService.remove(id,user.userId);
  }
}
