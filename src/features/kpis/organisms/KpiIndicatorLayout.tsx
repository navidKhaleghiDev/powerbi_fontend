import { KpiCreateHeader } from '@/features/kpis/components/KpiCreateHeader';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

import { KpiCreationStepper } from './KpiCreationStepper';
import { KpiIndicatorPreviewSidebar } from './KpiIndicatorPreviewSidebar';

import type { ReactNode } from 'react';

interface KpiIndicatorLayoutProps {
  current: 1 | 2 | 3;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onStepChange?: (step: 1 | 2 | 3) => void;
  isBusy?: boolean;
}

export function KpiIndicatorLayout({
  current,
  title,
  children,
  footer,
  onStepChange,
  isBusy,
}: KpiIndicatorLayoutProps) {
  const isPreview = current === 3;
  return (
    <ContentLayout className="h-full max-h-dvh min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-0! overflow-hidden bg-surface-muted text-text-primary xl:grid-cols-1!">
      <KpiCreateHeader title={title} />
      <div className="flex h-full min-h-0 flex-col p-3 sm:p-4 lg:p-6">
        <div
          className={`grid min-h-0 flex-1 grid-cols-1 items-start gap-4 overflow-y-auto overscroll-contain lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:overflow-hidden ${isPreview ? '' : 'lg:grid-cols-[minmax(0,1fr)_19.5rem]'}`}
        >
          <ContentLayout.Stepper className="sticky top-0 z-20 col-span-full lg:row-start-1">
            <KpiCreationStepper current={current} onStepChange={onStepChange} isBusy={isBusy} />
          </ContentLayout.Stepper>
          {children}
          {!isPreview && <KpiIndicatorPreviewSidebar />}
          {Boolean(footer) && (
            <ContentLayout.Footer className="sticky bottom-0 z-20 order-last lg:row-start-3">
              {footer}
            </ContentLayout.Footer>
          )}
        </div>
      </div>
    </ContentLayout>
  );
}
