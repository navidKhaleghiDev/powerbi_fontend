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
      className="group inline-flex h-full items-center gap-0 px-2 text-xs font-semibold text-[#2647b1] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600"
    >
      <PlusCircle aria-hidden="true" className="size-3.5" />
      <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all group-hover:ms-1.5 group-hover:max-w-64 group-hover:opacity-100 group-focus-visible:ms-1.5 group-focus-visible:max-w-64 group-focus-visible:opacity-100">
        {t('open')}
      </span>
    </Link>
  );
}
