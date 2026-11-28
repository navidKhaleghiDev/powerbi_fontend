import * as Tooltip from '@radix-ui/react-tooltip';
import { cloneElement, type ReactElement } from 'react';
import { useLocale } from 'use-intl';

interface Props {
  label: string;
  children: ReactElement<{ 'aria-label'?: string; title?: string; disabled?: boolean }>;
}

export const IconTooltip = ({ label, children }: Props) => {
  const locale = useLocale();
  const button = cloneElement(children, {
    'aria-label': children.props['aria-label'] ?? label,
    title: undefined,
  });

  return (
    <Tooltip.Provider delayDuration={300} disableHoverableContent>
      <Tooltip.Root>
        <span className="app-icon-tooltip">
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
            className="icon-tooltip"
            data-slot="tooltip-content"
            dir={locale === 'fa' ? 'rtl' : 'ltr'}
            sideOffset={6}
            collisionPadding={8}
          >
            {label}
            <Tooltip.Arrow className="icon-tooltip-arrow" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
};
