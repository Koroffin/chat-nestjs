<script lang="ts">
  let email = $state('');
  let username = $state('');
  let password = $state('');
  let passwordConfirmation = $state('');

  let errors = $state<Record<string, string>>({});
  let serverError = $state('');
  let isLoading = $state(false);
  let successMessage = $state('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3445';

  function validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  function validateForm(): boolean {
    const newErrors: Record<string, string> = {};

    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      newErrors.email = 'Invalid email format';
    }

    if (!username) {
      newErrors.username = 'Username is required';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long';
    }

    if (!passwordConfirmation) {
      newErrors.passwordConfirmation = 'Password confirmation is required';
    } else if (password !== passwordConfirmation) {
      newErrors.passwordConfirmation = 'Passwords do not match';
    }

    errors = newErrors;
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault();

    // Clear previous messages
    serverError = '';
    successMessage = '';

    // Validate form
    if (!validateForm()) {
      return;
    }

    isLoading = true;

    try {
      const response = await fetch(`${API_URL}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important: include cookies
        body: JSON.stringify({
          email,
          username,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 409) {
          serverError = data.message || 'Email or username already exists';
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

      // Success
      successMessage = 'Account created successfully!';
      // Clear form
      email = '';
      username = '';
      password = '';
      passwordConfirmation = '';
      errors = {};
    } catch (error) {
      serverError =
        'Network error. Please check your connection and try again.';
    } finally {
      isLoading = false;
    }
  }
</script>

<div class="form-container">
  <h1>Create Account</h1>

  {#if successMessage}
    <div class="success-message" role="alert">
      {successMessage}
    </div>
  {/if}

  {#if serverError}
    <div class="error-message" role="alert">
      {serverError}
    </div>
  {/if}

  <form onsubmit={handleSubmit}>
    <div class="form-group">
      <label for="email">Email</label>
      <input
        id="email"
        class="form-input"
        type="email"
        bind:value={email}
        disabled={isLoading}
        aria-invalid={!!errors.email}
        aria-describedby={errors.email ? 'email-error' : undefined}
      />
      {#if errors.email}
        <span id="email-error" class="error" role="alert">{errors.email}</span>
      {/if}
    </div>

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

    <div class="form-group">
      <label for="passwordConfirmation">Confirm Password</label>
      <input
        id="passwordConfirmation"
        class="form-input"
        type="password"
        bind:value={passwordConfirmation}
        disabled={isLoading}
        aria-invalid={!!errors.passwordConfirmation}
        aria-describedby={errors.passwordConfirmation
          ? 'passwordConfirmation-error'
          : undefined}
      />
      {#if errors.passwordConfirmation}
        <span id="passwordConfirmation-error" class="error" role="alert"
          >{errors.passwordConfirmation}</span
        >
      {/if}
    </div>

    <button class="form-button" type="submit" disabled={isLoading}>
      {isLoading ? 'Creating Account...' : 'Sign Up'}
    </button>
  </form>

  <p class="nav-link">
    Already have an account? <a href="/login">Login</a>
  </p>
</div>
