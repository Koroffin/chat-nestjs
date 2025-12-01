import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Request,
  Param,
} from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { PaginationQueryDto } from '../users/dto/pagination-query.dto';

@Controller('api/conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  async findAll(@Request() req: any, @Query() query: PaginationQueryDto) {
    const userId = req.user.userId;
    const result = await this.conversationsService.findUserConversations(
      userId,
      query.page,
    );
    return { ...result, currentUserId: userId };
  }

  @Get(':id')
  async findById(@Request() req: any, @Param('id') id: string) {
    const userId = req.user.userId;
    return this.conversationsService.findById(userId, id);
  }

  @Post()
  async create(@Request() req: any, @Body() dto: CreateConversationDto) {
    const currentUserId = req.user.userId;
    return this.conversationsService.create(currentUserId, dto.userId);
  }
}
