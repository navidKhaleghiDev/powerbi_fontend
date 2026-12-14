import { Link } from '@tanstack/react-router';
import { PlusCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

export function CreateConsumerAction({ connectorName }: { connectorName: string }) {
  const locale = useLocale();
  const t = useTranslations('cdcConnections.consumer');
  return (
    <Link
      to="/$locale/cdc-connections/$connectorName/consumer"
      params={{ locale, connectorName }}
      aria-label={t('open')}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-md bg-[#2647b1] px-3 text-xs font-semibold text-white transition hover:bg-[#1c3998]"
    >
      <PlusCircle aria-hidden="true" className="size-3.5" />
      {t('open')}
    </Link>
  );
}
