import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import {
  Conversation,
  ConversationDocument,
} from '../conversations/schemas/conversation.schema';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3444', 'http://localhost:5173'],
    credentials: true,
  },
})
export class MessagesGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  constructor(
    private jwtService: JwtService,
    @InjectModel(Conversation.name)
    private conversationModel: Model<ConversationDocument>,
  ) {}

  async handleConnection(client: Socket) {
    try {
      // Extract JWT from cookies
      const cookies = client.handshake.headers.cookie;
      if (!cookies) {
        throw new WsException('No authentication cookie provided');
      }

      // Parse session cookie
      const sessionCookie = cookies
        .split('; ')
        .find((c) => c.startsWith('session='));
      if (!sessionCookie) {
        throw new WsException('Session cookie not found');
      }

      const token = sessionCookie.split('=')[1];

      // Verify JWT
      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
      });

      // Store userId in socket data for later use
      client.data.userId = payload.sub;

      console.log(`Client connected: ${client.id}, userId: ${payload.sub}`);
    } catch (error) {
      console.error('WebSocket authentication failed:', error.message);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe')
  async handleSubscribe(client: Socket, conversationId: string): Promise<void> {
    try {
      const userId = client.data.userId;
      if (!userId) {
        throw new WsException('Unauthenticated');
      }

      // Verify user is member of conversation
      const conversation = await this.conversationModel
        .findById(conversationId)
        .lean()
        .exec();

      if (!conversation) {
        throw new WsException('Conversation not found');
      }

      const isMember = conversation.users.some(
        (userId) => userId.toString() === client.data.userId,
      );
      if (!isMember) {
        throw new WsException('You are not a member of this conversation');
      }

      // Join room
      client.join(conversationId);
      console.log(
        `Client ${client.id} subscribed to conversation ${conversationId}`,
      );
    } catch (error) {
      console.error('Subscription error:', error.message);
      client.emit('error', { message: error.message });
    }
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(client: Socket, conversationId: string): void {
    client.leave(conversationId);
    console.log(
      `Client ${client.id} unsubscribed from conversation ${conversationId}`,
    );
  }

  @OnEvent('message.created')
  handleMessageCreated(payload: {
    conversationId: string;
    message: any;
    senderId: string;
  }): void {
    // Find all socket IDs for the sender
    const senderSocketIds: string[] = [];
    this.server.sockets.sockets.forEach((socket) => {
      if (socket.data.userId === payload.senderId) {
        senderSocketIds.push(socket.id);
      }
    });

    // Broadcast to conversation room excluding sender's sockets
    this.server
      .to(payload.conversationId)
      .except(senderSocketIds)
      .emit('newMessage', payload.message);
  }
}
