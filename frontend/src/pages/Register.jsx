import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';

export default function Register() {
  const { t, i18n } = useTranslation();
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
  });
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (formData.password !== formData.confirm_password) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    if (!/[A-Za-zА-Яа-я]/.test(formData.password) || !/\d/.test(formData.password)) {
      setError(t('auth.passwordRule'));
      return;
    }

    setIsSubmitting(true);

    try {
      await api.post('/auth/register', {
        full_name: formData.full_name.trim(),
        email: formData.email.trim(),
        password: formData.password,
      });
      setIsRegistered(true);
    } catch (err) {
      const isEnglish = (i18n.resolvedLanguage || i18n.language || 'ru').startsWith('en');
      setError(isEnglish ? t('auth.registerError') : err.message || t('auth.registerError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isRegistered) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-card__logo">
            <span className="login-card__logo-mark">T</span>
            <span>{t('common.appName')}</span>
          </div>

          <h1 className="login-card__title">{t('auth.registerPendingTitle')}</h1>
          <p className="login-card__subtitle">{t('auth.registerPendingText')}</p>

          <Link to="/login" className="btn btn--primary btn--lg btn--block">
            {t('auth.loginLink')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-card__logo">
          <span className="login-card__logo-mark">T</span>
          <span>{t('common.appName')}</span>
        </div>

        <h1 className="login-card__title">{t('auth.registerTitle')}</h1>
        <p className="login-card__subtitle">{t('auth.registerSubtitle')}</p>

        <form className="login-card__form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label" htmlFor="full_name">{t('auth.fullName')}</label>
            <input
              className="input"
              id="full_name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              required
              minLength="2"
            />
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="email">{t('auth.email')}</label>
            <input
              className="input"
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="password">{t('auth.password')}</label>
            <input
              className="input"
              type="password"
              id="password"
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength="8"
            />
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="confirm_password">
              {t('auth.confirmPassword')}
            </label>
            <input
              className="input"
              type="password"
              id="confirm_password"
              name="confirm_password"
              autoComplete="new-password"
              value={formData.confirm_password}
              onChange={handleChange}
              required
              minLength="8"
            />
          </div>

          {error && <div style={{ color: 'red', fontSize: '14px', marginBottom: '10px' }}>{error}</div>}

          <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={isSubmitting}>
            {isSubmitting ? t('auth.registering') : t('auth.registerSubmit')}
          </button>
        </form>

        <div className="login-card__footer">
          {t('auth.hasAccount')} <Link to="/login">{t('auth.loginLink')}</Link>
        </div>
      </div>
    </div>
  );
}