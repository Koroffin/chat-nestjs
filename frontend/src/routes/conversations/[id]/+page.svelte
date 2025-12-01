<script lang="ts">
  import type { PageData } from './$types';
  import { io } from 'socket.io-client';

  let { data }: { data: PageData } = $props();

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3445';

  let messageText = $state('');
  let sendError = $state('');
  let isSending = $state(false);

  // Use reactive state for messages to support optimistic updates
  let messages = $state(data.messages);

  // Infinite scroll state
  let isLoadingOlder = $state(false);
  let hasMoreOlder = $state(true);
  let scrollHeightBeforeLoad = 0; // Captured synchronously, not reactive

  // Reference to messages area for auto-scrolling
  let messagesArea: HTMLDivElement;
  // Reference to textarea for focus management
  let messageTextarea: HTMLTextAreaElement;

  // Auto-scroll to bottom when messages change (but not when loading older)
  $effect(() => {
    // Access messages to make this effect reactive
    messages;

    // Only auto-scroll if not loading older messages
    // This preserves the upward scroll behavior
    if (messagesArea && !isLoadingOlder) {
      messagesArea.scrollTop = messagesArea.scrollHeight;
    }
  });

  // Auto-focus textarea on mount
  $effect(() => {
    if (messageTextarea) {
      messageTextarea.focus();
    }
  });

  // WebSocket connection for real-time messages
  $effect(() => {
    const conversationId = data.conversationId;

    // Create socket connection
    const socket = io(API_URL, {
      withCredentials: true,
    });

    // Subscribe to conversation
    socket.emit('subscribe', conversationId);

    // Listen for new messages
    socket.on('newMessage', (message) => {
      messages = [...messages, message];
    });

    // Handle connection errors
    socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
    });

    // Handle server errors (e.g., subscription failures)
    socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
    });

    // Cleanup on unmount or conversationId change
    return () => {
      socket.emit('unsubscribe', conversationId);
      socket.disconnect();
    };
  });

  // Helper function to resolve sender ID to username
  function getSenderDisplay(senderId: string): string {
    // For optimistic messages, sender is already "You"
    if (senderId === 'You') {
      return 'You';
    }

    // For temporary optimistic messages (temp-*)
    if (senderId.startsWith('temp-')) {
      return 'You';
    }

    // Look up username from conversation.users
    if (data.conversation) {
      const user = data.conversation.users.find((u) => u._id === senderId);
      if (user) {
        return user.username;
      }
    }

    // Fallback to showing the ID if user not found
    return senderId;
  }

  // Restore scroll position AFTER DOM updates when loading older messages
  $effect(() => {
    if (!messagesArea || !isLoadingOlder || scrollHeightBeforeLoad === 0)
      return;

    // Track messages to make this effect run when they change
    messages.length;

    // Calculate the height difference and adjust scroll position
    const heightDifference = messagesArea.scrollHeight - scrollHeightBeforeLoad;
    if (heightDifference > 0) {
      messagesArea.scrollTop += heightDifference;
    }

    // Reset state for next load
    scrollHeightBeforeLoad = 0;
    isLoadingOlder = false;
  });

  // Handle scroll event to detect when user scrolls near top
  function handleScroll() {
    if (!messagesArea || isLoadingOlder || !hasMoreOlder) {
      return;
    }

    // Check if scrolled within 100px of top
    if (messagesArea.scrollTop < 100) {
      loadOlderMessages();
    }
  }

  // Load older messages using cursor-based pagination
  async function loadOlderMessages() {
    if (isLoadingOlder || !hasMoreOlder || messages.length === 0) {
      return;
    }

    isLoadingOlder = true;

    try {
      // Use oldest message's sentAt as cursor
      const oldestMessage = messages[0];
      const timestamp = oldestMessage.sentAt;
      const conversationId = data.conversationId;

      const response = await fetch(
        `${API_URL}/api/messages?conversation_id=${conversationId}&timestamp=${timestamp}`,
        {
          credentials: 'include',
        },
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch older messages: ${response.status}`);
      }

      const olderMessages = await response.json();

      if (olderMessages.length === 0) {
        // No more older messages
        hasMoreOlder = false;
        isLoadingOlder = false;
      } else {
        // CRITICAL: Capture scrollHeight BEFORE assignment
        // This must happen synchronously, not in a reactive effect
        scrollHeightBeforeLoad = messagesArea.scrollHeight;

        // Prepend older messages (they're already in ascending order)
        // The $effect will restore scroll position after DOM updates
        messages = [...olderMessages, ...messages];

        // Keep isLoadingOlder true until $effect restores position
        // The $effect will set scrollHeightBeforeLoad = 0 and we can clear loading state
      }
    } catch (error) {
      console.error('Error loading older messages:', error);
      isLoadingOlder = false;
    }
  }

  async function handleKeyDown(event: KeyboardEvent) {
    // Send on Enter (but allow Shift+Enter for multiline)
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      await sendMessage();
    }
  }

  async function sendMessage() {
    const trimmedMessage = messageText.trim();
    if (!trimmedMessage || isSending) {
      return;
    }

    // Get conversationId from page data
    const conversationId = data.conversationId;

    // Clear previous error
    sendError = '';
    isSending = true;

    // Create optimistic message
    const optimisticMessage = {
      _id: `temp-${Date.now()}`,
      conversationId,
      sender: 'You', // Temporary sender name
      message: trimmedMessage,
      sentAt: new Date().toISOString(),
    };

    // Add optimistic message to UI immediately
    messages = [...messages, optimisticMessage];

    // Clear textarea
    const sentMessage = messageText;
    messageText = '';

    // Focus back
    setTimeout(() => {
      messageTextarea?.focus();
    }, 100);

    try {
      const response = await fetch(`${API_URL}/api/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          conversationId,
          message: trimmedMessage,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.status}`);
      }

      const savedMessage = await response.json();

      // Replace optimistic message with real one from server
      messages = messages.map((m) =>
        m._id === optimisticMessage._id ? savedMessage : m,
      );
    } catch (error) {
      // Remove optimistic message on error
      messages = messages.filter((m) => m._id !== optimisticMessage._id);

      // Restore message to textarea
      messageText = sentMessage;

      // Show error
      sendError =
        error instanceof Error ? error.message : 'Failed to send message';
    } finally {
      isSending = false;
    }
  }
</script>

<div class="conversation-container">
  <div class="messages-area" bind:this={messagesArea} onscroll={handleScroll}>
    {#if isLoadingOlder}
      <div class="loading-indicator">Loading older messages...</div>
    {/if}

    {#if data.error}
      <div class="error-message" role="alert">
        {data.error}
      </div>
    {:else if messages.length === 0}
      <p class="empty-state">There are no messages here yet.</p>
    {:else}
      <ul class="messages-list">
        {#each messages as message (message._id)}
          <li class="message-item">
            <div class="message-sender">{getSenderDisplay(message.sender)}</div>
            <div class="message-content">{message.message}</div>
            <div class="message-time">
              {new Date(message.sentAt).toLocaleString()}
            </div>
          </li>
        {/each}
      </ul>
    {/if}

    {#if sendError}
      <div class="error-message" role="alert">
        {sendError}
      </div>
    {/if}
  </div>

  <div class="message-input-container">
    <textarea
      bind:this={messageTextarea}
      bind:value={messageText}
      onkeydown={handleKeyDown}
      placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
      aria-label="Message input"
    ></textarea>
  </div>
</div>

<style lang="scss">
  @use '$lib/styles/variables' as *;

  .conversation-container {
    display: flex;
    flex-direction: column;
    height: 100vh;
    max-width: 800px;
    margin: 0 auto;
  }

  .messages-area {
    flex: 1;
    overflow-y: auto;
    padding: 2rem;
    padding-bottom: 1rem;
  }

  .loading-indicator {
    text-align: center;
    padding: 1rem;
    color: $color-text-muted;
    font-size: $font-size-small;
  }

  .error-message {
    padding: 1rem;
    border-radius: $border-radius;
    margin-bottom: 1rem;
    border: $border-width solid;
    background-color: $color-error-bg;
    color: $color-error-text;
    border-color: $color-error-border;
  }

  .empty-state {
    color: $color-text-muted;
    text-align: center;
    padding: 2rem;
    font-size: $font-size-base;
  }

  .messages-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .message-item {
    padding: 1rem;
    border: $border-width solid $color-border;
    border-radius: $border-radius;
    margin-bottom: 1rem;
    background-color: $color-white;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .message-sender {
    font-weight: $font-weight-medium;
    color: $color-primary;
    margin-bottom: 0.5rem;
    font-size: $font-size-base;
  }

  .message-content {
    color: $color-text-base;
    margin-bottom: 0.5rem;
    font-size: $font-size-base;
    word-wrap: break-word;
    white-space: pre-wrap;
  }

  .message-time {
    color: $color-text-muted;
    font-size: $font-size-small;
  }

  .message-input-container {
    padding: 1rem 2rem 2rem 2rem;
    border-top: $border-width solid $color-border;
    background-color: $color-white;

    textarea {
      width: 100%;
      height: 100px;
      padding: $spacing-input-padding;
      border: $border-width solid $color-border;
      border-radius: $border-radius;
      font-size: $font-size-base;
      font-family: inherit;
      color: $color-text-base;
      resize: vertical;
      box-sizing: border-box;

      &:focus {
        outline: none;
        border-color: $color-primary;
      }

      &:disabled {
        background-color: $color-disabled-bg;
        color: $color-disabled;
        cursor: not-allowed;
      }

      &::placeholder {
        color: $color-text-muted;
      }
    }
  }
</style>
