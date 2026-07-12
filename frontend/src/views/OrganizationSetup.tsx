import React, { useEffect, useState } from 'react';

import { TabContainer } from '../components/TabContainer';
import { Status, UserRole, type AssetCategory, type Department, type Employee } from '../types/organization';
import {
  authHeaders,
  apiUrl,
  getUserRole,
} from '../utils/auth';
import {
  createId,
  formatDepartmentName,
  isEmployee,
} from '../utils/organization';

type TabId = 'departments' | 'categories' | 'employees';

const seededDepartments: Department[] = [
  { id: 'dept-finance', name: 'Finance', status: Status.Active },
  { id: 'dept-it', name: 'IT Operations', status: Status.Active },
  { id: 'dept-hr', name: 'Human Resources', status: Status.Active },
];

const seededCategories: AssetCategory[] = [
  { id: 'cat-laptop', name: 'Laptops', warrantyPeriodMonths: 24 },
  { id: 'cat-monitor', name: 'Monitors', warrantyPeriodMonths: 36 },
];

const seededEmployees: Employee[] = [
  {
    id: 'emp-001',
    name: 'Ava Patel',
    email: 'ava.patel@assetflow.com',
    departmentId: 'dept-it',
    role: UserRole.AssetManager,
    status: Status.Active,
  },
  {
    id: 'emp-002',
    name: 'Noah Kim',
    email: 'noah.kim@assetflow.com',
    departmentId: 'dept-finance',
    role: UserRole.Employee,
    status: Status.Active,
  },
  {
    id: 'emp-003',
    name: 'Mia Gomez',
    email: 'mia.gomez@assetflow.com',
    departmentId: 'dept-hr',
    role: UserRole.DepartmentHead,
    status: Status.Inactive,
  },
];

interface DepartmentFormState {
  name: string;
  headId: string;
  parentId: string;
}

interface CategoryFormState {
  name: string;
  warrantyPeriodMonths: string;
}

export default function OrganizationSetup(): JSX.Element {
  const [currentUserRole, setCurrentUserRole] = useState<UserRole>(getUserRole() ?? UserRole.Admin);
  const canManageOrganization = currentUserRole === UserRole.Admin;

  const [activeTabId, setActiveTabId] = useState<TabId>('departments');
  const [departments, setDepartments] = useState<Department[]>(seededDepartments);
  const [categories, setCategories] = useState<AssetCategory[]>(seededCategories);
  const [employees, setEmployees] = useState<Employee[]>(seededEmployees);
  const [departmentModalOpen, setDepartmentModalOpen] = useState<boolean>(false);
  const [departmentForm, setDepartmentForm] = useState<DepartmentFormState>({ name: '', headId: '', parentId: '' });
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>({ name: '', warrantyPeriodMonths: '' });
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    async function loadOrganizationOverview(): Promise<void> {
      try {
        setIsLoading(true);
        const response = await fetch(apiUrl('/api/organization/overview'), {
          headers: authHeaders(),
        });

        if (!response.ok) {
          throw new Error('Unable to load organization overview.');
        }

        const payload = (await response.json()) as {
          currentUser?: { role?: UserRole };
          departments?: Array<Partial<Department> & { status?: string }>;
          categories?: AssetCategory[];
          employees?: Array<Partial<Employee> & { role?: UserRole; status?: string }>;
        };

        if (!isMounted) {
          return;
        }

        setCurrentUserRole((payload.currentUser?.role as UserRole | undefined) ?? getUserRole() ?? UserRole.Admin);
        setDepartments(
          (payload.departments ?? []).map((department) => ({
            id: department.id ?? createId('dept'),
            name: department.name ?? 'Unnamed department',
            headId: department.headId,
            parentId: department.parentId,
            status: (department.status as Status | undefined) ?? Status.Active,
          })),
        );
        setCategories((payload.categories ?? []).map((category) => ({
          id: category.id ?? createId('cat'),
          name: category.name ?? 'Unnamed category',
          warrantyPeriodMonths: category.warrantyPeriodMonths,
        })));
        setEmployees(
          (payload.employees ?? []).filter(isEmployee).map((employee) => ({
            id: employee.id ?? createId('emp'),
            name: employee.name ?? 'Unnamed employee',
            email: employee.email ?? '',
            departmentId: employee.departmentId,
            role: (employee.role as UserRole | undefined) ?? UserRole.Employee,
            status: (employee.status as Status | undefined) ?? Status.Active,
          })),
        );
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setStatusMessage(error instanceof Error ? error.message : 'Unable to load organization overview.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadOrganizationOverview();

    return () => {
      isMounted = false;
    };
  }, []);

  const activeEmployees = employees.filter((employee) => employee.status === Status.Active);

  function openDepartmentModal(): void {
    setDepartmentModalOpen(true);
  }

  function closeDepartmentModal(): void {
    setDepartmentModalOpen(false);
    setDepartmentForm({ name: '', headId: '', parentId: '' });
  }

  function submitDepartment(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (!canManageOrganization) {
      setStatusMessage('Department management is restricted to Admin users.');
      return;
    }

    if (departmentForm.name.trim().length < 2) {
      setStatusMessage('Department name must contain at least 2 characters.');
      return;
    }

    const newDepartment: Department = {
      id: createId('dept'),
      name: departmentForm.name.trim(),
      headId: departmentForm.headId === '' ? undefined : departmentForm.headId,
      parentId: departmentForm.parentId === '' ? undefined : departmentForm.parentId,
      status: Status.Active,
    };

    setDepartments((current) => [...current, newDepartment]);
    setStatusMessage(`Created department ${newDepartment.name}.`);
    closeDepartmentModal();
  }

  function submitCategory(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (!canManageOrganization) {
      setStatusMessage('Asset categories are restricted to Admin users.');
      return;
    }

    const warrantyPeriodMonths = Number(categoryForm.warrantyPeriodMonths);
    if (categoryForm.name.trim().length < 2) {
      setStatusMessage('Category name must contain at least 2 characters.');
      return;
    }

    const newCategory: AssetCategory = {
      id: createId('cat'),
      name: categoryForm.name.trim(),
      warrantyPeriodMonths: Number.isNaN(warrantyPeriodMonths) ? undefined : warrantyPeriodMonths,
    };

    setCategories((current) => [...current, newCategory]);
    setCategoryForm({ name: '', warrantyPeriodMonths: '' });
    setStatusMessage(`Created category ${newCategory.name}.`);
  }

  function promoteEmployee(employeeId: string, nextRole: UserRole.DepartmentHead | UserRole.AssetManager): void {
    if (!canManageOrganization) {
      setStatusMessage('Role updates are restricted to Admin users.');
      return;
    }

    setEmployees((current) =>
      current.map((employee) =>
        employee.id === employeeId
          ? {
              ...employee,
              role: nextRole,
            }
          : employee,
      ),
    );
    setStatusMessage(`Updated role for employee ${employeeId}.`);
  }

  const tabs: readonly { id: TabId; label: string }[] = [
    { id: 'departments', label: 'Departments' },
    { id: 'categories', label: 'Categories' },
    { id: 'employees', label: 'Employee Directory' },
  ];

  const departmentCount = departments.length;
  const activeDepartmentCount = departments.filter((department) => department.status === Status.Active).length;
  const activeEmployeeCount = employees.filter((employee) => employee.status === Status.Active).length;

  return (
    <main className="admin-page">
      <div className="admin-panel">
        <header className="admin-hero">
          <div className="admin-hero-row">
            <div>
              <p className="eyebrow">Admin workspace</p>
              <h1>Organization Setup</h1>
              <p>
                Manage departments, asset categories, and employee permissions from one clean admin surface.
              </p>
            </div>
            <div className="pill">
              <span>Current role</span>
              <strong>{currentUserRole}</strong>
            </div>
          </div>
        </header>

        {statusMessage !== '' ? <div className="status-banner">{statusMessage}</div> : null}
        {isLoading ? <div className="status-banner">Loading organization data…</div> : null}

        <div className="metrics-grid">
          <article className="metric-card">
            <span className="metric-label">Departments</span>
            <span className="metric-value">{departmentCount}</span>
            <span className="metric-hint">{activeDepartmentCount} active and visible in the organization tree.</span>
          </article>
          <article className="metric-card">
            <span className="metric-label">Employees</span>
            <span className="metric-value">{employees.length}</span>
            <span className="metric-hint">{activeEmployeeCount} active employees available for assignments.</span>
          </article>
          <article className="metric-card">
            <span className="metric-label">Categories</span>
            <span className="metric-value">{categories.length}</span>
            <span className="metric-hint">Keep asset groups simple so admins can scan them quickly.</span>
          </article>
        </div>

        <div style={{ height: 18 }} />

        <TabContainer tabs={tabs} activeTabId={activeTabId} onTabChange={(tabId): void => setActiveTabId(tabId as TabId)}>
          {activeTabId === 'departments' ? (
            <div className="section-stack">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Department Management</h2>
                  <p className="section-copy">Keep the hierarchy tidy and let admins assign heads with one clear form.</p>
                </div>
                <div className="actions-row">
                  <button type="button" onClick={openDepartmentModal} disabled={!canManageOrganization} className="primary-button">
                    New department
                  </button>
                </div>
              </div>

              <section className="table-card">
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Head</th>
                        <th>Parent</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departments.map((department) => (
                        <tr key={department.id}>
                          <td className="cell-strong">{department.name}</td>
                          <td>{employees.find((employee) => employee.id === department.headId)?.name ?? 'Unassigned'}</td>
                          <td>{departments.find((item) => item.id === department.parentId)?.name ?? 'None'}</td>
                          <td>
                            <span className={`pill ${department.status === Status.Active ? '' : 'pill--neutral'}`}>
                              {department.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {departmentModalOpen ? (
                <section className="form-card">
                  <div className="section-header">
                    <div>
                      <h3 className="section-title" style={{ fontSize: '1.25rem' }}>
                        Create department
                      </h3>
                      <p className="section-copy">Pick an existing employee for the head role and optionally place it in a parent department.</p>
                    </div>
                    <button type="button" onClick={closeDepartmentModal} className="table-action">
                      Close
                    </button>
                  </div>

                  <form className="form-grid" onSubmit={submitDepartment}>
                    <label className="field">
                      <span className="field-label">Department name</span>
                      <input
                        type="text"
                        value={departmentForm.name}
                        onChange={(event): void =>
                          setDepartmentForm((current) => ({ ...current, name: event.target.value }))
                        }
                        className="field-input"
                        placeholder="Supply Chain"
                      />
                      <span className="field-help">Use a clear team or function name.</span>
                    </label>

                    <label className="field">
                      <span className="field-label">Department head</span>
                      <select
                        value={departmentForm.headId}
                        onChange={(event): void =>
                          setDepartmentForm((current) => ({ ...current, headId: event.target.value }))
                        }
                        className="field-select"
                      >
                        <option value="">No head assigned</option>
                        {activeEmployees.map((employee) => (
                          <option key={employee.id} value={employee.id}>
                            {employee.name}
                          </option>
                        ))}
                      </select>
                      <span className="field-help">Only active employees appear here.</span>
                    </label>

                    <label className="field form-grid--single" style={{ gridColumn: '1 / -1' }}>
                      <span className="field-label">Parent department</span>
                      <select
                        value={departmentForm.parentId}
                        onChange={(event): void =>
                          setDepartmentForm((current) => ({ ...current, parentId: event.target.value }))
                        }
                        className="field-select"
                      >
                        <option value="">No parent department</option>
                        {departments.map((department) => (
                          <option key={department.id} value={department.id}>
                            {department.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="actions-row" style={{ gridColumn: '1 / -1' }}>
                      <button type="submit" className="primary-button">
                        Save department
                      </button>
                      <span className="field-help">This is a mock state update for the Hour 2 milestone.</span>
                    </div>
                  </form>
                </section>
              ) : null}
            </div>
          ) : null}

          {activeTabId === 'categories' ? (
            <div className="section-stack">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Asset Category Management</h2>
                  <p className="section-copy">Keep categories visible as cards so admins can scan them quickly before adding a new one.</p>
                </div>
              </div>

              <div className="admin-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                {categories.map((category) => (
                  <article key={category.id} className="metric-card">
                    <span className="metric-label">Category</span>
                    <span className="metric-value" style={{ fontSize: '1.2rem' }}>
                      {category.name}
                    </span>
                    <span className="metric-hint">
                      Warranty period: {category.warrantyPeriodMonths ?? 'Not set'} months
                    </span>
                  </article>
                ))}
              </div>

              <section className="form-card">
                <div className="section-header">
                  <div>
                    <h3 className="section-title" style={{ fontSize: '1.25rem' }}>
                      Add category
                    </h3>
                    <p className="section-copy">A quick one-row form keeps the entry flow easy to scan and complete.</p>
                  </div>
                </div>

                <form className="form-grid" onSubmit={submitCategory}>
                  <label className="field">
                    <span className="field-label">Category name</span>
                    <input
                      type="text"
                      value={categoryForm.name}
                      onChange={(event): void => setCategoryForm((current) => ({ ...current, name: event.target.value }))}
                      className="field-input"
                      placeholder="Printers"
                    />
                  </label>

                  <label className="field">
                    <span className="field-label">Warranty period in months</span>
                    <input
                      type="number"
                      min={0}
                      value={categoryForm.warrantyPeriodMonths}
                      onChange={(event): void =>
                        setCategoryForm((current) => ({ ...current, warrantyPeriodMonths: event.target.value }))
                      }
                      className="field-input"
                      placeholder="12"
                    />
                  </label>

                  <div className="actions-row" style={{ gridColumn: '1 / -1' }}>
                    <button type="submit" className="primary-button">
                      Add category
                    </button>
                    <span className="field-help">This updates the mock organization state immediately.</span>
                  </div>
                </form>
              </section>
            </div>
          ) : null}

          {activeTabId === 'employees' ? (
            <div className="section-stack">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Employee Directory</h2>
                  <p className="section-copy">Admin-only promotion controls are shown inline with each employee record.</p>
                </div>
              </div>

              <section className="table-card">
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Role</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map((employee) => (
                        <tr key={employee.id}>
                          <td className="cell-strong">{employee.name}</td>
                          <td>{employee.email}</td>
                          <td>{formatDepartmentName(employee.departmentId, departments)}</td>
                          <td>
                            <span className="pill pill--neutral">{employee.role}</span>
                          </td>
                          <td>
                            {canManageOrganization ? (
                              <select
                                value={employee.role}
                                onChange={(event): void => {
                                  const nextRole = event.target.value;
                                  if (nextRole === UserRole.AssetManager || nextRole === UserRole.DepartmentHead) {
                                    promoteEmployee(employee.id, nextRole);
                                  }
                                }}
                                className="field-select"
                                style={{ maxWidth: 210 }}
                              >
                                <option value={employee.role}>Promote role</option>
                                <option value={UserRole.AssetManager}>Asset Manager</option>
                                <option value={UserRole.DepartmentHead}>Department Head</option>
                              </select>
                            ) : (
                              <span className="field-help">Restricted</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="admin-footer-note">
                Role changes only work for Admin users, and the action list is intentionally limited to the two allowed promotion targets.
              </div>
            </div>
          ) : null}
        </TabContainer>
      </div>
    </main>
  );
}
