import { Link } from '@tanstack/react-router';
import { ArrowUpLeft, Database, Network } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

export const DatasetsLandingPage = () => {
  const locale = useLocale();
  const t = useTranslations('datasetsLanding');

  return (
    <section className="datasets-landing" aria-labelledby="datasets-landing-title">
      <div className="datasets-landing-content">
        <h1 id="datasets-landing-title">{t('title')}</h1>
        <p>{t('description')}</p>
        <div className="datasets-landing-choices">
          <Link to="/$locale/semantic-layer" params={{ locale }} className="datasets-landing-card">
            <span className="datasets-landing-icon">
              <Network size={25} aria-hidden />
            </span>
            <strong>{t('semanticTitle')}</strong>
            <span>{t('semanticDescription')}</span>
            <ArrowUpLeft className="datasets-landing-arrow" size={18} aria-hidden />
          </Link>
          <Link to="/$locale/data-platform" params={{ locale }} className="datasets-landing-card">
            <span className="datasets-landing-icon">
              <Database size={25} aria-hidden />
            </span>
            <strong>{t('martsTitle')}</strong>
            <span>{t('martsDescription')}</span>
            <ArrowUpLeft className="datasets-landing-arrow" size={18} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
};
