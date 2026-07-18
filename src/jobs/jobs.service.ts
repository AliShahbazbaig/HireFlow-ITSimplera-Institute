import { Body, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateJobDto } from './dto/create-job.dto';
import { UpdateJobDto } from './dto/update-job.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import {JobType,JOBSTATUS} from '@prisma/client'
import { NotificationsService } from 'src/notifications/notifications.service';
import { NotificationsGateway } from 'src/notifications/notification.gateway';
import { NotificationType } from '@prisma/client';


@Injectable()
export class JobsService {
  constructor(private prisma:PrismaService,
    private notificationsService: NotificationsService,
    private notificationsGateway: NotificationsGateway,
  ){}

  create(employerId:number,dto: CreateJobDto) {
    return this.prisma.job.create({
      data:{
        ...dto,
        employerId,
      }
    })
  }

  async findAll(query:{page?:number,limit?:number,location?:string,type?:JobType,search?:string}) {

    const page=query.page && query.page>0 ? query.page:1
    const limit=query.limit && query.limit>0 ? query.limit:10
    const skip=(page-1)*limit

    const where:any={
      status:'APPROVED'
    };

    if(query.location){
      where.location={contains:query.location,mode:'insensitive'}
    }

    if(query.type){
      where.type=query.type
    }

    if(query.search){
      where.OR=[
        {title:{contains:query.search,mode:'insensitive'}},
        {description:{contains:query.search,mode:'insensitive'}},
      ]
    };

    const [data,total]=await Promise.all([
      this.prisma.job.findMany({where,skip,take:limit,orderBy:{createdAt:"desc"}}),
      this.prisma.job.count({where}),
    ]);

    return {
      data,
      meta:{
        total,
        page,
        limit,
        totalPages:Math.ceil(total/limit)
      },
    };
  }

  async findOne(id: number) {

    const job=await this.prisma.job.findUnique({where:{id}});

    if(!job){
      throw new NotFoundException(`Job with id ${id} not found`)
    }
    return job;
  }

  async update(id: number,employerId:number, dto: UpdateJobDto) {
    const job= await this.findOne(id)
    if(job.employerId!==employerId){
      throw new ForbiddenException("You do not own this job postiong.");
    }
    console.log('DTO received:', dto);
    return this.prisma.job.update({
      where:{id},
      data:dto,
    });
  }

  async remove(id: number,employerId:number) {
    const job=await this.findOne(id);

    if(job.employerId!==employerId){
      throw new ForbiddenException("You do not own this job postiong.");
    }

    if(!job){
      throw new NotFoundException(`Job with id ${id} not found`)
    }

    return this.prisma.job.delete({where:{id}});
  }

  async findAllForAdmin(query:{page?:number;limit?:number,status?:JOBSTATUS}){
    const page=query.page && query.page>0 ? query.page:1
    const limit=query.limit && query.limit>0 ? query.limit:10
    const skip=(page-1)*limit
    const where:any={};
    if(query.status){
      where.status=query.status
    }
    
    const [data,total]=await Promise.all([
      this.prisma.job.findMany({where,skip,take:limit,orderBy:{id:'desc'}}),
      this.prisma.job.count({where}),
    ]);
    return {
      data,
      meta:{
        total,
        page,
        limit,
        totalPages:Math.ceil(total/limit)
      },
    };
  }

  async UpdateStatus(id:number,status:JOBSTATUS){
    const job = await this.findOne(id);

    const updatedJob = await this.prisma.job.update({
      where:{id},
      data:{status},
    });

    const type =
      status === 'APPROVED'
        ? NotificationType.JOB_APPROVED
        : status === 'REJECTED'
        ? NotificationType.JOB_REJECT
        : null;

    if (type) {
      const notification = await this.notificationsService.create({
        userId: job.employerId,
        type,
        title: type === NotificationType.JOB_APPROVED ? 'Job Approved' : 'Job Rejected',
        message: `Your job posting "${job.title}" has been ${status.toLowerCase()}`,
      });
      this.notificationsGateway.emitToUser(job.employerId, notification);
    }

    return updatedJob;
  }
}
