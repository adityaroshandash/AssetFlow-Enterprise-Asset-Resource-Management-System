import React, { useState } from 'react';

import { UserRole } from '../types/organization';
import { type AuthMessage, type AuthMode, type LoginCredentials, type SignupCredentials } from '../types/auth';
import { buildValidationMessage, type FormState } from '../utils/auth';

export default function LoginSignup(): JSX.Element {
  const [mode, setMode] = useState<AuthMode>('login');
  const [form, setForm] = useState<FormState>({ name: '', email: '', password: '' });
  const [message, setMessage] = useState<AuthMessage | null>(null);

  function handleFieldChange(field: keyof FormState, value: string): void {
    setForm((current) => ({ ...current, [field]: value }));
    if (message?.type === 'error') {
      setMessage(null);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const validationMessage = buildValidationMessage(mode, form);
    if (validationMessage !== null) {
      setMessage(validationMessage);
      return;
    }

    if (mode === 'signup') {
      const signupPayload: SignupCredentials = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: UserRole.Employee,
      };

      setMessage({
        type: 'success',
        text: `Account created for ${signupPayload.name}. Role defaults to Employee.`,
      });
      return;
    }

    const loginPayload: LoginCredentials = {
      email: form.email.trim().toLowerCase(),
      password: form.password,
    };

    setMessage({
      type: 'success',
      text: `Welcome back. Login validated for ${loginPayload.email}.`,
    });
    window.location.hash = '#assets';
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

            <button type="submit" className="primary-button">
              {isSignup ? 'Create employee account' : 'Sign in'}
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
