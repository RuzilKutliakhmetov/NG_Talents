import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ maxLength: 5000 })
  @IsString()
  @MaxLength(5000)
  body!: string;

  @ApiProperty({
    description:
      'Client-generated UUID. Reuse it when retrying the same send request.',
  })
  @IsUUID()
  clientMessageId!: string;

  @ApiProperty({ required: false, nullable: true })
  @IsOptional()
  @IsUUID()
  replyToId?: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsUUID('4', { each: true })
  attachmentIds?: string[];
}
