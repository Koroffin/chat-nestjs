#!/usr/bin/env ts-node

/**
 * Migration script to create conversations and messages collections with indexes
 *
 * This script is idempotent - safe to run multiple times
 *
 * Usage: npm run migrate:conversations
 */

import { MongoClient } from 'mongodb';

async function migrateConversationsCollections() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chat-app';
  const client = new MongoClient(uri);

  try {
    console.log('Connecting to MongoDB...');
    await client.connect();
    console.log('Connected successfully');

    const db = client.db();

    // Create conversations collection if it doesn't exist
    const conversationsCollections = await db
      .listCollections({ name: 'conversations' })
      .toArray();

    if (conversationsCollections.length === 0) {
      console.log('Creating conversations collection...');
      await db.createCollection('conversations');
      console.log('Conversations collection created');
    } else {
      console.log('Conversations collection already exists');
    }

    const conversationsCollection = db.collection('conversations');

    console.log('Creating index on users array...');
    await conversationsCollection.createIndex({ users: 1 });
    console.log('Users index created');

    // Create messages collection if it doesn't exist
    const messagesCollections = await db
      .listCollections({ name: 'messages' })
      .toArray();

    if (messagesCollections.length === 0) {
      console.log('Creating messages collection...');
      await db.createCollection('messages');
      console.log('Messages collection created');
    } else {
      console.log('Messages collection already exists');
    }

    const messagesCollection = db.collection('messages');

    console.log('Creating index on conversationId...');
    await messagesCollection.createIndex({ conversationId: 1 });
    console.log('ConversationId index created');

    console.log('\nMigration completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await client.close();
    console.log('Connection closed');
  }
}

migrateConversationsCollections();
