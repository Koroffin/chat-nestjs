import {
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

describe('ConversationsService', () => {
  describe('create', () => {
    it('should create a new conversation between two users', async () => {
      const conversation = await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );

      const userIds = conversation.users.map((id) => id.toString());
      expect(userIds).toContain(globalThis.testUser1Id);
      expect(userIds).toContain(globalThis.testUser2Id);
      expect(conversation.users.length).toBe(2);
    });

    it('should return existing conversation if one already exists', async () => {
      const first = await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );
      const second = await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );

      expect(second._id.toString()).toBe(first._id.toString());
    });

    it('should throw BadRequestException when trying to create conversation with self', async () => {
      await expect(
        globalThis.testConversationsService.create(
          globalThis.testUser1Id,
          globalThis.testUser1Id,
        ),
      ).rejects.toThrow(BadRequestException);
      await expect(
        globalThis.testConversationsService.create(
          globalThis.testUser1Id,
          globalThis.testUser1Id,
        ),
      ).rejects.toThrow('You cannot start a conversation with yourself');
    });
  });

  describe('findUserConversations', () => {
    it('should return conversations for a user', async () => {
      await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );
      await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser3Id,
      );

      const result =
        await globalThis.testConversationsService.findUserConversations(
          globalThis.testUser1Id,
          1,
        );

      expect(result.conversations.length).toBe(2);
      expect(result.total).toBe(2);
    });

    it('should return empty array when user has no conversations', async () => {
      const result =
        await globalThis.testConversationsService.findUserConversations(
          globalThis.testUser2Id,
          1,
        );

      expect(result.conversations.length).toBe(0);
      expect(result.total).toBe(0);
    });

    it('should support pagination', async () => {
      await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );

      const page1 =
        await globalThis.testConversationsService.findUserConversations(
          globalThis.testUser1Id,
          1,
        );
      const page2 =
        await globalThis.testConversationsService.findUserConversations(
          globalThis.testUser1Id,
          2,
        );

      expect(page1.total).toBe(1);
      expect(page2.conversations.length).toBe(0);
    });
  });

  describe('findById', () => {
    it('should return conversation when user is a member', async () => {
      const created = await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );

      const found = await globalThis.testConversationsService.findById(
        globalThis.testUser1Id,
        created._id.toString(),
      );

      expect(found._id.toString()).toBe(created._id.toString());
      expect(found.users.length).toBe(2);
    });

    it('should throw NotFoundException when conversation does not exist', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      await expect(
        globalThis.testConversationsService.findById(
          globalThis.testUser1Id,
          fakeId,
        ),
      ).rejects.toThrow(NotFoundException);
      await expect(
        globalThis.testConversationsService.findById(
          globalThis.testUser1Id,
          fakeId,
        ),
      ).rejects.toThrow('Conversation not found');
    });

    it('should throw ForbiddenException when user is not a member', async () => {
      const created = await globalThis.testConversationsService.create(
        globalThis.testUser1Id,
        globalThis.testUser2Id,
      );

      await expect(
        globalThis.testConversationsService.findById(
          globalThis.testUser3Id,
          created._id.toString(),
        ),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        globalThis.testConversationsService.findById(
          globalThis.testUser3Id,
          created._id.toString(),
        ),
      ).rejects.toThrow('You are not a member of this conversation');
    });
  });
});
