import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';
import { Typography } from '@/shared/ui/atoms/typography/typography';

interface DashboardPaneProps {
  title: string;
  className: string;
  actions?: ReactNode;
  defaultCollapsed?: boolean;
  children: ReactNode;
}

export function DashboardPane({
  title,
  className,
  actions,
  defaultCollapsed = false,
  children,
}: DashboardPaneProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const id = useId();

  const t = useTranslations('dashboard');

  const label = t(collapsed ? 'expandPane' : 'collapsePane', {
    name: title,
  });

  return (
    <aside
      className={` ${className} group/pane bi-collapsible-pane min-h-0 scrollbar-thin [scrollbar-color:#d5d5d5_transparent] overflow-y-auto overscroll-contain bg-white transition-[width,flex-basis,padding] duration-280 ease-[ease] motion-reduce:transition-none [@media(max-width:800px)]:overflow-visible [body.workspace-canvas_&]:border-(--night-border) [body.workspace-canvas_&]:bg-(--night-panel) [body.workspace-canvas_&]:text-(--night-text) ${
        collapsed
          ? `is-collapsed w-10.5 scrollbar-none overflow-hidden overscroll-none px-1.5 py-3.5 [&::-webkit-scrollbar]:hidden [@media(max-width:800px)]:flex [@media(max-width:800px)]:w-full [@media(max-width:800px)]:items-center [@media(max-width:800px)]:gap-2.5 [@media(max-width:800px)]:overflow-hidden [@media(max-width:800px)]:px-3.5 [@media(max-width:800px)]:py-2`
          : ''
      } `}
      data-collapsed={collapsed}
      aria-label={title}
    >
      <div className="mb-2 flex min-h-8.5 items-center justify-between border-b border-[#ededed] pb-2.5 group-data-[collapsed=true]/pane:justify-center [@media(max-width:800px)]:group-data-[collapsed=true]/pane:m-0 [body.workspace-canvas_&]:border-(--night-border)">
        {!collapsed && (
          <Typography
            as="h2"
            variant={null}
            className="text-[13px] font-bold text-[#3c3c3c] [.workspace-canvas_.bi-dashboard_&]:text-xs [body.workspace-canvas_&]:text-[#e4e4e7]"
          >
            {title}
          </Typography>
        )}

        <div className="flex items-center gap-0.75">
          {!collapsed && actions}

          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={label}
            aria-label={label}
            aria-expanded={!collapsed}
            aria-controls={id}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? (
              <PanelRightOpen aria-hidden="true" />
            ) : (
              <PanelRightClose aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {collapsed && (
        <Button
          variant="ghost"
          size="auto"
          type="button"
          className="mx-auto my-4 block px-0.5 py-2 text-[11px] font-semibold text-[#5f5f5f] [writing-mode:vertical-rl] [@media(max-width:800px)]:m-0 [@media(max-width:800px)]:p-1 [@media(max-width:800px)]:[writing-mode:horizontal-tb] [body.workspace-canvas_&]:hover:bg-(--night-hover) [body.workspace-canvas_&]:hover:text-(--night-text)"
          onClick={() => setCollapsed(false)}
          aria-label={label}
          aria-expanded={false}
          aria-controls={id}
        >
          {title}
        </Button>
      )}

      <div
        id={id}
        className={`[@media(min-width:801px)]:[.analytics-filter-pane:not(.is-collapsed)>&]:flex [@media(min-width:801px)]:[.analytics-filter-pane:not(.is-collapsed)>&]:flex-auto [@media(min-width:801px)]:[.analytics-filter-pane:not(.is-collapsed)>&]:flex-col ${
          collapsed
            ? `invisible transform-[translateX(12px)] opacity-0 [transition:opacity_120ms_ease,transform_180ms_ease,visibility_0s_linear_180ms] rtl:transform-[translateX(-12px)]`
            : `visible transform-[translateX(0)] opacity-100 [transition:opacity_160ms_ease_80ms,transform_240ms_ease,visibility_0s_linear_0s]`
        } `}
        aria-hidden={collapsed}
        inert={collapsed}
      >
        <div className="[@media(min-width:801px)]:[.analytics-filter-pane:not(.is-collapsed)_&]:flex [@media(min-width:801px)]:[.analytics-filter-pane:not(.is-collapsed)_&]:flex-auto [@media(min-width:801px)]:[.analytics-filter-pane:not(.is-collapsed)_&]:flex-col">
          {children}
        </div>
      </div>
    </aside>
  );
}
