import { Link, useSearch } from '@tanstack/react-router';
import { BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';

import { FinancialDashboardSetup } from '../components/FinancialDashboardSetup';
import { financialTemplates, findFinancialTemplate } from '../lib/financial-templates';

export function FinancialDashboardsPage() {
  const [search, setSearch] = useState('');
  const { template: templateId } = useSearch({ from: '/$locale/reports/financial' });
  const locale = useLocale();
  const t = useTranslations('financialDashboards');
  const selected = templateId ? findFinancialTemplate(templateId) : undefined;
  const query = search.trim().toLocaleLowerCase(locale);
  const templates = financialTemplates.filter((template) =>
    [
      t(`templates.${template.id}.title`),
      t(`templates.${template.id}.source`),
      ...template.widgets.map((widget) => t(`templates.${template.id}.widgets.${widget.id}`)),
    ].some((text) => text.toLocaleLowerCase(locale).includes(query)),
  );

  return (
    <main
      className={`h-full min-h-0 min-w-0 bg-background-canvas p-4 text-text-primary sm:p-6 ${selected ? 'overflow-auto' : 'overflow-hidden'}`}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
    >
      <div
        className={`mx-auto min-h-0 w-full max-w-7xl min-w-0 gap-6 ${selected ? 'grid' : 'flex h-full flex-col'}`}
      >
        {selected ? (
          <FinancialDashboardSetup key={selected.id} template={selected} />
        ) : (
          <>
            <header className="grid shrink-0 gap-4 rounded-xl border border-border-subtle bg-surface-default p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-icon-brand">
                <BarChart3 className="size-4" aria-hidden />
                {t('eyebrow')}
              </div>
              <h1 className="m-0 text-3xl leading-snug font-semibold">{t('title')}</h1>
              <p className="m-0 max-w-3xl text-sm leading-7 text-text-secondary">
                {t('description')}
              </p>
              <div className="flex flex-wrap gap-2 text-xs text-text-secondary">
                <span className="rounded-md bg-surface-muted px-3 py-2">
                  {t('templateCount', { count: financialTemplates.length })}
                </span>
                <span className="rounded-md bg-surface-muted px-3 py-2">
                  {t('widgetCount', {
                    count: financialTemplates.reduce(
                      (total, template) => total + template.widgets.length,
                      0,
                    ),
                  })}
                </span>
              </div>
            </header>
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('search')}
              aria-label={t('search')}
              className="max-w-xl shrink-0 rounded-lg border-border-default! bg-surface-default! text-text-primary! scheme-light placeholder:text-text-tertiary focus-visible:border-border-info! focus-visible:ring-border-info/20"
            />
            {templates.length === 0 && (
              <p
                role="status"
                className="shrink-0 rounded-lg border border-border-subtle bg-surface-default p-6 text-sm text-text-secondary"
              >
                {t('noResults')}
              </p>
            )}
            <section
              aria-label={t('browse')}
              tabIndex={0}
              className="min-h-0 min-w-0 flex-1 [scrollbar-width:thin] overflow-y-auto overscroll-contain rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-info"
            >
              <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {templates.map((template) => (
                  <article
                    key={template.id}
                    className="flex min-w-0 flex-col gap-4 rounded-xl border border-border-subtle bg-surface-default p-5"
                  >
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-info-subtle text-sm font-semibold text-text-info">
                        {new Intl.NumberFormat(locale).format(
                          financialTemplates.indexOf(template) + 1,
                        )}
                      </span>
                      <h2 className="m-0 text-base leading-7 font-semibold">
                        {t(`templates.${template.id}.title`)}
                      </h2>
                    </div>
                    <p className="m-0 text-xs leading-6 text-text-tertiary">
                      {t(`templates.${template.id}.source`)}
                    </p>
                    <ul className="m-0 grid flex-1 list-disc gap-2 ps-4 text-xs leading-6 text-text-secondary">
                      {template.widgets.slice(0, 4).map((widget) => (
                        <li key={widget.id}>
                          {t(`templates.${template.id}.widgets.${widget.id}`)}
                        </li>
                      ))}
                    </ul>
                    <div className="border-t border-border-subtle pt-4 text-end">
                      <Link
                        to="/$locale/reports/financial"
                        params={{ locale }}
                        search={{ template: template.id }}
                        className="text-sm font-medium text-text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-info"
                      >
                        {t('configure')}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
