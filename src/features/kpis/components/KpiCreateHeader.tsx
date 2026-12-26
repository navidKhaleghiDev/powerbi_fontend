import { Link, useParams } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

interface Props {
  title: string;
}

export function KpiCreateHeader({ title }: Props) {
  const { locale } = useParams({ from: '/$locale' });
  const language = useLocale();
  const t = useTranslations('kpiCreate');

  return (
    <header
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      className="flex min-h-16 shrink-0 items-center border-b border-border-subtle bg-surface-info-subtle px-5 sm:px-7"
    >
      <div className="flex items-center gap-3">
        <Link
          to="/$locale/kpi"
          params={{ locale }}
          aria-label={t('backToIndicators')}
          className="grid size-8 place-items-center rounded-md text-icon-secondary transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand"
        >
          <ChevronLeft
            size={18}
            aria-hidden="true"
            className={language === 'fa' ? 'rotate-180' : undefined}
          />
        </Link>
        <h1 className="m-0 text-lg font-semibold text-text-primary">{title}</h1>
      </div>
    </header>
  );
}
