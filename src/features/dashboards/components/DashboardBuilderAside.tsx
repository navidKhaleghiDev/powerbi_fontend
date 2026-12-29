import { useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { useTranslations } from 'use-intl';

import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';

import { DashboardKpisTab } from './DashboardKpisTab';
import { DashboardSheetsTab } from './DashboardSheetsTab';

interface PropsType {
  activeTab: 'sheets' | 'indicators';
  onTabChange: (tab: 'sheets' | 'indicators') => void;
  libraryRef: Ref<HTMLElement>;
}

export function DashboardBuilderAside({ activeTab, onTabChange, libraryRef }: PropsType) {
  const [search, setSearch] = useState('');
  const sheetsRef = useRef<HTMLButtonElement>(null);
  const indicatorsRef = useRef<HTMLButtonElement>(null);
  const t = useTranslations('dashboardBuilder');

  function navigateTabs(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next =
      event.key === 'Home'
        ? 'sheets'
        : event.key === 'End'
          ? 'indicators'
          : activeTab === 'sheets'
            ? 'indicators'
            : 'sheets';
    onTabChange(next);
    (next === 'sheets' ? sheetsRef : indicatorsRef).current?.focus();
  }

  return (
    <aside
      ref={libraryRef}
      className="flex min-h-0 min-w-0 flex-col gap-3 overflow-auto rounded border border-border-subtle bg-surface-default p-4 [@media(max-width:720px)]:row-start-2 [@media(max-width:720px)]:max-h-112"
      aria-label={t('library')}
    >
      <div
        role="tablist"
        aria-label={t('libraryTypes')}
        onKeyDown={navigateTabs}
        className="flex min-h-10 shrink-0 gap-1 rounded-lg border border-border-subtle bg-surface-subtle p-1"
      >
        {(['sheets', 'indicators'] as const).map((tab) => (
          <button
            key={tab}
            ref={tab === 'sheets' ? sheetsRef : indicatorsRef}
            type="button"
            role="tab"
            id={`builder-tab-${tab}`}
            aria-controls={`builder-panel-${tab}`}
            aria-selected={activeTab === tab}
            tabIndex={activeTab === tab ? 0 : -1}
            onClick={() => onTabChange(tab)}
            className="flex-1 cursor-pointer rounded-md px-2 py-1 text-xs text-text-tertiary aria-selected:bg-surface-info-subtle aria-selected:font-medium aria-selected:text-text-link"
          >
            {t(tab)}
          </button>
        ))}
      </div>
      <SearchInput
        className="h-10! min-h-10! shrink-0 rounded-lg border-border-default! bg-surface-default! text-text-primary! scheme-light"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={t('search')}
        aria-label={t('search')}
      />
      <div
        role="tabpanel"
        id="builder-panel-sheets"
        aria-labelledby="builder-tab-sheets"
        hidden={activeTab !== 'sheets'}
      >
        <DashboardSheetsTab search={search} active={activeTab === 'sheets'} />
      </div>
      <div
        role="tabpanel"
        id="builder-panel-indicators"
        aria-labelledby="builder-tab-indicators"
        hidden={activeTab !== 'indicators'}
      >
        <DashboardKpisTab search={search} active={activeTab === 'indicators'} />
      </div>
    </aside>
  );
}
