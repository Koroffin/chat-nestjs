#!/usr/bin/env ts-node

/**
 * Migration script to create users collection with unique indexes
 *
 * This script is idempotent - safe to run multiple times
 *
 * Usage: npm run migrate:users
 */

import { MongoClient } from 'mongodb';

async function migrateUsersCollection() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app';
  const client = new MongoClient(uri);

  try {
    console.log('Connecting to MongoDB...');
    await client.connect();
    console.log('Connected successfully');

    const db = client.db();
    const collections = await db.listCollections({ name: 'users' }).toArray();

    if (collections.length === 0) {
      console.log('Creating users collection...');
      await db.createCollection('users');
      console.log('Users collection created');
    } else {
      console.log('Users collection already exists');
    }

    const usersCollection = db.collection('users');

    console.log('Creating unique index on email...');
    await usersCollection.createIndex({ email: 1 }, { unique: true });
    console.log('Email index created');

    console.log('Creating unique index on username...');
    await usersCollection.createIndex({ username: 1 }, { unique: true });
    console.log('Username index created');

    console.log('\nMigration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('Connection closed');
  }
}

migrateUsersCollection();
