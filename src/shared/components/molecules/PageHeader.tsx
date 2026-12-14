import { useLocale, useTranslations } from 'use-intl';

import { useGetUserProfile } from '@/features/auth/api/profile-api';
import { OverviewCreateMenu } from '@/features/dashboards/organisms/OverviewCreateMenu';

export function PageHeader() {
  const locale = useLocale();
  const t = useTranslations();
  const profile = useGetUserProfile();
  const displayName = profile.data?.first_name?.trim() || profile.data?.username?.trim();
  const formattedDate = new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-CA', {
    dateStyle: 'long',
  }).format(new Date());

  return (
    <header className="mb-7 flex items-center justify-between gap-4 border-b border-[#e5e7eb] pb-4 max-[620px]:items-start">
      <div className="flex min-w-0 flex-col gap-2 text-start">
        <p className="m-0 text-[28px] leading-[1.4] font-semibold text-[#111827]">
          {displayName
            ? t('overviewHome.welcomeNamed', { name: displayName })
            : t('overviewHome.welcome')}
        </p>
        <p className="m-0 text-sm leading-[1.4] font-medium text-[#374151]">{formattedDate}</p>
      </div>
      <div className="shrink-0">
        <OverviewCreateMenu />
      </div>
    </header>
  );
}
