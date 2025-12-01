import { Test, TestingModule } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module';
import { User } from '../src/users/schemas/user.schema';
import { Conversation } from '../src/conversations/schemas/conversation.schema';
import { Message } from '../src/conversations/schemas/message.schema';
import { ConversationsService } from '../src/conversations/conversations.service';
import { MessagesService } from '../src/messages/messages.service';
import { UsersService } from '../src/users/users.service';
import { Model } from 'mongoose';
import { getModelToken } from '@nestjs/mongoose';

beforeAll(async () => {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.use(cookieParser());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.init();

  const userModel = moduleFixture.get<Model<User>>(getModelToken(User.name));
  const conversationModel = moduleFixture.get<Model<Conversation>>(
    getModelToken(Conversation.name),
  );
  const messageModel = moduleFixture.get<Model<Message>>(
    getModelToken(Message.name),
  );
  const conversationsService =
    moduleFixture.get<ConversationsService>(ConversationsService);
  const messagesService = moduleFixture.get<MessagesService>(MessagesService);
  const usersService = moduleFixture.get<UsersService>(UsersService);

  // Get or create test users
  let user1 = await userModel.findOne({ username: 'jesttests' });
  if (!user1) {
    user1 = new userModel({
      username: 'jesttests',
      email: 'jesttest@test.test',
      password: 'testtest',
    });
    await user1.save();
  }
  const testUser1Id = user1._id.toString();

  let user2 = await userModel.findOne({ username: 'jesttests_user2' });
  if (!user2) {
    user2 = new userModel({
      username: 'jesttests_user2',
      email: 'jesttest2@test.test',
      password: 'testtest',
    });
    await user2.save();
  }
  const testUser2Id = user2._id.toString();

  let user3 = await userModel.findOne({ username: 'jesttests_user3' });
  if (!user3) {
    user3 = new userModel({
      username: 'jesttests_user3',
      email: 'jesttest3@test.test',
      password: 'testtest',
    });
    await user3.save();
  }
  const testUser3Id = user3._id.toString();

  // Get JWT token for jesttests user
  const loginResponse = await request(app.getHttpServer())
    .post('/api/users/login')
    .send({ username: 'jesttests', password: 'testtest' })
    .expect(200);

  const cookies = loginResponse.headers['set-cookie'];
  const authToken = cookies
    .find((cookie: string) => cookie.startsWith('session='))
    .split(';')[0]
    .split('=')[1];

  // Store in globalThis for access in test files
  globalThis.testApp = app;
  globalThis.testUserModel = userModel;
  globalThis.testConversationModel = conversationModel;
  globalThis.testMessageModel = messageModel;
  globalThis.testConversationsService = conversationsService;
  globalThis.testMessagesService = messagesService;
  globalThis.testUsersService = usersService;
  globalThis.testUser1Id = testUser1Id;
  globalThis.testUser2Id = testUser2Id;
  globalThis.testUser3Id = testUser3Id;
  globalThis.testAuthToken = authToken;
});

// Global cleanup after each test to ensure test isolation
afterEach(async () => {
  // Clean up messages from test conversations
  if (globalThis.testMessageModel && globalThis.testConversationModel) {
    const testConversations = await globalThis.testConversationModel.find({
      users: {
        $in: [
          globalThis.testUser1Id,
          globalThis.testUser2Id,
          globalThis.testUser3Id,
        ],
      },
    });
    const conversationIds = testConversations.map((c) => c._id.toString());
    await globalThis.testMessageModel.deleteMany({
      conversationId: { $in: conversationIds },
    });
  }

  // Clean up conversations involving test users
  if (globalThis.testConversationModel) {
    await globalThis.testConversationModel.deleteMany({
      users: {
        $in: [
          globalThis.testUser1Id,
          globalThis.testUser2Id,
          globalThis.testUser3Id,
        ],
      },
    });
  }
  // Note: We don't clean up users here to avoid accidentally deleting production data.
  // The three test users (testUser1, testUser2, testUser3) are permanent fixtures.
  // Any additional users created during tests will have unique emails/usernames
  // and won't interfere with other tests.
});

afterAll(async () => {
  if (globalThis.testApp) {
    await globalThis.testApp.close();
  }
});
