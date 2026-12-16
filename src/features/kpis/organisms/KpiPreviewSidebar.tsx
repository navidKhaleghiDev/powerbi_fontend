import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

import type { CreateKpiFormValues } from '../lib/types';

interface KpiPreviewSidebarProps {
  creatorName?: string;
}

export function KpiPreviewSidebar({ creatorName }: KpiPreviewSidebarProps) {
  const t = useTranslations('createKpi');

  const { control } = useFormContext<CreateKpiFormValues>();

  const information = useWatch({
    control,
    name: 'information',
  });

  const previewItems = [
    {
      key: 'name',
      label: t('information.name'),
      value: information.name || t('summary.empty'),
    },
    {
      key: 'creator',
      label: t('summary.creator'),
      value: creatorName || t('summary.empty'),
    },
    {
      key: 'displayUnit',
      label: t('information.displayUnit'),
      value: t(`information.units.${information.displayUnit}`),
    },
    ...(information.displayUnit === 'currency'
      ? [
          {
            key: 'currency',
            label: t('information.currency'),
            value: t(`information.currencies.${information.currency}`),
          },
        ]
      : []),
  ];

  return (
    <ContentLayout.PreviewSidebar
      title={t('summary.title')}
      aria-label={t('summary.title')}
      status={
        <span className="rounded border border-badge-neutral-border-default bg-badge-neutral-bg-default px-2 py-1 text-xs text-badge-neutral-text-default">
          {t('summary.draft')}
        </span>
      }
    >
      <ContentLayout.PreviewItem title={t('information.title')}>
        <dl className="space-y-3">
          {previewItems.map((item) => (
            <div key={item.key} className="flex items-start justify-between gap-3 text-xs">
              <dt className="shrink-0 text-text-tertiary">{item.label}</dt>

              <dd className="min-w-0 text-end font-medium wrap-break-word text-text-primary">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </ContentLayout.PreviewItem>
    </ContentLayout.PreviewSidebar>
  );
}
