import React from 'react';

export interface TabDefinition {
  id: string;
  label: string;
}

export interface TabContainerProps {
  tabs: readonly TabDefinition[];
  activeTabId: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
}

export function TabContainer({ tabs, activeTabId, onTabChange, children }: TabContainerProps): JSX.Element {
  return (
    <section className="tab-shell">
      <div className="tab-bar" role="tablist" aria-label="Organization sections">
        <div>
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={(): void => onTabChange(tab.id)}
                role="tab"
                aria-selected={isActive}
                className="tab-button"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="tab-content">{children}</div>
    </section>
  );
}
