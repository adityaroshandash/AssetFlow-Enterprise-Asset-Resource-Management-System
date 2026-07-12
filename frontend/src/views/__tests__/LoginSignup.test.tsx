import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import LoginSignup from '../LoginSignup';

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
  afterEach(() => cleanup());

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

  it('L7: valid signup shows success confirming the account and default role', async () => {
    render(<LoginSignup />);
    await user.click(screen.getByRole('button', { name: 'Signup' }));
    await fillAndSubmit({ name: 'Jane Doe', email: 'JANE@X.COM', password: 'secret1' });

    const success = screen.getByText(/account created for jane doe/i);
    expect(success).toBeInTheDocument();
    expect(success.textContent).toContain('Role defaults to Employee');
  });

  it('L8: valid login shows a welcome-back success with lowercased email', async () => {
    render(<LoginSignup />);
    await fillAndSubmit({ email: 'JANE@X.COM', password: 'secret1' });

    const success = screen.getByText(/welcome back\. login validated for jane@x\.com/i);
    expect(success).toBeInTheDocument();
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
