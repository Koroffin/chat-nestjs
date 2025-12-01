import request from 'supertest';

describe('UsersController (e2e)', () => {
  describe('GET /api/users', () => {
    it('should return paginated users list', async () => {
      const response = await request(globalThis.testApp.getHttpServer())
        .get('/api/users?page=1')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      expect(response.body.users.length).toBeGreaterThan(0);
      expect(response.body.total).toBeGreaterThan(0);
      response.body.users.forEach((user) => {
        expect(user).not.toHaveProperty('password');
      });
    });

    it('should require authentication', async () => {
      await request(globalThis.testApp.getHttpServer())
        .get('/api/users')
        .expect(401);
    });

    it('should support pagination', async () => {
      const page1 = await request(globalThis.testApp.getHttpServer())
        .get('/api/users?page=1')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      const page2 = await request(globalThis.testApp.getHttpServer())
        .get('/api/users?page=2')
        .set('Cookie', [`session=${globalThis.testAuthToken}`])
        .expect(200);

      expect(page1.body.total).toBeGreaterThan(0);
      expect(page2.body.users.length).toBeLessThanOrEqual(
        page1.body.users.length,
      );
    });
  });

  describe('POST /api/users', () => {
    it('should create new user and return 201', async () => {
      const timestamp = Date.now();
      const createUserDto = {
        username: `testusercreate_${timestamp}`,
        email: `testcreate_${timestamp}@test.com`,
        password: 'password123',
      };

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users')
        .send(createUserDto)
        .expect(201);

      expect(response.body.username).toBe(createUserDto.username);
      expect(response.body.email).toBe(createUserDto.email);
      expect(response.body).not.toHaveProperty('password');
    });

    it('should return 409 when email already exists', async () => {
      const existingUser = await globalThis.testUserModel.findById(
        globalThis.testUser1Id,
      );

      const timestamp = Date.now();
      const createUserDto = {
        username: `differentusername_${timestamp}`,
        email: existingUser.email,
        password: 'password123',
      };

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users')
        .send(createUserDto)
        .expect(409);

      expect(response.body.message).toBe('Email already exists');
    });

    it('should return 409 when username already exists', async () => {
      const existingUser = await globalThis.testUserModel.findById(
        globalThis.testUser1Id,
      );

      const timestamp = Date.now();
      const createUserDto = {
        username: existingUser.username,
        email: `different_${timestamp}@email.com`,
        password: 'password123',
      };

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users')
        .send(createUserDto)
        .expect(409);

      expect(response.body.message).toBe('Username already exists');
    });

    it('should return validation errors for invalid DTO', async () => {
      const invalidDto = {
        username: '',
        email: 'notanemail',
        password: 'short',
      };

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users')
        .send(invalidDto)
        .expect(400);

      expect(response.body.message).toBeDefined();
    });
  });

  describe('POST /api/users/login', () => {
    it('should return user data and set session cookie', async () => {
      const existingUser = await globalThis.testUserModel.findById(
        globalThis.testUser1Id,
      );

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users/login')
        .send({ username: existingUser.username, password: 'testtest' })
        .expect(200);

      expect(response.body.message).toBe('Login successful');
      expect(response.body.user.username).toBe(existingUser.username);
      expect(response.body.user.email).toBe(existingUser.email);
      expect(response.body.user).not.toHaveProperty('password');

      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const sessionCookie = cookies.find((cookie: string) =>
        cookie.startsWith('session='),
      );
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie).toContain('HttpOnly');
    });

    it('should return 401 when credentials invalid', async () => {
      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users/login')
        .send({ username: 'nonexistent', password: 'wrongpassword' })
        .expect(401);

      expect(response.body.message).toBe(
        'Login and/or password does not match',
      );
    });

    it('should return 401 when password invalid', async () => {
      const existingUser = await globalThis.testUserModel.findById(
        globalThis.testUser1Id,
      );

      const response = await request(globalThis.testApp.getHttpServer())
        .post('/api/users/login')
        .send({ username: existingUser.username, password: 'wrongpassword' })
        .expect(401);

      expect(response.body.message).toBe(
        'Login and/or password does not match',
      );
    });
  });
});
