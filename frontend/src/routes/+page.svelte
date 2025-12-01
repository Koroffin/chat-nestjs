<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { onMount } from 'svelte';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3445';

  let searchInput = $state($page.url.searchParams.get('search') || '');
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let conversations = $state<any[]>([]);
  let conversationsLoading = $state(true);
  let conversationsError = $state<string | null>(null);
  let currentUserId = $state<string | null>(null);

  $effect(() => {
    searchInput = $page.url.searchParams.get('search') || '';
  });

  function buildUrl(page: number, search: string | null): string {
    if (search) {
      return `/?page=${page}&search=${encodeURIComponent(search)}`;
    }
    return `/?page=${page}`;
  }

  function changePage(newPage: number) {
    goto(buildUrl(newPage, $page.url.searchParams.get('search')));
  }

  function handleSearch(value: string) {
    searchInput = value;

    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    debounceTimer = setTimeout(() => {
      const trimmed = value.trim();
      goto(buildUrl(1, trimmed || null), { keepFocus: true, replaceState: true });
    }, 300);
  }

  async function handleUserClick(userId: string) {
    try {
      const response = await fetch(`${API_URL}/api/conversations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ userId }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          goto('/login');
          return;
        }
        throw new Error(`Failed to create conversation: ${response.status}`);
      }

      const conversation = await response.json();
      goto(`/conversations/${conversation._id}`);
    } catch (err) {
      console.error('Error creating conversation:', err);
      alert('Failed to open conversation. Please try again.');
    }
  }

  async function fetchConversations() {
    try {
      conversationsLoading = true;
      conversationsError = null;

      const response = await fetch(`${API_URL}/api/conversations`, {
        method: 'GET',
        credentials: 'include',
      });

      if (!response.ok) {
        if (response.status === 401) {
          goto('/login');
          return;
        }
        throw new Error(`Failed to fetch conversations: ${response.status}`);
      }

      const data = await response.json();
      conversations = data.conversations || [];
      currentUserId = data.currentUserId || null;
    } catch (err) {
      console.error('Error fetching conversations:', err);
      conversationsError = 'Failed to load conversations';
    } finally {
      conversationsLoading = false;
    }
  }

  onMount(() => {
    fetchConversations();
  });

  const currentPage = $derived(
    parseInt($page.url.searchParams.get('page') || '1'),
  );
  const totalPages = $derived(Math.ceil(data.total / 100));
</script>

<div class="home-container">
  <div class="main-content">
    <h1>Conversations</h1>
    {#if conversationsLoading}
      <p class="loading">Loading conversations...</p>
    {:else if conversationsError}
      <p class="error-text">{conversationsError}</p>
    {:else if conversations.length === 0}
      <p class="empty-state">No conversations yet. Click a user to start chatting!</p>
    {:else}
      <ul class="conversations-list">
        {#each conversations as conversation (conversation._id)}
          {@const otherUser = conversation.users.find((u: any) => u._id !== currentUserId)}
          <li onclick={() => goto(`/conversations/${conversation._id}`)}>
            {otherUser?.username || 'Unknown User'}
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <aside class="users-panel">
    <h2>Users</h2>

    <input
      type="text"
      class="search-input"
      placeholder="Search users..."
      value={searchInput}
      oninput={(e) => handleSearch(e.currentTarget.value)}
    />

    {#if data.error}
      <p class="error-text">{data.error}</p>
    {:else}
      <ul class="users-list">
        {#each data.users as user (user._id)}
          <li onclick={() => handleUserClick(user._id)}>{user.username}</li>
        {/each}
      </ul>

      {#if totalPages > 1}
        <div class="pagination">
          {#each Array(totalPages) as _, i}
            <button
              class:active={i + 1 === currentPage}
              onclick={() => changePage(i + 1)}
            >
              {i + 1}
            </button>
          {/each}
        </div>
      {/if}
    {/if}
  </aside>
</div>

<style lang="scss">
  @use '$lib/styles/variables' as *;

  .home-container {
    display: flex;
    gap: 2rem;
    padding: 2rem;
    max-width: 1200px;
    margin: 0 auto;
  }

  .main-content {
    flex: 1;

    h1 {
      margin: 0 0 1.5rem 0;
      font-size: 1.75rem;
      color: $color-text-base;
    }
  }

  .empty-state {
    color: $color-text-muted;
    font-size: $font-size-base;
  }

  .conversations-list {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
      padding: 1rem;
      border: $border-width solid $color-border;
      border-radius: $border-radius;
      margin-bottom: 0.5rem;
      font-size: $font-size-base;
      cursor: pointer;
      transition: all $transition-speed;

      &:hover {
        background-color: $color-disabled-bg;
        border-color: $color-primary;
      }
    }
  }

  .users-panel {
    width: 250px;
    flex-shrink: 0;
    border: $border-width solid $color-border;
    border-radius: $border-radius;
    padding: 1rem;

    h2 {
      margin: 0 0 1rem 0;
      font-size: 1.25rem;
      color: $color-text-base;
    }
  }

  .search-input {
    width: 100%;
    padding: 0.5rem;
    margin-bottom: 1rem;
    border: $border-width solid $color-border;
    border-radius: $border-radius;
    font-size: $font-size-base;
    color: $color-text-base;
    background-color: $color-white;
    transition: border-color $transition-speed;

    &:focus {
      outline: none;
      border-color: $color-primary;
    }

    &::placeholder {
      color: $color-text-muted;
    }
  }

  .loading,
  .error-text {
    color: $color-text-muted;
    font-size: $font-size-small;
    margin: 0;
  }

  .error-text {
    color: $color-error;
  }

  .users-list {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem 0;

    li {
      padding: 0.5rem;
      border-bottom: $border-width solid $color-border;
      font-size: $font-size-base;
      cursor: pointer;
      transition: background-color $transition-speed;

      &:hover {
        background-color: $color-disabled-bg;
      }

      &:last-child {
        border-bottom: none;
      }
    }
  }

  .pagination {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-top: 1rem;

    button {
      padding: 0.25rem 0.5rem;
      border: $border-width solid $color-border;
      border-radius: $border-radius;
      background-color: $color-white;
      color: $color-text-base;
      cursor: pointer;
      font-size: $font-size-small;
      transition: all $transition-speed;

      &:hover:not(:disabled):not(.active) {
        background-color: $color-disabled-bg;
      }

      &.active {
        background-color: $color-primary;
        color: $color-white;
        border-color: $color-primary;
      }

      &:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
    }
  }
</style>
