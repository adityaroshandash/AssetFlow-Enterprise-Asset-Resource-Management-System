import React, { useState } from 'react';

import { type AuthMessage, type AuthMode, type AuthResponse } from '../types/auth';
import { apiUrl, buildValidationMessage, setToken, type FormState } from '../utils/auth';

export default function LoginSignup(): JSX.Element {
  const [mode, setMode] = useState<AuthMode>('login');
  const [form, setForm] = useState<FormState>({ name: '', email: '', password: '' });
  const [message, setMessage] = useState<AuthMessage | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  function handleFieldChange(field: keyof FormState, value: string): void {
    setForm((current) => ({ ...current, [field]: value }));
    if (message?.type === 'error' || message?.type === 'info') {
      setMessage(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const validationMessage = buildValidationMessage(mode, form);
    if (validationMessage !== null) {
      setMessage(validationMessage);
      return;
    }

    setSubmitting(true);
    setMessage({ type: 'info', text: mode === 'signup' ? 'Creating your account…' : 'Signing you in…' });

    const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
    const body = mode === 'signup'
      ? { name: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password }
      : { email: form.email.trim().toLowerCase(), password: form.password };

    try {
      const response = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = (await response.json().catch(() => ({}))) as Partial<AuthResponse> & { error?: string };
      if (!response.ok) {
        setMessage({ type: 'error', text: data.error || 'Authentication failed. Please try again.' });
        return;
      }

      if (data.token) {
        setToken(data.token);
      }
      window.location.hash = '#bookings';
    } catch {
      setMessage({ type: 'error', text: 'Unable to reach the authentication service.' });
    } finally {
      setSubmitting(false);
    }
  }

  const isSignup = mode === 'signup';

  return (
    <main className="auth-page">
      <div className="auth-layout" style={{ gridTemplateColumns: '1.1fr 0.9fr' }}>
        <section className="auth-hero">
          <div>
            <p className="eyebrow">AssetFlow Identity</p>
            <h1 className="hero-title">Simple access for employees, strict control for admins.</h1>
            <p className="hero-copy">
              Sign in when you already have access, or create a new employee account with a clean signup flow that keeps role assignment off the form.
            </p>
          </div>

          <div>
            <div className="hero-badges">
              <article className="hero-badge">
                <strong>Employee-first signup</strong>
              </article>
              <article className="hero-badge">
                <strong>Fast validation feedback</strong>
              </article>
              <article className="hero-badge">
                <strong>Ready for enterprise review</strong>
              </article>
            </div>
          </div>
        </section>

        <section className="auth-card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{isSignup ? 'Create account' : 'Welcome back'}</h2>
              <p className="card-subtitle">
                {isSignup ? 'New accounts default to Employee.' : 'Use your work email to continue.'}
              </p>
            </div>

            <div className="segmented-control" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                aria-pressed={mode === 'login'}
                onClick={(): void => setMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                aria-pressed={mode === 'signup'}
                onClick={(): void => setMode('signup')}
              >
                Signup
              </button>
            </div>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isSignup ? (
              <label className="field">
                <span className="field-label">Full name</span>
                <input
                  type="text"
                  value={form.name}
                  onChange={(event): void => handleFieldChange('name', event.target.value)}
                  className="field-input"
                  placeholder="Jane Doe"
                  autoComplete="name"
                />
              </label>
            ) : null}

            <label className="field">
              <span className="field-label">Email address</span>
              <input
                type="email"
                value={form.email}
                onChange={(event): void => handleFieldChange('email', event.target.value)}
                className="field-input"
                placeholder="jane@assetflow.com"
                autoComplete="email"
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <input
                type="password"
                value={form.password}
                onChange={(event): void => handleFieldChange('password', event.target.value)}
                className="field-input"
                placeholder="At least 6 characters"
                autoComplete={isSignup ? 'new-password' : 'current-password'}
              />
            </label>

            {isSignup ? (
              <div className="auth-toggle-note">
                <div>
                  <strong>Account type is fixed</strong>
                  <span>New users are created as Employee without any role dropdown.</span>
                </div>
              </div>
            ) : null}

            <div aria-live="polite">
              {message !== null ? (
                <p className={`feedback ${message.type === 'error' ? 'feedback--error' : 'feedback--success'}`}>
                  {message.text}
                </p>
              ) : null}
            </div>

            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting ? 'Please wait…' : isSignup ? 'Create employee account' : 'Sign in'}
            </button>

            <p className="supporting-text">
              {isSignup
                ? 'We keep the form short so employees can get started quickly.'
                : 'Use a valid work email and a secure password to continue.'}
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
