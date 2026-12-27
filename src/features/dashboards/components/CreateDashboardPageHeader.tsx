import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

interface CreateDashboardPageHeaderProps {
  isEditing: boolean;
  onSave: () => void;
}

export function CreateDashboardPageHeader({ isEditing, onSave }: CreateDashboardPageHeaderProps) {
  const locale = useLocale();
  const builder = useTranslations('dashboardBuilder');

  const backLink = (
    <Link
      to="/$locale/reports"
      params={{ locale }}
      aria-label={builder('back')}
      className="grid size-9 place-items-center rounded-md text-[#64748b] no-underline hover:bg-[#e8edf5] hover:text-[#2647b1]"
    >
      {locale === 'fa' ? <ArrowRight size={20} aria-hidden /> : <ArrowLeft size={20} aria-hidden />}
    </Link>
  );
  const titleHeading = <h1>{builder(isEditing ? 'editTitle' : 'title')}</h1>;

  return (
    <header className="flex min-h-14 items-center justify-between gap-4 border-b border-[#e5e7eb] px-1 pb-2 [&>[data-slot=button]]:min-h-10! [&>[data-slot=button]]:rounded-lg [&>[data-slot=button]]:bg-[#2647b1]! [&>[data-slot=button]]:px-5! [&>[data-slot=button]]:text-sm [&>[data-slot=button]]:text-white! [&>button[data-slot=button]]:border-[#2647b1]! [&>button[data-slot=button]:hover]:bg-[#1c3998]! [@media(max-width:520px)]:items-start [@media(max-width:520px)]:pt-3 [@media(max-width:520px)]:[&>[data-slot=button]]:px-3!">
      <div className="grid min-w-0 gap-0.5 [&>p]:m-0 [&>p]:text-xs [&>p]:leading-[1.3] [&>p]:text-[#4b5563] [@media(max-width:520px)]:[&>p]:max-w-96">
        <div className="flex items-center gap-2 [&>h1]:m-0 [&>h1]:text-xl [&>h1]:leading-tight [&>h1]:font-semibold [&>h1]:text-[#111827]">
          {locale === 'fa' ? (
            <>
              {backLink}
              {titleHeading}
            </>
          ) : (
            <>
              {titleHeading}
              {backLink}
            </>
          )}
        </div>
        <p>{builder(isEditing ? 'editSubtitle' : 'subtitle')}</p>
      </div>
      <Button type="button" onClick={onSave}>
        {builder(isEditing ? 'saveChanges' : 'finish')}
      </Button>
    </header>
  );
}
