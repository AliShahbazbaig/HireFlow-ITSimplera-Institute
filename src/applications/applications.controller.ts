import { Controller,Post,Get,Param,Body,UseGuards,UseInterceptors,UploadedFile,ParseIntPipe, ParseFilePipe, MaxFileSizeValidator, FileTypeValidator } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApplicationsService } from './applications.service';
import { JwtAuthGuard } from 'src/auth/gard/jwt-auth.gard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser } from 'src/common/decorators/current-user.decorator';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ApiBearerAuth,ApiConsumes,ApiBody,ApiOperation } from '@nestjs/swagger';

@Controller()
export class ApplicationsController {

    constructor(private readonly applicationsServices:ApplicationsService){}

    @Post('/jobs/:id/apply')
    @UseGuards(JwtAuthGuard,RolesGuard)
    @Roles(Role.JOB_SEEKER)
    @UseInterceptors(FileInterceptor('resume'))
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Apply to a job with resume upload (JOB_SEEKER only)' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
    schema: {
        type: 'object',
        properties: {
        resume: { type: 'string', format: 'binary', description: 'PDF/DOC/DOCX, max 2MB' },
        coverLetter: { type: 'string', description: 'Optional cover letter text' },
        },
        required: ['resume'],
    },
    })
    apply(@Param('id',ParseIntPipe) jobid:number,@CurrentUser() user:any,@Body() dto:CreateApplicationDto,@UploadedFile(
        new ParseFilePipe({
            validators:[
                new MaxFileSizeValidator({maxSize:2*1024*1024}),
                new FileTypeValidator({fileType:/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)/})
            ],
        }),
    ) file:Express.Multer.File){
        return this.applicationsServices.apply(jobid,user.userId,dto,file)
    }

    @Get('/jobs/:id/applications')
    @UseGuards(JwtAuthGuard,RolesGuard)
    @Roles(Role.EMPLOYEE)
    @ApiBearerAuth()
    findApplicationsForJob(@Param('id',ParseIntPipe) jobid:number,@CurrentUser() user:any){
        return this.applicationsServices.findApplicationForJob(jobid,user.userId);
    }


}
