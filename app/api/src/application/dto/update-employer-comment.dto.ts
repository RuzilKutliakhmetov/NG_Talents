import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsString, MaxLength } from 'class-validator';

export const EMPLOYER_COMMENT_LIMIT = 1000;

export class UpdateEmployerCommentDto {
  @ApiProperty({
    description:
      'Внутренняя заметка работодателя. Для очистки передайте пустую строку. Строка из одних пробелов недопустима.',
    example: 'Уточнить удобное время собеседования.',
    maxLength: EMPLOYER_COMMENT_LIMIT,
  })
  @IsDefined({ message: 'Передайте поле comment.' })
  @IsString({ message: 'Комментарий должен быть строкой.' })
  @MaxLength(EMPLOYER_COMMENT_LIMIT, {
    message: 'Максимальная длина комментария — 1000 символов.',
  })
  comment!: string;
}
