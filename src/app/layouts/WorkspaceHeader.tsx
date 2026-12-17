import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Bell, ChevronDown, Languages, LogOut, Moon } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { setWorkspaceLocale } from '@/app/locale';
import { useGetUserProfile } from '@/features/auth/api/profile-api';
import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { TOKEN_CONFIG } from '@/shared/network/config';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function WorkspaceHeader() {
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const t = useTranslations('workspaceHeader');
  const studio = useTranslations('studio');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const profile = useGetUserProfile();

  useOutsideClick(profileRef, () => setProfileOpen(false), profileOpen);

  const name =
    [profile.data?.first_name, profile.data?.last_name].filter(Boolean).join(' ').trim() ||
    profile.data?.username ||
    t('account');

  const initials = name.trim().slice(0, 1).toUpperCase();

  return (
    <header
      dir="ltr"
      className="z-20 col-start-2 row-start-1 flex h-16 min-w-0 items-center justify-between gap-5 border-b border-[#dce5ef] bg-[#edf8fe] px-7 text-[#1f2937]"
      aria-label={t('header')}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div ref={profileRef} className="relative">
          <button
            type="button"
            className="flex h-11.5 w-47.5 min-w-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-[#f9fafb] px-2 py-1.25 text-[#34445d]"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((open) => !open)}
          >
            <ChevronDown size={16} aria-hidden="true" />

            <div dir="rtl" className="grid min-w-0 flex-1 gap-0.5 text-right">
              <strong dir="auto" className="truncate text-xs font-[650] text-[#111827]">
                {name}
              </strong>

              <span dir="auto" className="truncate text-[11px] text-[#64748b]">
                {profile.data?.email || t('account')}
              </span>
            </div>

            <span
              className="grid size-8.5 flex-none place-items-center rounded-full border border-[#cbd9eb] bg-[#dce9fa] text-sm font-bold text-[#2857a1]"
              aria-hidden="true"
            >
              {initials}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute top-[calc(100%+6px)] left-0 z-100 w-47.5 rounded-lg border border-[#dce5ef] bg-white p-1.5 shadow-[0_10px_24px_#16274b24]">
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent p-2.5 text-[#b4233e] hover:bg-[#fff1f1]"
                onClick={() => {
                  setProfileOpen(false);
                  setLogoutOpen(true);
                }}
              >
                <LogOut size={17} aria-hidden="true" />
                {studio('logout')}
              </button>
            </div>
          )}
        </div>

        <span className="block h-6 w-px flex-none bg-[#cbd5e1]" aria-hidden="true" />

        <span
          className="grid size-7.5 flex-none place-items-center text-[#334155]"
          role="img"
          aria-label={t('notifications')}
        >
          <Bell size={18} aria-hidden="true" />
        </span>

        <span
          className="grid size-7.5 flex-none place-items-center text-[#334155]"
          role="img"
          aria-label={t('appearance')}
        >
          <Moon size={18} aria-hidden="true" />
        </span>

        <button
          type="button"
          className="grid size-7.5 flex-none place-items-center text-[#334155]"
          aria-label={t('language')}
          onClick={() => {
            const nextLocale = locale === 'fa' ? 'en' : 'fa';

            setWorkspaceLocale(nextLocale);

            window.location.assign(
              `${window.location.pathname.replace(
                /^\/(?:en|fa)(?=\/|$)/,
                `/${nextLocale}`,
              )}${window.location.search}${window.location.hash}`,
            );
          }}
        >
          <Languages size={18} aria-hidden="true" />
        </button>
      </div>

      <Dialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        className="workspace-logout-dialog"
      >
        <header>
          <DialogTitle>{studio('logout')}</DialogTitle>
        </header>

        <p>
          {locale === 'fa'
            ? 'آیا می‌خواهید از حساب کاربری خود خارج شوید؟'
            : 'Are you sure you want to log out?'}
        </p>

        <footer className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={() => setLogoutOpen(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>

          <Button
            type="button"
            onClick={() => {
              localStorage.removeItem(TOKEN_CONFIG.refreshTokenKey);
              localStorage.removeItem(TOKEN_CONFIG.accessTokenKey);

              window.dispatchEvent(new Event('control-center:session-change'));

              queryClient.clear();

              void navigate({
                to: '/$locale/login',
                params: { locale },
                replace: true,
              });
            }}
          >
            {studio('logout')}
          </Button>
        </footer>
      </Dialog>
    </header>
  );
}
