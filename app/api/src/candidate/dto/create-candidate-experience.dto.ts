import {
  IsBoolean,
  IsDateString,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  ValidateIf,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCandidateExperienceDto {
  @ApiProperty({ example: 'ООО Рога и Копыта', maxLength: 200 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  companyName!: string;

  @ApiProperty({ example: 'Frontend Developer', maxLength: 200 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  position!: string;

  @ApiProperty({ example: '2023-01-15' })
  @IsDateString({ strict: true })
  startDate!: string;

  @ApiPropertyOptional({ example: '2025-06-30' })
  @IsOptional()
  @IsDateString({ strict: true })
  endDate?: string;

  @ApiPropertyOptional({ example: true })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isCurrent?: boolean;

  @ApiPropertyOptional({
    example: 'Разрабатывал интерфейсы на React и TypeScript.',
    maxLength: 5000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  achievements?: string;

  @ApiPropertyOptional({ type: [String], example: ['NestJS', 'PostgreSQL'] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  technologies?: string[];

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}
