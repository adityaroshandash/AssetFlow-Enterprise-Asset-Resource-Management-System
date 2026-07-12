import { UserRole } from './organization';

export type AuthMode = 'login' | 'signup';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupCredentials {
  name: string;
  email: string;
  password: string;
  role: UserRole.Employee;
}

export interface AuthMessage {
  type: 'success' | 'error' | 'info';
  text: string;
}
