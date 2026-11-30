import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import Modal from '../components/Modal';
import DropdownSelect from '../components/DropdownSelect';
import ErrorMessage from '../components/ErrorMessage';
import SortableTh from '../components/SortableTh';
import { formatCurrency } from '../lib/format';
import { VEHICLE_TYPES, getVehicleTypeLabel } from '../lib/vehicle';

const PER_PAGE_OPTIONS = [10, 20, 50, 100];
const DEFAULT_PER_PAGE = 20;

function Pricing() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    vehicle_type: 'gazelle',
    base_rate: '',
    price_per_km: '',
    price_per_kg: '',
  });

  const search = searchParams.get('search') || '';
  const typeFilter = searchParams.get('type') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const perPageParam = Number(searchParams.get('per_page'));
  const perPage = PER_PAGE_OPTIONS.includes(perPageParam) ? perPageParam : DEFAULT_PER_PAGE;
  const sortBy = searchParams.get('sort_by') || 'id';
  const sortOrder = searchParams.get('sort_order') === 'asc' ? 'asc' : 'desc';

  const { data, isLoading, error } = useQuery({
    queryKey: ['pricing', { search, typeFilter, page, perPage, sortBy, sortOrder }],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: String(perPage),
        offset: String((page - 1) * perPage),
      });

      if (search) params.set('search', search);
      if (typeFilter) params.set('type', typeFilter);
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);

      return api.get(`/pricing/?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const pricing = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const createPricing = useMutation({
    mutationFn: (newPricing) => api.post('/pricing/', newPricing),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pricing'] });
      setIsModalOpen(false);
      setFormData({ vehicle_type: 'gazelle', base_rate: '', price_per_km: '', price_per_kg: '' });
    },
  });

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);

    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }

    next.delete('page');
    setSearchParams(next);
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);

    if (nextPage <= 1) {
      next.delete('page');
    } else {
      next.set('page', String(nextPage));
    }

    setSearchParams(next);
  };

  const handleSort = (field) => {
    const next = new URLSearchParams(searchParams);

    if (sortBy === field) {
      next.set('sort_order', sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      next.set('sort_by', field);
      next.set('sort_order', 'asc');
    }

    next.delete('page');
    setSearchParams(next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    createPricing.mutate({
      vehicle_type: formData.vehicle_type,
      base_rate: Number(formData.base_rate),
      price_per_km: Number(formData.price_per_km),
      price_per_kg: Number(formData.price_per_kg),
    });
  };

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  return (
    <>
      <div className="toolbar">
        <input
          className="input toolbar__search"
          type="search"
          placeholder={t('pricing.searchPlaceholder')}
          aria-label={t('pricing.searchPlaceholder')}
          value={search}
          onChange={(e) => updateFilter('search', e.target.value)}
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={VEHICLE_TYPES.map(type => ({
            value: type,
            label: t(`vehicleTypes.${type}`),
          }))}
          value={typeFilter}
          onChange={(value) => updateFilter('type', value)}
          placeholder={t('pricing.allTypes')}
          emptyLabel={t('pricing.allTypes')}
          ariaLabel={t('pricing.allTypes')}
          allowEmpty
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={PER_PAGE_OPTIONS.map(value => ({
            value: String(value),
            label: String(value),
          }))}
          value={String(perPage)}
          onChange={(value) => updateFilter('per_page', value)}
          placeholder={String(perPage)}
          ariaLabel={t('pricing.perPage')}
        />

        <div className="toolbar__spacer" />

        {user?.role === 'admin' && (
          <button className="btn btn--primary" onClick={() => setIsModalOpen(true)}>
            {t('pricing.add')}
          </button>
        )}
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <SortableTh label={t('pricing.table.vehicleType')} field="vehicleType" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('pricing.table.baseRate')} field="baseRate" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('pricing.table.perKm')} field="perKm" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('pricing.table.perKg')} field="perKg" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {pricing.length === 0 ? (
              <tr>
                <td colSpan="4" className="table__empty">{t('common.noData')}</td>
              </tr>
            ) : (
              pricing.map(rule => (
                <tr
                  key={rule.id}
                  onClick={() => navigate(`/pricing/${rule.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <td><strong>{getVehicleTypeLabel(t, rule.vehicle_type)}</strong></td>
                  <td>{formatCurrency(rule.base_rate, i18n.language, { maximumFractionDigits: 2 })}</td>
                  <td>{formatCurrency(rule.price_per_km, i18n.language, { maximumFractionDigits: 2 })}</td>
                  <td>{formatCurrency(rule.price_per_kg, i18n.language, { maximumFractionDigits: 2 })}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {total > 0 && (
          <div className="pagination">
            <span>
              {t('pricing.showing', {
                from: (page - 1) * perPage + 1,
                to: Math.min(page * perPage, total),
                total,
              })}
            </span>

            <div className="pagination__controls">
              <button
                type="button"
                className="pagination__btn"
                onClick={() => goToPage(page - 1)}
                disabled={page <= 1}
              >
                {t('pricing.prev')}
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(pageNumber => (
                <button
                  key={pageNumber}
                  type="button"
                  className={`pagination__btn${pageNumber === page ? ' is-active' : ''}`}
                  onClick={() => goToPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ))}

              <button
                type="button"
                className="pagination__btn"
                onClick={() => goToPage(page + 1)}
                disabled={page >= totalPages}
              >
                {t('pricing.next')}
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('pricing.modal.title')}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label">{t('pricing.modal.vehicleType')}</label>
            <select
              className="select"
              value={formData.vehicle_type}
              onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
            >
              {VEHICLE_TYPES.map((type) => (
                <option key={type} value={type}>{t(`vehicleTypes.${type}`)}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('pricing.modal.baseRate')}</label>
            <input
              className="input"
              type="number"
              required
              value={formData.base_rate}
              onChange={(e) => setFormData({ ...formData, base_rate: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('pricing.modal.perKm')}</label>
            <input
              className="input"
              type="number"
              step="0.01"
              required
              value={formData.price_per_km}
              onChange={(e) => setFormData({ ...formData, price_per_km: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('pricing.modal.perKg')}</label>
            <input
              className="input"
              type="number"
              step="0.01"
              required
              value={formData.price_per_kg}
              onChange={(e) => setFormData({ ...formData, price_per_kg: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn--secondary" onClick={() => setIsModalOpen(false)}>
              {t('pricing.modal.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={createPricing.isPending}>
              {createPricing.isPending ? t('pricing.modal.saving') : t('pricing.modal.create')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default Pricing;