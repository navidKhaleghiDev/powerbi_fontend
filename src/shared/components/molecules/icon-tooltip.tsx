import * as Tooltip from '@radix-ui/react-tooltip';
import { cloneElement, type ReactElement } from 'react';
import { useLocale } from 'use-intl';

interface Props {
  label: string;
  children: ReactElement<{
    'aria-label'?: string;
    title?: string;
    disabled?: boolean;
  }>;
}

export function IconTooltip({ label, children }: Props) {
  const locale = useLocale();

  const button = cloneElement(children, {
    'aria-label': children.props['aria-label'] ?? label,
    title: undefined,
  });

  return (
    <Tooltip.Provider delayDuration={300} disableHoverableContent>
      <Tooltip.Root>
        <span className="app-icon-tooltip inline-flex">
          {children.props.disabled ? (
            <Tooltip.Trigger asChild>
              <span className="inline-flex">{button}</span>
            </Tooltip.Trigger>
          ) : (
            <Tooltip.Trigger asChild>{button}</Tooltip.Trigger>
          )}
        </span>

        <Tooltip.Portal>
          <Tooltip.Content
            className="pointer-events-none z-10000 max-w-[min(260px,calc(100vw-24px))] rounded-(--workspace-radius-card) border border-white/12.5 bg-[#373737] px-2.5 py-1.75 [font-family:Arial,sans-serif] text-xs leading-normal font-normal [overflow-wrap:anywhere] text-white shadow-[0_4px_16px_#3f3f4620] rtl:[font-family:'Vazirmatn_Variable',Tahoma,sans-serif] forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]"
            data-slot="tooltip-content"
            dir={locale === 'fa' ? 'rtl' : 'ltr'}
            sideOffset={6}
            collisionPadding={8}
          >
            {label}

            <Tooltip.Arrow className="fill-[#373737] forced-colors:fill-[CanvasText]" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
