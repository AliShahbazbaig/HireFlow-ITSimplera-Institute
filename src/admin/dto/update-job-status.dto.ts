import { ApiProperty } from "@nestjs/swagger";
import { IsIn } from "class-validator";
import {JOBSTATUS} from '@prisma/client';

export class UpdateJobStatusDto{
    @ApiProperty({
        enum:[JOBSTATUS.APPROVED,JOBSTATUS.REJECTED],
        example:JOBSTATUS.APPROVED,
        description:'Admin can only set APPROVED or REJECTED. PENDING is the default state set on job creation and cannot be re-applied by an admin.'
    })
    @IsIn([JOBSTATUS.APPROVED,JOBSTATUS.REJECTED])
    status:JOBSTATUS
}