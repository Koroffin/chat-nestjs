import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Conversation,
  ConversationDocument,
} from './schemas/conversation.schema';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
  ) {}

  async create(
    currentUserId: string,
    targetUserId: string,
  ): Promise<Conversation> {
    if (currentUserId === targetUserId) {
      throw new BadRequestException(
        'You cannot start a conversation with yourself',
      );
    }

    // Check if conversation already exists between these two users
    const existingConversation = await this.conversationModel
      .findOne({
        users: { $all: [currentUserId, targetUserId] },
      })
      .lean()
      .exec();

    if (existingConversation) {
      return existingConversation;
    }

    // Create new conversation if none exists
    const conversation = new this.conversationModel({
      users: [currentUserId, targetUserId],
    });

    return conversation.save();
  }

  async findUserConversations(
    userId: string,
    page: number = 1,
  ): Promise<{ conversations: Conversation[]; total: number }> {
    const skip = (page - 1) * 100;
    const limit = 100;

    const [conversations, total] = await Promise.all([
      this.conversationModel
        .find({ users: userId })
        .populate('users', 'username email')
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      this.conversationModel.countDocuments({ users: userId }).exec(),
    ]);

    return { conversations, total };
  }

  async findById(
    userId: string,
    conversationId: string,
  ): Promise<Conversation> {
    const conversation = await this.conversationModel
      .findById(conversationId)
      .populate('users', 'username email')
      .lean()
      .exec();

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const isMember = (
      conversation.users as unknown as Array<{ _id: unknown }>
    ).some((user) => String(user._id) === userId);

    if (!isMember) {
      throw new ForbiddenException('You are not a member of this conversation');
    }

    return conversation;
  }
}
