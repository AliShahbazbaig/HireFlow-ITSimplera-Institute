import { Injectable ,NotFoundException,ForbiddenException,ConflictException,BadRequestException} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { Role } from '@prisma/client';
import { SupabaseService } from 'src/supabase/supabase.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { application } from 'express';

@Injectable()
export class ApplicationsService {
    constructor(private prisma:PrismaService,
    private supabaseService:SupabaseService){}

    async apply(
        jobId:number,
        applicantId:number,
        dto:CreateApplicationDto,
        file:Express.Multer.File
    ){
        if(!file){
            throw new BadRequestException("Resume id required");
        }

        const job =await this.prisma.job.findUnique({where:{id:jobId}});

        if(!job){
            throw new NotFoundException(`Job with id ${jobId} not found`);
        }

        if(job.status!=='APPROVED'){
            throw new BadRequestException("You can not apply to a job thats not approved");
        }

        const existing=await this.prisma.application.findUnique({where:{jobId_applicantId:{jobId,applicantId}},});

        if(existing){
            throw new ConflictException("You have already applied to this job.");
        }

        const resumePath=await this.supabaseService.uploadResume(file.buffer,file.originalname,file.mimetype);
        
        return this.prisma.application.create({
            data:{
                jobId,
                applicantId,
                resumePath,
                coverLetter:dto.coverLetter,
            },
        });

    }

    async findApplicationForJob(jobId:number,employerId:number){
        const job=await this.prisma.job.findUnique({where:{id:jobId}})
        if(!job){
            throw new NotFoundException(`Job with Id ${jobId} not found`)
        }

        if(job.employerId!=employerId){
            throw new ForbiddenException(`You dont own this Job posting`)
        }

        const applications=await this.prisma.application.findMany({
            where:{jobId},
            include:{applicant:{select:{id:true,name:true,email:true}}},
        });

        const withSiginedUrls=await Promise.all(
            applications.map(async(app)=>({
                ...app,
                resumeUrl:await this.supabaseService.getSignedUrl(app.resumePath),
            })),
        )

        return withSiginedUrls;
    }

}
