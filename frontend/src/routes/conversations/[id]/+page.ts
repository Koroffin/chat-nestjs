import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

interface Message {
  _id: string;
  conversationId: string;
  sender: string;
  message: string;
  sentAt: string;
}

interface ConversationUser {
  _id: string;
  username: string;
}

interface Conversation {
  _id: string;
  users: ConversationUser[];
  createdAt: string;
  updatedAt: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3445';

export const load: PageLoad = async ({ fetch, params }) => {
  const conversationId = params.id;

  try {
    // Load messages and conversation in parallel
    const [messagesResponse, conversationResponse] = await Promise.all([
      fetch(`${API_URL}/api/messages?conversation_id=${conversationId}`, {
        credentials: 'include',
      }),
      fetch(`${API_URL}/api/conversations/${conversationId}`, {
        credentials: 'include',
      }),
    ]);

    // Check for auth errors first (redirect takes precedence)
    if (
      messagesResponse.status === 401 ||
      conversationResponse.status === 401
    ) {
      redirect(307, '/login');
    }

    if (!messagesResponse.ok) {
      throw new Error(`Failed to fetch messages: ${messagesResponse.status}`);
    }

    if (!conversationResponse.ok) {
      throw new Error(
        `Failed to fetch conversation: ${conversationResponse.status}`,
      );
    }

    const messages: Message[] = await messagesResponse.json();
    const conversation: Conversation = await conversationResponse.json();

    return {
      messages,
      conversation,
      conversationId,
      error: '',
    };
  } catch (err) {
    return {
      messages: [],
      conversation: null,
      conversationId,
      error: err instanceof Error ? err.message : 'Failed to fetch data',
    };
  }
};
