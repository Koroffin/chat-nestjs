import request from 'supertest';

describe('ConversationsController (e2e)', () => {
  describe('GET /api/conversations', () => {
    it('should return user conversations with pagination', async () => {
      // Create test conversations
      await globalThis.testConversationModel.create({
        users: [globalThis.testUser1Id, globalThis.testUser2Id],
      });
      await globalThis.testConversationModel.create({
        users: [globalThis.testUser1Id, globalThis.testUser3Id],
      });

      const response = await request(globalThis.testApp.getHttpServer())
        .get('/api/conversations?page=1')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      expect(response.body.conversations.length).toBe(2);
      expect(response.body.total).toBe(2);
    });

    it('should require authentication', async () => {
      await request(globalThis.testApp.getHttpServer())
        .get('/api/conversations')
        .expect(401);
    });
  });

  describe('GET /api/conversations/:id', () => {
    it('should return conversation when user is a member', async () => {
      const conversation = await globalThis.testConversationModel.create({
        users: [globalThis.testUser1Id, globalThis.testUser2Id],
      });

      const response = await request(globalThis.testApp.getHttpServer())
        .get(`/api/conversations/${conversation._id}`)
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      expect(response.body._id).toBe(conversation._id.toString());
    });

    it('should return 404 when conversation does not exist', async () => {
      const fakeId = '507f1f77bcf86cd799439011';

      const response = await request(globalThis.testApp.getHttpServer())
        .get(`/api/conversations/${fakeId}`)
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(404);

      expect(response.body.message).toBe('Conversation not found');
    });

    it('should return 403 when user is not a member', async () => {
      const conversation = await globalThis.testConversationModel.create({
        users: [globalThis.testUser2Id, globalThis.testUser3Id],
      });

      const response = await request(globalThis.testApp.getHttpServer())
        .get(`/api/conversations/${conversation._id}`)
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(403);

      expect(response.body.message).toBe(
        'You are not a member of this conversation',
      );
    });
  });

  describe('POST /api/conversations', () => {
    it('should create new conversation', async () => {
      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/conversations')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .send({ userId: globalThis.testUser2Id })
        .expect(201);

      expect(response.body.users).toContain(globalThis.testUser1Id);
      expect(response.body.users).toContain(globalThis.testUser2Id);
    });

    it('should return 400 when trying to create conversation with self', async () => {
      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/conversations')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .send({ userId: globalThis.testUser1Id })
        .expect(400);

      expect(response.body.message).toBe(
        'You cannot start a conversation with yourself',
      );
    });
  });
});
