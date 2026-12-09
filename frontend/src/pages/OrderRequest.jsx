import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';

const initialForm = {
  name: '',
  phone: '',
  email: '',
  from_address: '',
  to_address: '',
  cargo_name: '',
  weight_kg: '',
  comment: '',
};

export default function OrderRequest() {
  const { t } = useTranslation();
  const [formData, setFormData] = useState(initialForm);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [consent, setConsent] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (formData.from_address.trim().toLowerCase() === formData.to_address.trim().toLowerCase()) {
      setError(t('request.sameAddress'));
      return;
    }

    if (!consent) {
      setError(t('request.consentRequired'));
      return;
    }

    setIsSubmitting(true);

    try {
      await api.post('/public/requests', {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || null,
        from_address: formData.from_address.trim(),
        to_address: formData.to_address.trim(),
        cargo_name: formData.cargo_name.trim() || null,
        weight_kg: formData.weight_kg ? Number(formData.weight_kg) : null,
        comment: formData.comment.trim() || null,
      });
      setIsSuccess(true);
      setFormData(initialForm);
      setConsent(false);
    } catch (err) {
      setError(err.message || t('request.error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="public-page">
        <div className="public-card public-card--result">
          <div className="public-result__icon">✓</div>
          <h1>{t('request.successTitle')}</h1>
          <p>{t('request.successText')}</p>
          <div className="public-result__actions">
            <button type="button" className="btn btn--secondary" onClick={() => setIsSuccess(false)}>
              {t('request.another')}
            </button>
            <Link to="/welcome" className="btn btn--primary">
              {t('request.toHome')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="public-page">
      <div className="public-card">
        <Link to="/welcome" className="btn btn--ghost btn--secondary public-card__back">← {t('request.back')}</Link>
        <h1>{t('request.title')}</h1>
        <p className="public-card__subtitle">{t('request.subtitle')}</p>

        <form className="public-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label" htmlFor="name">{t('request.name')}</label>
            <input id="name" name="name" className="input" required minLength="2" value={formData.name} onChange={handleChange} />
          </div>

          <div className="public-form__row">
            <div className="form-group">
              <label className="form-group__label" htmlFor="phone">{t('request.phone')}</label>
              <input id="phone" name="phone" className="input" required minLength="5" value={formData.phone} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-group__label" htmlFor="email">{t('request.email')}</label>
              <input id="email" name="email" className="input" type="email" value={formData.email} onChange={handleChange} />
            </div>
          </div>

          <div className="public-form__row">
            <div className="form-group">
              <label className="form-group__label" htmlFor="from_address">{t('request.from')}</label>
              <input id="from_address" name="from_address" className="input" required minLength="2" value={formData.from_address} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-group__label" htmlFor="to_address">{t('request.to')}</label>
              <input id="to_address" name="to_address" className="input" required minLength="2" value={formData.to_address} onChange={handleChange} />
            </div>
          </div>

          <div className="public-form__row">
            <div className="form-group">
              <label className="form-group__label" htmlFor="cargo_name">{t('request.cargo')}</label>
              <input id="cargo_name" name="cargo_name" className="input" value={formData.cargo_name} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-group__label" htmlFor="weight_kg">{t('request.weight')}</label>
              <input id="weight_kg" name="weight_kg" className="input" type="number" min="1" value={formData.weight_kg} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="comment">{t('request.comment')}</label>
            <textarea id="comment" name="comment" className="textarea" value={formData.comment} onChange={handleChange} />
          </div>

          <label className="public-form__consent">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => {
                setConsent(event.target.checked);
                setError('');
              }}
            />
            <span>{t('request.consent')}</span>
          </label>

          {error && <div className="public-form__error">{error}</div>}

          <button
            type="submit"
            className="btn btn--primary btn--lg btn--block"
            disabled={isSubmitting || !consent}
          >
            {isSubmitting ? t('request.sending') : t('request.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
