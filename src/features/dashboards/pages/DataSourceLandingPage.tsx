import { Link } from '@tanstack/react-router';
import { Database, Layers3 } from 'lucide-react';
import { useTranslations } from 'use-intl';

export const DataSourceLandingPage = () => {
  const t = useTranslations('datasetsLanding');

  return (
    <main className="datasets-landing">
      <div className="datasets-landing-content">
        <h1>{t('title')}</h1>
        <p>{t('description')}</p>
        <nav className="nb-segmented-tabs nb-segmented-links" aria-label={t('title')}>
          <Link className="nb-segmented-tab" to="/datasource/semantic-layer">
            <Layers3 size={16} aria-hidden />
            <span>{t('semanticTitle')}</span>
          </Link>
          <Link className="nb-segmented-tab" to="/datasource/mart">
            <Database size={16} aria-hidden />
            <span>{t('martsTitle')}</span>
          </Link>
        </nav>
      </div>
    </main>
  );
};
