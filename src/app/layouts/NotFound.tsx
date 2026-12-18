import { Link } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Typography } from '@/shared/ui/atoms/typography/typography';

// TODO : refactor the design for this page based on what we have
export function NotFound() {
  const t = useTranslations('workspace');

  return (
    <main className="grid min-h-[calc(100dvh-64px)] content-center justify-items-center gap-3 p-8 text-center [&_.app-empty-illustration]:w-[min(100%,240px)]">
      <EmptyStateIllustration />
      <Typography as="h1" variant={null}>
        404
      </Typography>

      <Link to="/$locale" params={{ locale: 'en' }}>
        {t('title')}
      </Link>
      {' · '}
      <Link to="/$locale" params={{ locale: 'fa' }}>
        {t('title')}
      </Link>
    </main>
  );
}
