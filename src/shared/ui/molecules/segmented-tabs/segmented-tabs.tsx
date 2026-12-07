import type { KeyboardEvent, ReactNode } from 'react';

export interface SegmentedTab<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
  count?: string;
}

interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  idPrefix: string;
  tabs: SegmentedTab<T>[];
  value: T;
  onValueChange: (value: T) => void;
}

export const SegmentedTabs = <T extends string>({
  ariaLabel,
  idPrefix,
  tabs,
  value,
  onValueChange,
}: SegmentedTabsProps<T>) => {
  const focusTab = (nextValue: T) => {
    onValueChange(nextValue);
    document.getElementById(`${idPrefix}-${nextValue}-tab`)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = tabs.findIndex((tab) => tab.value === value);
    const isRtl = document.documentElement.dir === 'rtl';
    const forwardKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const backwardKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    let nextIndex: number | undefined;

    if (event.key === forwardKey) nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === backwardKey) nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    if (nextIndex === undefined) return;

    event.preventDefault();
    const nextTab = tabs[nextIndex];
    if (nextTab) focusTab(nextTab.value);
  };

  return (
    <div className="nb-segmented-tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map(({ value: tabValue, label, icon, count }) => (
        <button
          key={tabValue}
          id={`${idPrefix}-${tabValue}-tab`}
          type="button"
          role="tab"
          className="nb-segmented-tab"
          aria-selected={value === tabValue}
          aria-controls={`${idPrefix}-${tabValue}-panel`}
          tabIndex={value === tabValue ? 0 : -1}
          onClick={() => onValueChange(tabValue)}
          onKeyDown={handleKeyDown}
        >
          {icon}
          <span>{label}</span>
          {count !== undefined && <span className="nb-segmented-tab-count">{count}</span>}
        </button>
      ))}
    </div>
  );
};
