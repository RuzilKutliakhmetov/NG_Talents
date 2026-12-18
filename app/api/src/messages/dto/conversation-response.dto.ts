import { ApiProperty } from '@nestjs/swagger';
import {
  ApplicationStatus,
  UserRole,
  VacancyStatus,
} from '../../generated/prisma/client.js';
import { MessageResponseDto } from './message-response.dto.js';

export class ConversationParticipantResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  displayName!: string;

  @ApiProperty({ enum: [UserRole.CANDIDATE, UserRole.EMPLOYER] })
  role!: UserRole;

  @ApiProperty({ nullable: true, required: false })
  logoUrl?: string | null;

  @ApiProperty({ required: false })
  isOnline?: boolean;

  @ApiProperty({ nullable: true, required: false })
  lastActiveAt?: string | null;
}

export class ConversationSummaryResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  applicationId!: string;

  @ApiProperty({ enum: ApplicationStatus })
  applicationStatus!: ApplicationStatus;

  @ApiProperty()
  vacancyId!: string;

  @ApiProperty()
  vacancyTitle!: string;

  @ApiProperty()
  organizationName!: string;

  @ApiProperty({ type: ConversationParticipantResponseDto })
  otherParticipant!: ConversationParticipantResponseDto;

  @ApiProperty({ type: MessageResponseDto, nullable: true })
  lastMessage!: MessageResponseDto | null;

  @ApiProperty()
  unreadCount!: number;

  @ApiProperty()
  updatedAt!: Date;
}

export class ConversationPaginationDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  totalPages!: number;
}

export class ConversationPageResponseDto {
  @ApiProperty({ type: [ConversationSummaryResponseDto] })
  items!: ConversationSummaryResponseDto[];

  @ApiProperty({ type: ConversationPaginationDto })
  pagination!: ConversationPaginationDto;
}

export class ConversationDetailResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  applicationId!: string;

  @ApiProperty({ enum: ApplicationStatus })
  applicationStatus!: ApplicationStatus;

  @ApiProperty()
  vacancyId!: string;

  @ApiProperty()
  vacancyTitle!: string;

  @ApiProperty()
  organizationName!: string;

  @ApiProperty({ enum: VacancyStatus })
  vacancyStatus!: VacancyStatus;

  @ApiProperty({ type: ConversationParticipantResponseDto })
  otherParticipant!: ConversationParticipantResponseDto;
}
