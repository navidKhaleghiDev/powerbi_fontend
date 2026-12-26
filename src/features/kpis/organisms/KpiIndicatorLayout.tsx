import { KpiCreateHeader } from '@/features/kpis/components/KpiCreateHeader';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

import { KpiCreationStepper } from './KpiCreationStepper';
import { KpiIndicatorPreviewSidebar } from './KpiIndicatorPreviewSidebar';

import type { ReactNode } from 'react';

interface KpiIndicatorLayoutProps {
  current: 1 | 2 | 3 | 4 | 5;
  title: string;
  description?: string;
  children: ReactNode;
  footer: ReactNode;
}

export function KpiIndicatorLayout({
  current,
  title,
  description,
  children,
  footer,
}: KpiIndicatorLayoutProps) {
  return (
    <section className="flex h-full max-h-dvh min-h-0 flex-col overflow-hidden bg-surface-muted text-text-primary">
      <KpiCreateHeader title={title} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-3 sm:p-4 lg:p-6">
        <ContentLayout className="min-h-0 flex-1 grid-rows-none overflow-y-auto overscroll-contain lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
          <ContentLayout.Stepper className="sticky top-0 z-20 col-span-full lg:row-start-1">
            <KpiCreationStepper current={current} />
          </ContentLayout.Stepper>
          <ContentLayout.MainContent
            description={description}
            className="min-h-0 lg:col-start-1 lg:row-start-2 lg:h-full lg:overflow-hidden"
          >
            <ContentLayout.MainContent.Body className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
              {children}
            </ContentLayout.MainContent.Body>
          </ContentLayout.MainContent>
          <KpiIndicatorPreviewSidebar />
        </ContentLayout>
        {footer}
      </div>
    </section>
  );
}
