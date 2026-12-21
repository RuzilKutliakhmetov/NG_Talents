import { IsBoolean, IsEnum, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { SubscriptionFrequency } from '../../generated/prisma/client.js';

export class CreateSavedSearchDto {
  @IsOptional() @IsString() @MaxLength(120) name?: string;
  @IsObject() filters!: Record<string, unknown>;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsEnum(SubscriptionFrequency) frequency?: SubscriptionFrequency;
}
