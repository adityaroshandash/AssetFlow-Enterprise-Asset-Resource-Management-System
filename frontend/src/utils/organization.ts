import { Status, UserRole, type Department, type Employee } from '../types/organization';

export function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isStatus(value: unknown): value is Status {
  return value === Status.Active || value === Status.Inactive;
}

export function isUserRole(value: unknown): value is UserRole {
  return (
    value === UserRole.Admin ||
    value === UserRole.AssetManager ||
    value === UserRole.DepartmentHead ||
    value === UserRole.Employee
  );
}

export function isEmployee(value: unknown): value is Employee {
  if (!isObjectRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    (typeof value.departmentId === 'string' || typeof value.departmentId === 'undefined') &&
    isUserRole(value.role) &&
    isStatus(value.status)
  );
}

export function createId(prefix: string): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function formatDepartmentName(departmentId: string | undefined, departments: Department[]): string {
  if (departmentId === undefined) {
    return 'Unassigned';
  }

  const department = departments.find((item) => item.id === departmentId);
  return department?.name ?? 'Unknown';
}
