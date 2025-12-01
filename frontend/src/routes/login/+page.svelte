<script lang="ts">
  let username = $state('');
  let password = $state('');

  let errors = $state<Record<string, string>>({});
  let serverError = $state('');
  let isLoading = $state(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3445';

  function validateForm(): boolean {
    const newErrors: Record<string, string> = {};

    if (!username) {
      newErrors.username = 'Username is required';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    }

    errors = newErrors;
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();

    // Clear previous error
    serverError = '';

    // Validate form
    if (!validateForm()) {
      return;
    }

    isLoading = true;

    try {
      const response = await fetch(`${API_URL}/api/users/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important: include cookies
        body: JSON.stringify({
          username,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          serverError = data.message || 'Login and/or password does not match';
        } else if (response.status === 400) {
          // Handle validation errors from backend
          if (data.message && Array.isArray(data.message)) {
            serverError = data.message.join(', ');
          } else {
            serverError = data.message || 'Validation error';
          }
        } else {
          serverError = 'An error occurred. Please try again.';
        }
        return;
      }

      // Success - redirect to home or dashboard
      window.location.href = '/';
    } catch (error) {
      serverError =
        'Network error. Please check your connection and try again.';
    } finally {
      isLoading = false;
    }
  }
</script>

<div class="form-container">
  <h1>Login</h1>

  {#if serverError}
    <div class="error-message" role="alert">
      {serverError}
    </div>
  {/if}

  <form onsubmit={handleSubmit}>
    <div class="form-group">
      <label for="username">Username</label>
      <input
        id="username"
        class="form-input"
        type="text"
        bind:value={username}
        disabled={isLoading}
        aria-invalid={!!errors.username}
        aria-describedby={errors.username ? 'username-error' : undefined}
      />
      {#if errors.username}
        <span id="username-error" class="error" role="alert"
          >{errors.username}</span
        >
      {/if}
    </div>

    <div class="form-group">
      <label for="password">Password</label>
      <input
        id="password"
        class="form-input"
        type="password"
        bind:value={password}
        disabled={isLoading}
        aria-invalid={!!errors.password}
        aria-describedby={errors.password ? 'password-error' : undefined}
      />
      {#if errors.password}
        <span id="password-error" class="error" role="alert"
          >{errors.password}</span
        >
      {/if}
    </div>

    <button class="form-button" type="submit" disabled={isLoading}>
      {isLoading ? 'Logging in...' : 'Login'}
    </button>
  </form>

  <p class="nav-link">
    Don't have an account? <a href="/signup">Sign up</a>
  </p>
</div>
