import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/format';

export default function Landing() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: () => api.get('/public/stats'),
  });

  const directions = stats?.routes ?? [];

  const [estimateForm, setEstimateForm] = useState({
    from_address: '',
    to_address: '',
    weight_kg: '',
  });
  const [estimateResult, setEstimateResult] = useState(null);
  const [estimateError, setEstimateError] = useState('');
  const [isEstimating, setIsEstimating] = useState(false);

  const handleEstimate = async (event) => {
    event.preventDefault();
    setEstimateResult(null);
    setEstimateError('');

    if (
      !estimateForm.from_address.trim()
      || !estimateForm.to_address.trim()
      || !estimateForm.weight_kg
    ) {
      setEstimateError(t('public.estimateRequired'));
      return;
    }

    setIsEstimating(true);

    try {
      const result = await api.post('/public/estimate', {
        from_address: estimateForm.from_address,
        to_address: estimateForm.to_address,
        weight_kg: Number(estimateForm.weight_kg),
        vehicle_type: 'gazelle',
      });
      setEstimateResult(result);
    } catch {
      setEstimateError(t('public.estimateError'));
    } finally {
      setIsEstimating(false);
    }
  };

  return (
    <div className="landing">
      <header className="landing__header">
        <Link to="/welcome" className="landing__brand">
          <span className="landing__brand-mark">T</span>
          <span>{t('common.appName')}</span>
        </Link>

        <nav className="landing__nav" aria-label={t('public.featureTitle')}>
          <a href="#features">{t('public.navFeatures')}</a>
          <a href="#how">{t('public.navHow')}</a>
          <a href="#industries">{t('public.navIndustries')}</a>
          <a href="#faq">{t('public.navFaq')}</a>
        </nav>

        <div className="landing__actions">
          <Link to={user ? '/' : '/login'} className="btn btn--secondary landing__login">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            {t('public.login')}
          </Link>
        </div>
      </header>

      <main className="landing__main">
        <section className="landing__hero landing__hero--split">
          <div className="landing__hero-copy">
            {/* <span className="landing__eyebrow">{t('public.eyebrow')}</span> */}
            <h1>{t('public.heroTitleLead')} <span className="landing__accent">{t('public.heroTitleAccent')}</span></h1>
            <p>{t('public.heroSubtitle')}</p>

            <div className="landing__hero-actions">
              <Link to="/request" className="btn btn--primary btn--lg">
                {t('public.requestCta')}
              </Link>
            </div>
          </div>

          <div className="landing__hero-card">
            <div className="landing__hero-card-header">
              <span>{t('public.routeCardTitle')}</span>
              <span className="landing__route-status">{t('public.routeCardStatus')}</span>
            </div>

            <div className="landing__route-visual">
              <div className="landing__route-point">
                <span className="landing__route-dot" />
                <div>
                  <strong>{t('public.routeFrom')}</strong>
                  <span>{t('public.routeFromHint')}</span>
                </div>
              </div>
              <div className="landing__route-line" />
              <div className="landing__route-point">
                <span className="landing__route-dot landing__route-dot--end" />
                <div>
                  <strong>{t('public.routeTo')}</strong>
                  <span>{t('public.routeToHint')}</span>
                </div>
              </div>
            </div>

            <div className="landing__route-meta">
              <span>{t('public.routeWeight')}</span>
              <span>{t('public.routeDistance')}</span>
            </div>
          </div>
        </section>

        <section className="landing__tools">
          <div className="landing__tool landing__tool--calc">
            <span className="landing__tool-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <rect x="5" y="2" width="14" height="20" rx="2" />
                <path d="M9 6h6M9 11h.01M12 11h.01M15 11h.01M9 15h.01M12 15h.01M15 15h.01M9 19h6" />
              </svg>
            </span>
            <div className="landing__tool-content">
              <h3>{t('public.calcTitle')}</h3>
              <form className="landing__tool-form landing__tool-form--calc" onSubmit={handleEstimate} noValidate>
                <div className="landing__tool-field">
                  <input
                    className="input"
                    type="text"
                    placeholder={t('public.calcFrom')}
                    aria-label={t('public.calcFrom')}
                    value={estimateForm.from_address}
                    onChange={(event) => setEstimateForm({ ...estimateForm, from_address: event.target.value })}
                    required
                  />
                </div>
                <div className="landing__tool-field">
                  <input
                    className="input"
                    type="text"
                    placeholder={t('public.calcTo')}
                    aria-label={t('public.calcTo')}
                    value={estimateForm.to_address}
                    onChange={(event) => setEstimateForm({ ...estimateForm, to_address: event.target.value })}
                    required
                  />
                </div>
                <div className="landing__tool-field landing__tool-field--weight">
                  <input
                    className="input"
                    type="number"
                    min="1"
                    placeholder={t('public.calcWeight')}
                    aria-label={t('public.calcWeight')}
                    value={estimateForm.weight_kg}
                    onChange={(event) => setEstimateForm({ ...estimateForm, weight_kg: event.target.value })}
                    required
                  />
                </div>
                <button type="submit" className="btn btn--primary" disabled={isEstimating}>
                  {isEstimating ? t('public.calcCalculating') : t('public.calcButton')}
                </button>
              </form>
              {estimateError && <span className="landing__tool-error">{estimateError}</span>}
              {estimateResult && (
                <div className="landing__tool-result landing__tool-result--estimate" aria-live="polite">
                  <div className="landing__tool-result-main">
                    <span className="landing__tool-result-label">{t('public.estimateLabel')}</span>
                    <strong>{formatCurrency(estimateResult.estimated_price, i18n.language)}</strong>
                  </div>
                  <div className="landing__tool-result-details">
                    <div className="landing__tool-result-route">
                      <span>{t('public.estimateRoute')}</span>
                      <strong>{estimateResult.from_address}</strong>
                      <strong className="landing__tool-result-route-to">
                        → {estimateResult.to_address}
                      </strong>
                    </div>
                    <div>
                      <span>{t('public.estimateDistance')}</span>
                      <strong>{estimateResult.distance_km} км</strong>
                    </div>
                    <div>
                      <span>{t('public.estimateWeight')}</span>
                      <strong>{estimateResult.weight_kg} кг</strong>
                    </div>
                    <div>
                      <span>{t('public.estimateTransport')}</span>
                      <strong>{t('vehicleTypes.gazelle')}</strong>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* <section className="landing__stats">
          <div>
            <strong>{stats?.clients ?? '—'}</strong>
            <span>{t('public.statClientsLabel')}</span>
          </div>
          <div>
            <strong>{stats?.vehicles ?? '—'}</strong>
            <span>{t('public.statVehiclesLabel')}</span>
          </div>
          <div>
            <strong>{stats?.orders ?? '—'}</strong>
            <span>{t('public.statOrdersLabel')}</span>
          </div>
          <div>
            <strong>24/7</strong>
            <span>{t('public.statSupportLabel')}</span>
          </div>
        </section> */}

        {/* <section className="landing__directions" id="routes">
          <div className="landing__section-head">
            <span className="landing__eyebrow">{t('public.directionsEyebrow')}</span>
            <h2>{t('public.directionsTitle')}</h2>
            <p>{t('public.directionsSubtitle')}</p>
          </div>
          <div className="landing__routes-board">
            {directions.map((route) => (
              <div className="landing__route-row" key={route.id}>
                <span className="landing__route-city">{route.from_address}</span>
                <span className="landing__route-arrow">→</span>
                <strong className="landing__route-city">{route.to_address}</strong>
                {route.distance_km != null && (
                  <span className="landing__route-distance">{route.distance_km} км</span>
                )}
              </div>
            ))}
          </div>
        </section> */}

        <section className="landing__features" id="features">
          <span className="landing__eyebrow">{t('public.featuresEyebrow')}</span>
          <article className="landing__feature">
            <span className="landing__feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
            </span>
            <h3>{t('public.featureSpeedTitle')}</h3>
            <p>{t('public.featureSpeedText')}</p>
          </article>
          <article className="landing__feature">
            <span className="landing__feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="6" cy="19" r="2" />
                <circle cx="18" cy="19" r="2" />
                <path d="M4 17H2V6h11v11h5l-2-5h-3V9" />
              </svg>
            </span>
            <h3>{t('public.featureRouteTitle')}</h3>
            <p>{t('public.featureRouteText')}</p>
          </article>
          <article className="landing__feature">
            <span className="landing__feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </span>
            <h3>{t('public.featureControlTitle')}</h3>
            <p>{t('public.featureControlText')}</p>
          </article>

          <article className="landing__feature">
            <span className="landing__feature-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </span>
            <h3>{t('public.featureSupportTitle')}</h3>
            <p>{t('public.featureSupportText')}</p>
          </article>

        </section>

        <section className="landing__steps" id="how">
          <div className="landing__section-head">
            <span className="landing__eyebrow">{t('public.howEyebrow')}</span>
            <h2>{t('public.howTitle')}</h2>
            <p>{t('public.howSubtitle')}</p>
          </div>
          <div className="landing__steps-line">
            {[1, 2, 3].map((step) => (
              <div className="landing__step" key={step}>
                <span className="landing__step-num">0{step}</span>
                <div>
                  <h3>{t(`public.step${step}Title`)}</h3>
                  <p>{t(`public.step${step}Text`)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="landing__audiences" id="industries">
          <div className="landing__section-head">
            <span className="landing__eyebrow">{t('public.audienceEyebrow')}</span>
            <h2>{t('public.audienceTitle')}</h2>
            <p>{t('public.audienceSubtitle')}</p>
          </div>
          <div className="landing__audiences-grid">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div className="landing__audience" key={item}>
                {t(`public.audience${item}`)}
              </div>
            ))}
          </div>
        </section>

        <section className="landing__contact" id="contacts">
          <div>
            <span className="landing__eyebrow">{t('public.contactEyebrow')}</span>
            <h2>{t('public.contactTitle')}</h2>
            <p>{t('public.contactText')}</p>
          </div>
          <div className="landing__contact-list">
            <a href="tel:+74950000000">+7 (918) 042-42-29</a>
            <a href="mailto:info@translogica.ru">info@translogica.ru</a>
            <span>{t('public.contactCity')}</span>
            <span>{t('public.contactHours')}</span>
          </div>
        </section>

        <section className="landing__cta">
          <div>
            <h2>{t('public.ctaTitle')}</h2>
            <p>{t('public.ctaText')}</p>
          </div>
          <Link to="/request" className="btn btn--primary btn--lg">
            {t('public.requestCta')}
          </Link>
        </section>

        <section className="landing__faq" id="faq">
          <div className="landing__section-head">
            <span className="landing__eyebrow">{t('public.faqEyebrow')}</span>
            <h2>{t('public.faqTitle')}</h2>
            <p>{t('public.faqSubtitle')}</p>
          </div>
          <div className="landing__faq-list">
            {[1, 2, 3, 4].map((item) => (
              <details className="landing__faq-item" key={item} open>
                <summary>{t(`public.faq${item}q`)}</summary>
                <p>{t(`public.faq${item}a`)}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing__footer">
        <div className="landing__footer-grid">
          <div className="landing__footer-brand">
            <Link to="/welcome" className="landing__brand">
              <span className="landing__brand-mark">T</span>
              <span>{t('common.appName')}</span>
            </Link>
            <p>{t('public.footerTagline')}</p>
            <span>{t('public.footerCopyright')}</span>
          </div>
          <div className="landing__footer-col">
            <h4>{t('public.footerSections')}</h4>
            <a href="#features">{t('public.featureTitle')}</a>
            <a href="#how">{t('public.howTitle')}</a>
            <a href="#routes">{t('public.directionsTitle')}</a>
            <a href="#faq">{t('public.faqTitle')}</a>
          </div>
          <div className="landing__footer-col">
            <h4>{t('public.footerContacts')}</h4>
            <a href="tel:+74950000000">+7 (918) 042-42-29</a>
            <a href="mailto:info@translogica.ru">info@translogica.ru</a>
            <span>{t('public.contactCity')}</span>
            <span>{t('public.contactHours')}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
