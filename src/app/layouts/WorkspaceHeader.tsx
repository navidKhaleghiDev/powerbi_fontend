import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Bell, ChevronDown, Languages, LayoutGrid, LogOut, Moon } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { setWorkspaceLocale } from '@/app/locale';
import { useGetUserProfile } from '@/features/auth/api/profile-api';
import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { TOKEN_CONFIG } from '@/shared/network/config';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function WorkspaceHeader() {
  const t = useTranslations('workspaceHeader');
  const studio = useTranslations('studio');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  useOutsideClick(profileRef, () => setProfileOpen(false), profileOpen);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const profile = useGetUserProfile();
  const name =
    [profile.data?.first_name, profile.data?.last_name].filter(Boolean).join(' ').trim() ||
    profile.data?.username ||
    t('account');
  const initials = name.trim().slice(0, 1).toUpperCase();

  return (
    <header className="workspace-product-header" aria-label={t('header')}>
      <div className="workspace-product-header-tools">
        <div ref={profileRef} className="workspace-product-profile-wrapper">
          <button
            type="button"
            className="workspace-product-profile"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen((open) => !open)}
          >
            <ChevronDown size={16} aria-hidden="true" />
            <div className="workspace-product-profile-copy">
              <strong dir="auto">{name}</strong>
              <span dir="auto">{profile.data?.email || t('account')}</span>
            </div>
            <span className="workspace-product-avatar" aria-hidden="true">
              {initials}
            </span>
          </button>
          {profileOpen && (
            <div className="workspace-product-profile-menu">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setLogoutOpen(true);
                }}
              >
                <LogOut size={17} aria-hidden /> {studio('logout')}
              </button>
            </div>
          )}
        </div>
        <span className="workspace-product-divider" aria-hidden="true" />
        <span className="workspace-product-tool" role="img" aria-label={t('notifications')}>
          <Bell size={18} aria-hidden="true" />
        </span>
        <span className="workspace-product-tool" role="img" aria-label={t('appearance')}>
          <Moon size={18} aria-hidden="true" />
        </span>
        <button
          type="button"
          className="workspace-product-tool"
          aria-label={t('language')}
          onClick={() => {
            const nextLocale = locale === 'fa' ? 'en' : 'fa';
            setWorkspaceLocale(nextLocale);
            window.location.assign(
              `${window.location.pathname.replace(/^\/(?:en|fa)(?=\/|$)/, `/${nextLocale}`)}${window.location.search}${window.location.hash}`,
            );
          }}
        >
          <Languages size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="workspace-product-identity">
        <span>{t('productArea')}</span>
        <span className="workspace-product-divider" aria-hidden="true" />
        <strong>NETBI</strong>
        <span className="workspace-product-mark" aria-hidden="true">
          <LayoutGrid size={21} strokeWidth={2} />
        </span>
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
        <footer className="app-confirm-actions">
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
