import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  Message,
  MessageDocument,
} from '../conversations/schemas/message.schema';
import {
  Conversation,
  ConversationDocument,
} from '../conversations/schemas/conversation.schema';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name)
    private messageModel: Model<MessageDocument>,
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
    private eventEmitter: EventEmitter2,
  ) {}

  async findMessages(
    userId: string,
    conversationId: string,
    timestamp?: string,
  ): Promise<Message[]> {
    // Verify user is member of conversation
    const conversation = await this.conversationModel
      .findById(conversationId)
      .lean()
      .exec();

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!conversation.users.some((_id) => String(_id) === userId)) {
      throw new ForbiddenException('You are not a member of this conversation');
    }

    // Build query
    const query: any = { conversationId };
    if (timestamp) {
      query.sentAt = { $lt: new Date(timestamp) };
    }

    // Fetch messages: descending by sentAt for query, then reverse to ascending
    const messages = await this.messageModel
      .find(query)
      .sort({ sentAt: -1 })
      .limit(100)
      .lean()
      .exec();

    // Return in ascending order (oldest to newest)
    return messages.reverse();
  }

  async createMessage(
    userId: string,
    conversationId: string,
    message: string,
  ): Promise<Message> {
    // Verify user is member of conversation
    const conversation = await this.conversationModel
      .findById(conversationId)
      .lean()
      .exec();

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (!conversation.users.some((_id) => String(_id) === userId)) {
      throw new ForbiddenException('You are not a member of this conversation');
    }

    // Create message
    const newMessage = new this.messageModel({
      conversationId,
      sender: userId,
      message,
    });

    const savedMessage = await newMessage.save();

    // Emit event for WebSocket gateway to broadcast
    this.eventEmitter.emit('message.created', {
      conversationId,
      message: savedMessage,
      senderId: userId,
    });

    return savedMessage;
  }
}
