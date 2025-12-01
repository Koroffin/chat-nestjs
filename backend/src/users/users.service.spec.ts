import { ConflictException } from '@nestjs/common';

describe('UsersService', () => {
  describe('create', () => {
    it('should create user and return data without password', async () => {
      const timestamp = Date.now();
      const createUserDto = {
        username: `newuser_${timestamp}`,
        email: `newuser_${timestamp}@test.com`,
        password: 'password123',
      };

      const user = await globalThis.testUsersService.create(createUserDto);

      expect(user.username).toBe(createUserDto.username);
      expect(user.email).toBe(createUserDto.email);
      expect(user).not.toHaveProperty('password');
    });

    it('should throw ConflictException when email already exists', async () => {
      const timestamp = Date.now();
      const createUserDto = {
        username: `user_${timestamp}`,
        email: `conflict_${timestamp}@test.com`,
        password: 'password123',
      };

      await globalThis.testUsersService.create(createUserDto);

      const duplicateDto = {
        username: `differentuser_${timestamp}`,
        email: createUserDto.email,
        password: 'password123',
      };

      await expect(
        globalThis.testUsersService.create(duplicateDto),
      ).rejects.toThrow(ConflictException);
      await expect(
        globalThis.testUsersService.create(duplicateDto),
      ).rejects.toThrow('Email already exists');
    });

    it('should throw ConflictException when username already exists', async () => {
      const timestamp = Date.now();
      const createUserDto = {
        username: `conflict_user_${timestamp}`,
        email: `user_${timestamp}@test.com`,
        password: 'password123',
      };

      await globalThis.testUsersService.create(createUserDto);

      const duplicateDto = {
        username: createUserDto.username,
        email: `different_${timestamp}@test.com`,
        password: 'password123',
      };

      await expect(
        globalThis.testUsersService.create(duplicateDto),
      ).rejects.toThrow(ConflictException);
      await expect(
        globalThis.testUsersService.create(duplicateDto),
      ).rejects.toThrow('Username already exists');
    });

    it('should throw ConflictException on MongoDB duplicate key error', async () => {
      const timestamp = Date.now();
      const createUserDto = {
        username: `duplicatekey_${timestamp}`,
        email: `duplicate_${timestamp}@test.com`,
        password: 'password123',
      };

      await globalThis.testUserModel.create(createUserDto);

      await expect(
        globalThis.testUsersService.create(createUserDto),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('validateUser', () => {
    it('should return user without password when credentials valid', async () => {
      const user = await globalThis.testUsersService.validateUser(
        'jesttests',
        'testtest',
      );

      expect(user).not.toBeNull();
      expect(user.username).toBe('jesttests');
      expect(user).not.toHaveProperty('password');
    });

    it('should return null when user not found', async () => {
      const user = await globalThis.testUsersService.validateUser(
        'nonexistentuser',
        'password123',
      );

      expect(user).toBeNull();
    });

    it('should return null when password invalid', async () => {
      const user = await globalThis.testUsersService.validateUser(
        'jesttests',
        'wrongpassword',
      );

      expect(user).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return paginated users without passwords', async () => {
      const result = await globalThis.testUsersService.findAll(1);

      expect(result.users.length).toBeGreaterThan(0);
      expect(result.total).toBeGreaterThan(0);
      result.users.forEach((user) => {
        expect(user).not.toHaveProperty('password');
      });
    });

    it('should return empty array when page is beyond total', async () => {
      const result = await globalThis.testUsersService.findAll(999);

      expect(result.users.length).toBe(0);
    });

    it('should support pagination', async () => {
      const page1 = await globalThis.testUsersService.findAll(1);
      const page2 = await globalThis.testUsersService.findAll(2);

      expect(page1.total).toBeGreaterThan(0);
      expect(page2.users.length).toBeLessThanOrEqual(page1.users.length);
    });
  });
});
