import { Moon, Pause, Play, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'use-intl';

import { IconButton } from '@/shared/ui/atoms/button/icon-button';

import type { FlowController, FlowStatus } from './flow/renderer';

import './login-background.css';

export interface LoginBackgroundProps {
  dark: boolean;
  onToggleTheme: () => void;
}

export function LoginBackground({ dark, onToggleTheme }: LoginBackgroundProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const api = useRef<FlowController | null>(null);
  const currentTheme = useRef(dark);
  const [{ state, paused }, setStatus] = useState<FlowStatus>({ state: 'loading', paused: true });
  const t = useTranslations('login');

  useEffect(() => {
    currentTheme.current = dark;
    api.current?.setDark(dark);
  }, [dark]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let cancelled = false;

    // Keep shader loading independent of the authentication route and its form.
    async function start(target: HTMLCanvasElement) {
      try {
        const { mountFlow } = await import('./flow/renderer');
        if (cancelled) return;
        api.current = mountFlow(target, currentTheme.current, setStatus);
        if (!api.current) setStatus({ state: 'fallback', paused: true });
      } catch {
        if (!cancelled) setStatus({ state: 'fallback', paused: true });
      }
    }

    void start(element);
    return () => {
      cancelled = true;
      api.current?.destroy();
      api.current = null;
    };
  }, []);

  const motionLabel = paused ? t('playAnimation') : t('pauseAnimation');
  const themeLabel = dark ? t('lightBackground') : t('darkBackground');

  return (
    <>
      <div
        aria-hidden="true"
        className="login-flow pointer-events-none absolute inset-0 -z-10 overflow-hidden select-none"
        data-state={state}
        data-theme={dark ? 'dark' : 'light'}
      >
        <canvas className="block size-full" ref={canvas} />
      </div>
      <div className="login-flow-actions absolute z-10 flex gap-1" dir="ltr">
        <IconButton
          type="button"
          aria-label={themeLabel}
          title={themeLabel}
          onClick={onToggleTheme}
          variant="ghost"
          size="icon-lg"
        >
          {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        </IconButton>
        {state === 'ready' && (
          <IconButton
            type="button"
            aria-label={motionLabel}
            title={motionLabel}
            onClick={() => api.current?.setPaused(!paused)}
            variant="ghost"
            size="icon-lg"
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </IconButton>
        )}
      </div>
    </>
  );
}
