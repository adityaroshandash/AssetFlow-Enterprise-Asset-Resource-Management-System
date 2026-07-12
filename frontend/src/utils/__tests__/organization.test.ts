import { describe, expect, it } from 'vitest';

import { Status, UserRole, type Department, type Employee } from '../../types/organization';
import { createId, formatDepartmentName, isEmployee, isStatus, isUserRole } from '../organization';

describe('isStatus', () => {
  it('accepts enum values and rejects junk', () => {
    expect(isStatus(Status.Active)).toBe(true);
    expect(isStatus(Status.Inactive)).toBe(true);
    expect(isStatus('Active')).toBe(true);
    expect(isStatus('Pending')).toBe(false);
    expect(isStatus(undefined)).toBe(false);
  });
});

describe('isUserRole', () => {
  it('accepts every role and rejects junk', () => {
    expect(isUserRole(UserRole.Admin)).toBe(true);
    expect(isUserRole(UserRole.AssetManager)).toBe(true);
    expect(isUserRole(UserRole.DepartmentHead)).toBe(true);
    expect(isUserRole(UserRole.Employee)).toBe(true);
    expect(isUserRole('Guest')).toBe(false);
    expect(isUserRole(42)).toBe(false);
  });
});

describe('isEmployee', () => {
  const validEmployee: Employee = {
    id: 'emp-1',
    name: 'Ava Patel',
    email: 'ava@x.com',
    departmentId: 'dept-it',
    role: UserRole.AssetManager,
    status: Status.Active,
  };

  it('accepts a well-formed employee', () => {
    expect(isEmployee(validEmployee)).toBe(true);
  });

  it('accepts an employee with no departmentId', () => {
    expect(isEmployee({ ...validEmployee, departmentId: undefined })).toBe(true);
  });

  it('rejects non-objects and partial records', () => {
    expect(isEmployee(null)).toBe(false);
    expect(isEmployee('emp')).toBe(false);
    expect(isEmployee({ id: 'x' })).toBe(false);
    expect(isEmployee({ ...validEmployee, role: 'Guest' })).toBe(false);
    expect(isEmployee({ ...validEmployee, status: 'Pending' })).toBe(false);
  });
});

describe('createId', () => {
  it('prefixes the generated id', () => {
    expect(createId('dept')).toMatch(/^dept-/);
    expect(createId('cat')).toMatch(/^cat-/);
  });
});

describe('formatDepartmentName', () => {
  const departments: Department[] = [
    { id: 'dept-it', name: 'IT Operations', status: Status.Active },
  ];

  it('returns the department name for a known id', () => {
    expect(formatDepartmentName('dept-it', departments)).toBe('IT Operations');
  });

  it('returns "Unassigned" when the id is undefined', () => {
    expect(formatDepartmentName(undefined, departments)).toBe('Unassigned');
  });

  it('returns "Unknown" when the id has no matching department', () => {
    expect(formatDepartmentName('dept-missing', departments)).toBe('Unknown');
  });
});
