import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('MessagesService', () => {
  let testConversationId: string;

  beforeEach(async () => {
    // Create a test conversation for service tests
    const conversation = await globalThis.testConversationModel.create({
      users: [globalThis.testUser1Id, globalThis.testUser2Id],
    });
    testConversationId = conversation._id.toString();
  });

  describe('findMessages', () => {
    it('should return messages for valid conversation member', async () => {
      // Create test messages
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'First message',
        sentAt: new Date('2024-01-01T10:00:00Z'),
      });
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser2Id,
        message: 'Second message',
        sentAt: new Date('2024-01-01T11:00:00Z'),
      });

      const messages = await globalThis.testMessagesService.findMessages(
        globalThis.testUser1Id,
        testConversationId,
      );

      expect(messages.length).toBe(2);
      expect(messages[0].message).toBe('First message');
      expect(messages[1].message).toBe('Second message');
    });

    it('should throw NotFoundException when conversation not found', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      await expect(
        globalThis.testMessagesService.findMessages(
          globalThis.testUser1Id,
          fakeId,
        ),
      ).rejects.toThrow(NotFoundException);
      await expect(
        globalThis.testMessagesService.findMessages(
          globalThis.testUser1Id,
          fakeId,
        ),
      ).rejects.toThrow('Conversation not found');
    });

    it('should throw ForbiddenException when user is not a member', async () => {
      const otherConversation = await globalThis.testConversationModel.create({
        users: [globalThis.testUser2Id, globalThis.testUser3Id],
      });

      await expect(
        globalThis.testMessagesService.findMessages(
          globalThis.testUser1Id,
          otherConversation._id.toString(),
        ),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        globalThis.testMessagesService.findMessages(
          globalThis.testUser1Id,
          otherConversation._id.toString(),
        ),
      ).rejects.toThrow('You are not a member of this conversation');
    });

    it('should support timestamp-based pagination', async () => {
      // Create messages with different timestamps
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'Old message',
        sentAt: new Date('2024-01-01T10:00:00Z'),
      });
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'Middle message',
        sentAt: new Date('2024-01-01T11:00:00Z'),
      });
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'New message',
        sentAt: new Date('2024-01-01T12:00:00Z'),
      });

      // Query messages before timestamp
      const timestamp = new Date('2024-01-01T11:30:00Z').toISOString();
      const messages = await globalThis.testMessagesService.findMessages(
        globalThis.testUser1Id,
        testConversationId,
        timestamp,
      );

      expect(messages.length).toBe(2);
      expect(messages[0].message).toBe('Old message');
      expect(messages[1].message).toBe('Middle message');
    });

    it('should return messages in ascending order (oldest to newest)', async () => {
      // Create messages in random order
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'Third message',
        sentAt: new Date('2024-01-01T12:00:00Z'),
      });
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'First message',
        sentAt: new Date('2024-01-01T10:00:00Z'),
      });
      await globalThis.testMessageModel.create({
        conversationId: testConversationId,
        sender: globalThis.testUser1Id,
        message: 'Second message',
        sentAt: new Date('2024-01-01T11:00:00Z'),
      });

      const messages = await globalThis.testMessagesService.findMessages(
        globalThis.testUser1Id,
        testConversationId,
      );

      expect(messages.length).toBe(3);
      expect(messages[0].message).toBe('First message');
      expect(messages[1].message).toBe('Second message');
      expect(messages[2].message).toBe('Third message');
    });
  });

  describe('createMessage', () => {
    it('should create message when user is member', async () => {
      const message = await globalThis.testMessagesService.createMessage(
        globalThis.testUser1Id,
        testConversationId,
        'Test message',
      );

      expect(message.conversationId).toBe(testConversationId);
      expect(message.sender).toBe(globalThis.testUser1Id);
      expect(message.message).toBe('Test message');
      expect(message.sentAt).toBeDefined();
    });

    it('should throw NotFoundException when conversation not found', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      await expect(
        globalThis.testMessagesService.createMessage(
          globalThis.testUser1Id,
          fakeId,
          'Test message',
        ),
      ).rejects.toThrow(NotFoundException);
      await expect(
        globalThis.testMessagesService.createMessage(
          globalThis.testUser1Id,
          fakeId,
          'Test message',
        ),
      ).rejects.toThrow('Conversation not found');
    });

    it('should throw ForbiddenException when user is not a member', async () => {
      const otherConversation = await globalThis.testConversationModel.create({
        users: [globalThis.testUser2Id, globalThis.testUser3Id],
      });

      await expect(
        globalThis.testMessagesService.createMessage(
          globalThis.testUser1Id,
          otherConversation._id.toString(),
          'Test message',
        ),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        globalThis.testMessagesService.createMessage(
          globalThis.testUser1Id,
          otherConversation._id.toString(),
          'Test message',
        ),
      ).rejects.toThrow('You are not a member of this conversation');
    });

    it('should set sender and sentAt correctly', async () => {
      const beforeCreate = new Date();
      const message = await globalThis.testMessagesService.createMessage(
        globalThis.testUser1Id,
        testConversationId,
        'Test message',
      );
      const afterCreate = new Date();

      expect(message.sender).toBe(globalThis.testUser1Id);
      expect(new Date(message.sentAt).getTime()).toBeGreaterThanOrEqual(
        beforeCreate.getTime(),
      );
      expect(new Date(message.sentAt).getTime()).toBeLessThanOrEqual(
        afterCreate.getTime(),
      );
    });
  });
});
