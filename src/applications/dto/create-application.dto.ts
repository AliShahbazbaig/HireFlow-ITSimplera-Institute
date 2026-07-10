import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional,IsString } from "class-validator";


export class CreateApplicationDto{
    @ApiPropertyOptional({example:'I am excited to apply because..'})
    @IsOptional()
    @IsString()
    coverLetter?:string 
}