import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

interface WidgetEditorActionsProps {
  onCancel: () => void;
  disabled: boolean;
  pending?: boolean;
}

export function WidgetEditorActions({
  onCancel,
  disabled,
  pending = false,
}: WidgetEditorActionsProps) {
  const t = useTranslations('analytics');

  return (
    <footer
      dir="ltr"
      className="flex shrink-0 justify-start gap-3 border-t border-(--night-border) bg-(--night-panel) px-[clamp(16px,3vw,32px)] pt-4 pb-[max(16px,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/10%)] [&>button]:min-h-11 [&>button]:min-w-25 [@media(max-width:600px)]:[&>button]:flex-1"
    >
      <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
        {t('cancel')}
      </Button>

      <Button type="submit" disabled={disabled}>
        {t(pending ? 'saving' : 'apply')}
      </Button>
    </footer>
  );
}
