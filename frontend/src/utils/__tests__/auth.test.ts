import { describe, expect, it } from 'vitest';

import { buildValidationMessage, isValidEmail, type FormState } from '../auth';

describe('isValidEmail', () => {
  it('accepts a standard email', () => {
    expect(isValidEmail('jane@assetflow.com')).toBe(true);
  });

  it('rejects malformed input', () => {
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('no-at')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });
});

describe('buildValidationMessage', () => {
  const validBase: FormState = { name: 'Jane Doe', email: 'jane@x.com', password: 'secret1' };

  it('returns null for a valid login', () => {
    expect(buildValidationMessage('login', validBase)).toBeNull();
  });

  it('returns null for a valid signup', () => {
    expect(buildValidationMessage('signup', validBase)).toBeNull();
  });

  it('flags an invalid email', () => {
    const message = buildValidationMessage('login', { ...validBase, email: 'bad' });
    expect(message).toEqual({ type: 'error', text: 'Please enter a valid email address.' });
  });

  it('flags a too-short password', () => {
    const message = buildValidationMessage('login', { ...validBase, password: 'abc' });
    expect(message).toEqual({ type: 'error', text: 'Password must be at least 6 characters long.' });
  });

  it('flags a too-short name in signup mode only', () => {
    expect(buildValidationMessage('signup', { ...validBase, name: 'J' })).toEqual({
      type: 'error',
      text: 'Please enter your full name to create an account.',
    });
    expect(buildValidationMessage('login', { ...validBase, name: 'J' })).toBeNull();
  });

  it('prioritizes the email error over other errors', () => {
    const message = buildValidationMessage('signup', { name: 'J', email: 'bad', password: 'abc' });
    expect(message?.text).toBe('Please enter a valid email address.');
  });
});
