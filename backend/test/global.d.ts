import { INestApplication } from '@nestjs/common';
import { Model } from 'mongoose';
import { User } from '../src/users/schemas/user.schema';
import { Conversation } from '../src/conversations/schemas/conversation.schema';
import { ConversationsService } from '../src/conversations/conversations.service';

declare global {
  var testApp: INestApplication;
  var testUserModel: Model<User>;
  var testConversationModel: Model<Conversation>;
  var testConversationsService: ConversationsService;
  var testUser1Id: string;
  var testUser2Id: string;
  var testUser3Id: string;
  var testAuthToken: string;
}

export {};
