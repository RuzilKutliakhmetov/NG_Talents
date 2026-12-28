import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';

export const checklist = [
  'title',
  'description',
  'requirements',
  'conditions',
  'materials',
  'fraud',
  'employer',
] as const;
export const reasons = {
  REJECT: {
    FRAUD: 'Признаки мошенничества',
    FALSE_DATA: 'Недостоверная информация',
    DUPLICATE: 'Дубликат',
    PROHIBITED: 'Запрещённая деятельность',
    DISCRIMINATION: 'Дискриминация',
    LAW: 'Нарушение законодательства',
    RULES: 'Нарушение правил',
    SPAM: 'Спам',
    OTHER: 'Другое',
  },
  RETURN_FOR_REVISION: {
    TITLE: 'Название',
    DESCRIPTION: 'Описание',
    CONDITIONS: 'Условия',
    SALARY: 'Заработная плата',
    CONTACTS: 'Контакты',
    FORMAT: 'Оформление',
    REQUIREMENTS: 'Требования',
    LINKS: 'Запрещённые ссылки',
    OTHER: 'Другое',
  },
  UNPUBLISH: {
    COMPLAINT: 'Подтверждённая жалоба',
    FRAUD: 'Мошенничество',
    RULES: 'Нарушение правил',
    OTHER: 'Другое',
  },
};
export class RoundDto {
  @ApiProperty() @IsUUID() roundId!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(2147483647) version!: number;
}
export class ReviewCommand extends RoundDto {
  @ApiProperty() @IsUUID() requestId!: string;
}
export class ReasonDto extends ReviewCommand {
  @ApiProperty() @IsString() @Length(3, 2000) comment!: string;
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayUnique()
  @ArrayMinSize(1)
  @ArrayMaxSize(9)
  @IsString({ each: true })
  reasons!: string[];
}
export class PublishedDecision {
  @ApiProperty() @IsDateString({ strict: true }) updatedAt!: string;
  @ApiProperty() @IsUUID() requestId!: string;
  @ApiProperty() @IsString() @Length(3, 2000) comment!: string;
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayUnique()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @IsString({ each: true })
  reasons!: string[];
}
export class ReassignDto extends ReviewCommand {
  @ApiProperty() @IsUUID() assigneeId!: string;
  @ApiProperty() @IsString() @Length(3, 500) comment!: string;
}
export class ChecklistDto extends RoundDto {
  @ApiProperty({ enum: [...checklist], isArray: true })
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(7)
  @IsIn(checklist, { each: true })
  answers!: string[];
}
export class NoteDto extends RoundDto {
  @ApiProperty() @IsString() @Length(0, 4000) body!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(2147483647) noteVersion!: number;
}
export class QuoteDto extends RoundDto {
  @ApiProperty()
  @IsIn([
    'title',
    'description',
    'responsibilities',
    'requirementsText',
    'conditions',
    'schedule',
    'locationAddress',
  ])
  field!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(20000) startOffset!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(20000) endOffset!: number;
  @ApiProperty() @IsString() @Length(1, 2000) quote!: string;
  @ApiProperty() @IsString() @Length(3, 2000) comment!: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() visibleToEmployer?: boolean;
}
export class ResolveDto extends RoundDto {
  @ApiProperty() @IsBoolean() resolved!: boolean;
}
