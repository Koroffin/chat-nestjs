import { redirect } from '@sveltejs/kit';
import type { PageLoad } from './$types';

interface User {
  _id: string;
  username: string;
  email: string;
}

interface UsersResponse {
  users: User[];
  total: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3445';

export const load: PageLoad = async ({ fetch, url }) => {
  const page = parseInt(url.searchParams.get('page') || '1');
  const search = url.searchParams.get('search');

  const apiUrl = search
    ? `${API_URL}/api/users?page=${page}&search=${encodeURIComponent(search)}`
    : `${API_URL}/api/users?page=${page}`;

  try {
    const response = await fetch(apiUrl, {
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 401) {
        redirect(307, '/login');
      }
      throw new Error(`Failed to fetch users: ${response.status}`);
    }

    const data: UsersResponse = await response.json();
    return {
      users: data.users,
      total: data.total,
      error: '',
    };
  } catch (err) {
    return {
      users: [],
      total: 0,
      error: err instanceof Error ? err.message : 'Failed to fetch users',
    };
  }
};
