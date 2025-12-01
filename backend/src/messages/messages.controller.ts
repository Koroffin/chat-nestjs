import { Controller, Get, Post, Body, Query, Request } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesQueryDto } from './dto/messages-query.dto';
import { CreateMessageDto } from './dto/create-message.dto';

@Controller('api/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  async findAll(@Request() req: any, @Query() query: MessagesQueryDto) {
    const userId = req.user.userId;
    return this.messagesService.findMessages(
      userId,
      query.conversation_id,
      query.timestamp,
    );
  }

  @Post()
  async create(@Request() req: any, @Body() dto: CreateMessageDto) {
    const userId = req.user.userId;
    return this.messagesService.createMessage(
      userId,
      dto.conversationId,
      dto.message,
    );
  }
}
