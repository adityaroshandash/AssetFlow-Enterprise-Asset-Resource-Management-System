import { type AuthMode, type AuthMessage } from '../types/auth';

export interface FormState {
  name: string;
  email: string;
  password: string;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function buildValidationMessage(mode: AuthMode, form: FormState): AuthMessage | null {
  if (!isValidEmail(form.email)) {
    return { type: 'error', text: 'Please enter a valid email address.' };
  }

  if (form.password.trim().length < 6) {
    return { type: 'error', text: 'Password must be at least 6 characters long.' };
  }

  if (mode === 'signup' && form.name.trim().length < 2) {
    return { type: 'error', text: 'Please enter your full name to create an account.' };
  }

  return null;
}
