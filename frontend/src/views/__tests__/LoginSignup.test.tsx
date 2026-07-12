import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import LoginSignup from '../LoginSignup';
import { apiUrl } from '../../utils/auth';

const user = userEvent.setup();

async function fillAndSubmit(values: { name?: string; email?: string; password?: string }): Promise<void> {
  if (values.name !== undefined) {
    await user.type(screen.getByLabelText(/full name/i), values.name);
  }
  if (values.email !== undefined) {
    await user.type(screen.getByLabelText(/email address/i), values.email);
  }
  if (values.password !== undefined) {
    await user.type(screen.getByLabelText(/password/i), values.password);
  }
  await user.click(screen.getByRole('button', { name: /sign in|create employee account/i }));
}

describe('LoginSignup', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
    window.location.hash = '';
  });

  it('L1: renders the auth form with email, password and submit', () => {
    render(<LoginSignup />);
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('L2: invalid email shows an error and no success', async () => {
    render(<LoginSignup />);
    await fillAndSubmit({ email: 'not-an-email', password: 'secret1' });

    const error = screen.getByText(/please enter a valid email address/i);
    expect(error).toBeInTheDocument();
    expect(error.className).toContain('feedback--error');
    expect(screen.queryByText(/login validated for/i)).not.toBeInTheDocument();
  });

  it('L3: short password shows a password error', async () => {
    render(<LoginSignup />);
    await fillAndSubmit({ email: 'jane@x.com', password: 'abc' });

    expect(screen.getByText(/password must be at least 6 characters/i)).toBeInTheDocument();
  });

  it('L4: signup with short name shows a name error', async () => {
    render(<LoginSignup />);
    await user.click(screen.getByRole('button', { name: 'Signup' }));
    await fillAndSubmit({ name: 'J', email: 'jane@x.com', password: 'secret1' });

    expect(screen.getByText(/please enter your full name to create an account/i)).toBeInTheDocument();
  });

  it('L5: toggling to signup reveals the name field and "Create account" title', async () => {
    render(<LoginSignup />);
    await user.click(screen.getByRole('button', { name: 'Signup' }));

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Create account' })).toBeInTheDocument();
  });

  it('L6: toggling back to login removes the name field', async () => {
    render(<LoginSignup />);
    await user.click(screen.getByRole('button', { name: 'Signup' }));
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Login' }));
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
  });

  it('L7: valid signup calls the auth API, stores the token and navigates to bookings', async () => {
    window.location.hash = '';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'tok', user: { id: '1', email: 'jane@x.com', name: 'Jane Doe', role: 'Employee' } }),
    }));

    render(<LoginSignup />);
    await user.click(screen.getByRole('button', { name: 'Signup' }));
    await fillAndSubmit({ name: 'Jane Doe', email: 'JANE@X.COM', password: 'secret1' });

    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith(
        apiUrl('/api/auth/signup'),
        expect.objectContaining({ method: 'POST' })
      )
    );
    expect(localStorage.getItem('assetflow_token')).toBe('tok');
    expect(window.location.hash).toBe('#bookings');
  });

  it('L8: valid login calls the auth API, stores the token and navigates to bookings', async () => {
    window.location.hash = '';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'tok2', user: { id: '1', email: 'jane@x.com', name: 'Jane Doe', role: 'Employee' } }),
    }));

    render(<LoginSignup />);
    await fillAndSubmit({ email: 'JANE@X.COM', password: 'secret1' });

    await waitFor(() =>
      expect(globalThis.fetch).toHaveBeenCalledWith(
        apiUrl('/api/auth/login'),
        expect.objectContaining({ method: 'POST' })
      )
    );
    expect(localStorage.getItem('assetflow_token')).toBe('tok2');
    expect(window.location.hash).toBe('#bookings');
  });

  it('L9: typing after an error clears the message', async () => {
    render(<LoginSignup />);
    await fillAndSubmit({ email: 'bad', password: 'secret1' });
    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'x');
    expect(screen.queryByText(/please enter a valid email address/i)).not.toBeInTheDocument();
  });

  it('L10: the segmented control reflects the active mode via aria-pressed', async () => {
    render(<LoginSignup />);
    const loginButton = screen.getByRole('button', { name: 'Login' });
    const signupButton = screen.getByRole('button', { name: 'Signup' });

    expect(loginButton.getAttribute('aria-pressed')).toBe('true');
    expect(signupButton.getAttribute('aria-pressed')).toBe('false');

    await user.click(signupButton);
    expect(loginButton.getAttribute('aria-pressed')).toBe('false');
    expect(signupButton.getAttribute('aria-pressed')).toBe('true');
  });
});
