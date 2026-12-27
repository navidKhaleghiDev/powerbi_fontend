import { useFormatter, useTranslations } from 'use-intl';

interface OverviewSectionHeaderProps {
  title: string;
  count?: number;
}

export function OverviewSectionHeader({ title, count }: OverviewSectionHeaderProps) {
  const t = useTranslations('overviewHome');
  const format = useFormatter();

  return (
    <header className="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <h2 className="text-xl font-semibold">{title}</h2>
      {count !== undefined && (
        <span className="text-sm text-text-tertiary">
          {t('itemCount', { count: format.number(count) })}
        </span>
      )}
    </header>
  );
}
