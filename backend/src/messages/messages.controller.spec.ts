import request from 'supertest';

describe('MessagesController (e2e)', () => {
  let testConversationId: string;

  beforeEach(async () => {
    // Create a test conversation for message tests
    const conversation = await globalThis.testConversationModel.create({
      users: [globalThis.testUser1Id, globalThis.testUser2Id],
    });
    testConversationId = conversation._id.toString();
  });

  describe('GET /api/messages', () => {
    it('should return messages for conversation with pagination', async () => {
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

      const response = await request(globalThis.testApp.getHttpServer())
        .get(`/api/messages?conversation_id=${testConversationId}`)
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      expect(response.body.length).toBe(2);
      expect(response.body[0].message).toBe('First message');
      expect(response.body[1].message).toBe('Second message');
    });

    it('should require authentication', async () => {
      await request(globalThis.testApp.getHttpServer())
        .get(`/api/messages?conversation_id=${testConversationId}`)
        .expect(401);
    });

    it('should return 404 when conversation not found', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(globalThis.testApp.getHttpServer())
        .get(`/api/messages?conversation_id=${fakeId}`)
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(404);

      expect(response.body.message).toBe('Conversation not found');
    });

    it('should return 403 when user is not a member', async () => {
      const otherConversation = await globalThis.testConversationModel.create({
        users: [globalThis.testUser2Id, globalThis.testUser3Id],
      });

      const response = await request(globalThis.testApp.getHttpServer())
        .get(`/api/messages?conversation_id=${otherConversation._id}`)
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(403);

      expect(response.body.message).toBe(
        'You are not a member of this conversation',
      );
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
        message: 'New message',
        sentAt: new Date('2024-01-01T12:00:00Z'),
      });

      // Query messages before timestamp
      const timestamp = new Date('2024-01-01T11:00:00Z').toISOString();
      const response = await request(globalThis.testApp.getHttpServer())
        .get(
          `/api/messages?conversation_id=${testConversationId}&timestamp=${timestamp}`,
        )
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      expect(response.body.length).toBe(1);
      expect(response.body[0].message).toBe('Old message');
    });
  });

  describe('POST /api/messages', () => {
    it('should create new message', async () => {
      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/messages')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .send({
          conversationId: testConversationId,
          message: 'Test message',
        })
        .expect(201);

      expect(response.body.conversationId).toBe(testConversationId);
      expect(response.body.sender).toBe(globalThis.testUser1Id);
      expect(response.body.message).toBe('Test message');
      expect(response.body.sentAt).toBeDefined();
    });

    it('should require authentication', async () => {
      await request(globalThis.testApp.getHttpServer())
        .post('/api/messages')
        .send({
          conversationId: testConversationId,
          message: 'Test message',
        })
        .expect(401);
    });

    it('should return 404 when conversation not found', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/messages')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .send({
          conversationId: fakeId,
          message: 'Test message',
        })
        .expect(404);

      expect(response.body.message).toBe('Conversation not found');
    });

    it('should return 403 when user is not a member', async () => {
      const otherConversation = await globalThis.testConversationModel.create({
        users: [globalThis.testUser2Id, globalThis.testUser3Id],
      });

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/messages')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .send({
          conversationId: otherConversation._id.toString(),
          message: 'Test message',
        })
        .expect(403);

      expect(response.body.message).toBe(
        'You are not a member of this conversation',
      );
    });
  });
});
