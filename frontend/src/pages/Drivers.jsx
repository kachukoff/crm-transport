import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import DropdownSelect from '../components/DropdownSelect';
import ErrorMessage from '../components/ErrorMessage';
import SortableTh from '../components/SortableTh';
import { DRIVER_STATUSES, getDriverStatusBadge, getDriverStatusLabel } from '../lib/driverStatus';

const PER_PAGE_OPTIONS = [10, 20, 50, 100];
const DEFAULT_PER_PAGE = 20;

function Drivers() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ full_name: '', phone: '', license_number: '' });

  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const perPageParam = Number(searchParams.get('per_page'));
  const perPage = PER_PAGE_OPTIONS.includes(perPageParam) ? perPageParam : DEFAULT_PER_PAGE;
  const sortBy = searchParams.get('sort_by') || 'id';
  const sortOrder = searchParams.get('sort_order') === 'asc' ? 'asc' : 'desc';

  const { data, isLoading, error } = useQuery({
    queryKey: ['drivers', { search, statusFilter, page, perPage, sortBy, sortOrder }],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: String(perPage),
        offset: String((page - 1) * perPage),
      });

      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);

      return api.get(`/drivers/?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const drivers = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const createDriver = useMutation({
    mutationFn: (newDriver) => api.post('/drivers/', newDriver),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      setIsModalOpen(false);
      setFormData({ full_name: '', phone: '', license_number: '' });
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
    createDriver.mutate(formData);
  };

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  return (
    <>
      <div className="toolbar">
        <input
          className="input toolbar__search"
          type="search"
          placeholder={t('drivers.searchPlaceholder')}
          aria-label={t('drivers.searchPlaceholder')}
          value={search}
          onChange={(e) => updateFilter('search', e.target.value)}
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={DRIVER_STATUSES.map(status => ({
            value: status,
            label: t(`statuses.driver.${status}`),
          }))}
          value={statusFilter}
          onChange={(value) => updateFilter('status', value)}
          placeholder={t('drivers.allStatuses')}
          emptyLabel={t('drivers.allStatuses')}
          ariaLabel={t('drivers.allStatuses')}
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
          ariaLabel={t('drivers.perPage')}
        />

        <div className="toolbar__spacer" />

        {user?.role !== 'driver' && (
          <button className="btn btn--primary" onClick={() => setIsModalOpen(true)}>
            {t('drivers.add')}
          </button>
        )}
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <SortableTh label={t('drivers.table.name')} field="name" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('drivers.table.phone')} field="phone" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('drivers.table.license')} field="license" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('drivers.table.status')} field="status" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('drivers.table.vehicle')} field="vehicle" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {drivers.length === 0 ? (
              <tr>
                <td colSpan="5" className="table__empty">{t('common.noData')}</td>
              </tr>
            ) : (
              drivers.map(driver => (
                <tr
                  key={driver.id}
                  onClick={() => navigate(`/drivers/${driver.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <td><strong>{driver.full_name}</strong></td>
                  <td>{driver.phone || '—'}</td>
                  <td className="table__cell-muted">{driver.license_number || '—'}</td>
                  <td>
                    <span className={`badge ${getDriverStatusBadge(driver.status)}`}>
                      {getDriverStatusLabel(t, driver.status)}
                    </span>
                  </td>
                  <td className="table__cell-muted">{driver.vehicle_plate || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {total > 0 && (
          <div className="pagination">
            <span>
              {t('drivers.showing', {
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
                {t('drivers.prev')}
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
                {t('drivers.next')}
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('drivers.modal.title')}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label">{t('drivers.modal.name')}</label>
            <input
              className="input"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-group__label">{t('drivers.modal.phone')}</label>
            <input
              className="input"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-group__label">{t('drivers.modal.license')}</label>
            <input
              className="input"
              value={formData.license_number}
              onChange={(e) => setFormData({ ...formData, license_number: e.target.value })}
            />
          </div>
          <div className="form-group" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn--secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={createDriver.isPending}>
              {createDriver.isPending ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default Drivers;