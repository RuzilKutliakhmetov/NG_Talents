import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsString,
  ValidateIf,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { LanguageLevel } from '../../generated/prisma/client.js';

export class CreateCandidateLanguageDto {
  @ApiProperty({ example: 'Английский', maxLength: 100 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ enum: LanguageLevel, example: LanguageLevel.B2 })
  @IsEnum(LanguageLevel)
  level!: LanguageLevel;

  @ApiPropertyOptional({ minimum: 0 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
