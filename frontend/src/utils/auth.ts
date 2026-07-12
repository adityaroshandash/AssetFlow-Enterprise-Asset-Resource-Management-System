import { type AuthMode, type AuthMessage } from '../types/auth';
import { UserRole } from '../types/organization';

export interface FormState {
  name: string;
  email: string;
  password: string;
}

const TOKEN_KEY = 'assetflow_token';

const DEFAULT_API_BASE = 'http://localhost:5000';

export function getApiBase(): string {
  const configuredBase = import.meta.env.VITE_API_BASE_URL;
  return typeof configuredBase === 'string' && configuredBase.trim().length > 0
    ? configuredBase.trim().replace(/\/$/, '')
    : DEFAULT_API_BASE;
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBase()}${normalizedPath}`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function getUserRole(): UserRole | null {
  const token = getToken();
  if (!token) {
    return null;
  }
  try {
    const payload = decodeJwt(token);
    return (payload.role as UserRole) ?? null;
  } catch {
    return null;
  }
}

interface JwtPayload {
  role?: string;
}

function decodeJwt(token: string): JwtPayload {
  const parts = token.split('.');
  if (parts.length < 2) {
    throw new Error('Malformed token.');
  }
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = atob(base64);
  return JSON.parse(json) as JwtPayload;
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
