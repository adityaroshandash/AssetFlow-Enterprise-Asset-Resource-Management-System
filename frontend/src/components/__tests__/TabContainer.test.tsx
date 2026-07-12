import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TabContainer, type TabDefinition } from '../TabContainer';

const tabs: readonly TabDefinition[] = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
];

describe('TabContainer', () => {
  afterEach(() => cleanup());

  it('T1: renders all tab buttons with role="tab"', () => {
    render(<TabContainer tabs={tabs} activeTabId="a" onTabChange={vi.fn()}>{null}</TabContainer>);
    const tabButtons = screen.getAllByRole('tab');
    expect(tabButtons).toHaveLength(2);
    expect(within(tabButtons[0]).getByText('Alpha')).toBeInTheDocument();
    expect(within(tabButtons[1]).getByText('Beta')).toBeInTheDocument();
  });

  it('T2: marks the active tab aria-selected="true" and others "false"', () => {
    render(<TabContainer tabs={tabs} activeTabId="b" onTabChange={vi.fn()}>{null}</TabContainer>);
    const tabButtons = screen.getAllByRole('tab');
    expect(tabButtons[0].getAttribute('aria-selected')).toBe('false');
    expect(tabButtons[1].getAttribute('aria-selected')).toBe('true');
  });

  it('T3: clicking a tab calls onTabChange with that id', async () => {
    const onTabChange = vi.fn();
    render(<TabContainer tabs={tabs} activeTabId="a" onTabChange={onTabChange}>{null}</TabContainer>);

    await userEvent.setup().click(screen.getByRole('tab', { name: 'Beta' }));
    expect(onTabChange).toHaveBeenCalledWith('b');
  });

  it('T4: children render inside the tab-content container', () => {
    render(
      <TabContainer tabs={tabs} activeTabId="a" onTabChange={vi.fn()}>
        <p>Child content</p>
      </TabContainer>,
    );
    expect(screen.getByText('Child content')).toBeInTheDocument();
  });
});
