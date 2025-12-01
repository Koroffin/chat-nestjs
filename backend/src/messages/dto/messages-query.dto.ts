import {
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsMongoId,
} from 'class-validator';

export class MessagesQueryDto {
  @IsMongoId()
  @IsNotEmpty()
  conversation_id: string;

  @IsOptional()
  @IsDateString()
  timestamp?: string;
}
