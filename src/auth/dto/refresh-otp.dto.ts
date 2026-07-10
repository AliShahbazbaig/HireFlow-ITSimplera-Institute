import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class RefreshOtpDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  email!: string;
}