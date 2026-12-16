import { useTranslations } from 'use-intl';

interface Props {
  description: string;
}

export function KpiCreateHeader({ description }: Props) {
  const t = useTranslations('kpiCreate');

  return (
    <header className="mb-5">
      <div dir="rtl" className="text-left">
        <h1 className="m-0 text-[24px]! leading-[1.4] font-semibold text-[var(--text-primary)]">
          {t('createTitle')}
        </h1>
        <p className="m-1 mt-1 max-w-3xl text-sm leading-6 text-[var(--text-tertiary)]">
          {description}
        </p>
      </div>
    </header>
  );
}
