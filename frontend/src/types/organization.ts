export enum UserRole {
  Admin = 'Admin',
  AssetManager = 'Asset Manager',
  DepartmentHead = 'Department Head',
  Employee = 'Employee',
}

export enum Status {
  Active = 'Active',
  Inactive = 'Inactive',
}

export interface Department {
  id: string;
  name: string;
  headId?: string;
  parentId?: string;
  status: Status;
}

export interface AssetCategory {
  id: string;
  name: string;
  warrantyPeriodMonths?: number;
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  departmentId?: string;
  role: UserRole;
  status: Status;
}
