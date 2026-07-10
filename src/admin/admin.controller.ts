import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query, ParseIntPipe } from '@nestjs/common';
import { Role,JOBSTATUS } from '@prisma/client';
import { JwtAuthGuard } from 'src/auth/gard/jwt-auth.gard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JobsService } from 'src/jobs/jobs.service';
import { UpdateJobStatusDto } from './dto/update-job-status.dto';
import { ApiBearerAuth } from '@nestjs/swagger';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
    constructor(private readonly jobsService: JobsService) {}

    @Get('jobs')
    @ApiBearerAuth()
    findAllForAdmin(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: JOBSTATUS,
    ){
        return this.jobsService.findAllForAdmin({
            page:page?parseInt(page,10):undefined,
            limit:limit?parseInt(limit,10):undefined,
            status,
        });
  }

  @Patch("/jobs/:id/status")
  @ApiBearerAuth()
  updateStatus(@Param('id',ParseIntPipe) id :number,@Body() dto:UpdateJobStatusDto){
    return this.jobsService.UpdateStatus(id,dto.status); 
  }

}
