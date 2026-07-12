import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { UserRole } from '../../types/organization';
import OrganizationSetup from '../OrganizationSetup';

const user = userEvent.setup();

describe('OrganizationSetup', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('O1: renders all three metric cards on mount', () => {
    render(<OrganizationSetup />);
    expect(screen.getAllByText('Departments').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Employees').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Categories').length).toBeGreaterThan(0);
  });

  it('O2: seeds the expected initial counts (3 / 3 / 2)', async () => {
    render(<OrganizationSetup />);
    const values = screen.getAllByText(/^\d+$/).map((node) => node.textContent);
    expect(values).toContain('3');
    expect(values).toContain('2');
    expect(screen.getByText('Finance')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Categories' }));
    expect(screen.getByText('Laptops')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /employee directory/i }));
    expect(screen.getByText('Ava Patel')).toBeInTheDocument();
  });

  it('O3: active-employee head dropdown excludes the inactive employee', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('button', { name: 'New department' }));

    const select = screen.getByLabelText(/department head/i);
    const options = within(select).getAllByRole('option').map((option) => option.textContent);
    expect(options).toContain('Ava Patel');
    expect(options).toContain('Noah Kim');
    expect(options).not.toContain('Mia Gomez');
  });

  it('O4: "New department" opens the modal form', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('button', { name: 'New department' }));
    expect(screen.getByText('Create department')).toBeInTheDocument();
    expect(screen.getByLabelText(/department name/i)).toBeInTheDocument();
  });

  it('O5: submitting a too-short department name errors and adds nothing', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('button', { name: 'New department' }));

    const before = screen.getAllByText(/^\d+$/).map((node) => node.textContent);
    await user.type(screen.getByLabelText(/department name/i), 'X');
    await user.click(screen.getByRole('button', { name: 'Save department' }));

    expect(screen.getByText(/department name must contain at least 2 characters/i)).toBeInTheDocument();
    const after = screen.getAllByText(/^\d+$/).map((node) => node.textContent);
    expect(after).toEqual(before);
  });

  it('O6: submitting a valid department increments count, adds a row, closes modal', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('button', { name: 'New department' }));

    await user.type(screen.getByLabelText(/department name/i), 'Supply Chain');
    await user.click(screen.getByRole('button', { name: 'Save department' }));

    expect(screen.getByText('Supply Chain')).toBeInTheDocument();
    expect(screen.queryByText('Create department')).not.toBeInTheDocument();
    expect(screen.getByText('Created department Supply Chain.')).toBeInTheDocument();
    expect(screen.getAllByText('4').length).toBeGreaterThan(0);
  });

  it('O7: adding a valid category increments count and shows a new card', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('tab', { name: 'Categories' }));

    await user.type(screen.getByLabelText(/category name/i), 'Printers');
    await user.click(screen.getByRole('button', { name: 'Add category' }));

    expect(screen.getByText('Printers')).toBeInTheDocument();
    expect(screen.getByText('Created category Printers.')).toBeInTheDocument();
  });

  it('O8: adding a too-short category name errors and adds nothing', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('tab', { name: 'Categories' }));

    await user.type(screen.getByLabelText(/category name/i), 'P');
    await user.click(screen.getByRole('button', { name: 'Add category' }));

    expect(screen.getByText(/category name must contain at least 2 characters/i)).toBeInTheDocument();
    expect(screen.queryByText('P', { selector: '.metric-value' })).not.toBeInTheDocument();
  });

  it('O9: promoting an employee to Asset Manager updates the role cell', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('tab', { name: /employee directory/i }));

    const firstRow = screen.getByText('Ava Patel').closest('tr') as HTMLElement;
    const select = within(firstRow).getByRole('combobox');
    await user.selectOptions(select, UserRole.AssetManager);

    expect(within(firstRow).getByText(UserRole.AssetManager, { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText(/updated role for employee/i)).toBeInTheDocument();
  });

  it('O10: promoting an employee to Department Head updates the role cell', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('tab', { name: /employee directory/i }));

    const firstRow = screen.getByText('Noah Kim').closest('tr') as HTMLElement;
    const select = within(firstRow).getByRole('combobox');
    await user.selectOptions(select, UserRole.DepartmentHead);

    expect(within(firstRow).getByText(UserRole.DepartmentHead, { selector: 'span' })).toBeInTheDocument();
  });

  it('O11: employee directory shows department names (not "Unassigned"/"Unknown" for seeded data)', async () => {
    render(<OrganizationSetup />);
    await user.click(screen.getByRole('tab', { name: /employee directory/i }));

    expect(screen.getByText('IT Operations')).toBeInTheDocument();
    expect(screen.getByText('Finance')).toBeInTheDocument();
    expect(screen.getByText('Human Resources')).toBeInTheDocument();
  });

  it('O12: switching tabs reveals the correct section each time', async () => {
    render(<OrganizationSetup />);

    expect(screen.getByRole('heading', { name: 'Department Management' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Categories' }));
    expect(screen.getByRole('heading', { name: 'Asset Category Management' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /employee directory/i }));
    expect(screen.getByRole('heading', { name: 'Employee Directory' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Departments' }));
    expect(screen.getByRole('heading', { name: 'Department Management' })).toBeInTheDocument();
  });

  it('O13: loads organization data from the backend for the current user', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        currentUser: {
          id: '9',
          name: 'Jane Doe',
          email: 'jane@example.com',
          role: UserRole.Employee,
        },
        departments: [{ id: 'dept-ops', name: 'Operations', status: 'Active' }],
        categories: [{ id: 'cat-printer', name: 'Printers', warrantyPeriodMonths: 12 }],
        employees: [{ id: '9', name: 'Jane Doe', email: 'jane@example.com', departmentId: 'dept-ops', role: UserRole.Employee, status: 'Active' }],
      }),
    }));

    render(<OrganizationSetup />);

    expect(globalThis.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/organization/overview'),
      expect.objectContaining({ headers: expect.any(Object) })
    );
    expect(await screen.findByText('Operations')).toBeInTheDocument();
    const categoriesTab = screen.getByRole('tab', { name: 'Categories' });
    await user.click(categoriesTab);
    expect(await screen.findByText('Printers')).toBeInTheDocument();
    expect(await screen.findByText('Employee')).toBeInTheDocument();
  });
});
