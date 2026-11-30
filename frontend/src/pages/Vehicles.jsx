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
import { formatNumber } from '../lib/format';
import {
  VEHICLE_TYPES,
  VEHICLE_STATUSES,
  getVehicleStatusBadge,
  getVehicleStatusLabel,
  getVehicleTypeLabel,
} from '../lib/vehicle';
import { localizeVehicleBrand, localizeVehicleModel } from '../lib/vehicleNames';

const PER_PAGE_OPTIONS = [10, 20, 50, 100];
const DEFAULT_PER_PAGE = 20;

function Vehicles() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    plate_number: '',
    brand: '',
    model: '',
    vehicle_type: 'gazelle',
    capacity_kg: '',
  });

  const search = searchParams.get('search') || '';
  const typeFilter = searchParams.get('type') || '';
  const statusFilter = searchParams.get('status') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const perPageParam = Number(searchParams.get('per_page'));
  const perPage = PER_PAGE_OPTIONS.includes(perPageParam) ? perPageParam : DEFAULT_PER_PAGE;
  const sortBy = searchParams.get('sort_by') || 'id';
  const sortOrder = searchParams.get('sort_order') === 'asc' ? 'asc' : 'desc';

  const { data, isLoading, error } = useQuery({
    queryKey: ['vehicles', { search, typeFilter, statusFilter, page, perPage, sortBy, sortOrder }],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: String(perPage),
        offset: String((page - 1) * perPage),
      });

      if (search) params.set('search', search);
      if (typeFilter) params.set('type', typeFilter);
      if (statusFilter) params.set('status', statusFilter);
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);

      return api.get(`/vehicles/?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const vehicles = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const createVehicle = useMutation({
    mutationFn: (newVehicle) => api.post('/vehicles/', newVehicle),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setIsModalOpen(false);
      setFormData({ plate_number: '', brand: '', model: '', vehicle_type: 'gazelle', capacity_kg: '' });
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
    const cleanData = Object.fromEntries(
      Object.entries(formData).filter(([_, value]) => value !== '')
    );
    if (cleanData.capacity_kg) {
      cleanData.capacity_kg = Number(cleanData.capacity_kg);
    }
    createVehicle.mutate(cleanData);
  };

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  return (
    <>
      <div className="toolbar">
        <input
          className="input toolbar__search"
          type="search"
          placeholder={t('vehicles.searchPlaceholder')}
          aria-label={t('vehicles.searchPlaceholder')}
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
          placeholder={t('vehicles.allTypes')}
          emptyLabel={t('vehicles.allTypes')}
          ariaLabel={t('vehicles.allTypes')}
          allowEmpty
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={VEHICLE_STATUSES.map(status => ({
            value: status,
            label: t(`statuses.vehicle.${status}`),
          }))}
          value={statusFilter}
          onChange={(value) => updateFilter('status', value)}
          placeholder={t('vehicles.allStatuses')}
          emptyLabel={t('vehicles.allStatuses')}
          ariaLabel={t('vehicles.allStatuses')}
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
          ariaLabel={t('vehicles.perPage')}
        />

        <div className="toolbar__spacer" />

        {user?.role !== 'driver' && (
          <button className="btn btn--primary" onClick={() => setIsModalOpen(true)}>
            {t('vehicles.add')}
          </button>
        )}
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <SortableTh label={t('vehicles.table.plate')} field="plate" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('vehicles.table.brandModel')} field="brand" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('vehicles.table.type')} field="type" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('vehicles.table.capacity')} field="capacity" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('vehicles.table.status')} field="status" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 ? (
              <tr>
                <td colSpan="5" className="table__empty">{t('common.noData')}</td>
              </tr>
            ) : (
              vehicles.map(vehicle => (
                <tr
                  key={vehicle.id}
                  onClick={() => navigate(`/vehicles/${vehicle.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <td><strong>{vehicle.plate_number}</strong></td>
                  <td>
                    {localizeVehicleBrand(vehicle.brand, i18n.language)}{' '}
                    {localizeVehicleModel(vehicle.model, i18n.language)}
                  </td>
                  <td className="table__cell-muted">{getVehicleTypeLabel(t, vehicle.vehicle_type)}</td>
                  <td>{vehicle.capacity_kg ? t('vehicles.capacityValue', { value: formatNumber(vehicle.capacity_kg, i18n.language) }) : '—'}</td>
                  <td>
                    <span className={`badge ${getVehicleStatusBadge(vehicle.status)}`}>
                      {getVehicleStatusLabel(t, vehicle.status)}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {total > 0 && (
          <div className="pagination">
            <span>
              {t('vehicles.showing', {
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
                {t('vehicles.prev')}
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
                {t('vehicles.next')}
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('vehicles.modal.title')}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label">{t('vehicles.modal.plate')}</label>
            <input
              className="input"
              required
              placeholder={t('vehicles.modal.platePlaceholder')}
              value={formData.plate_number}
              onChange={(e) => setFormData({ ...formData, plate_number: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('vehicles.modal.brand')}</label>
            <input
              className="input"
              placeholder={t('vehicles.modal.brandPlaceholder')}
              value={formData.brand}
              onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('vehicles.modal.model')}</label>
            <input
              className="input"
              placeholder={t('vehicles.modal.modelPlaceholder')}
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('vehicles.modal.type')}</label>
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
            <label className="form-group__label">{t('vehicles.modal.capacity')}</label>
            <input
              className="input"
              type="number"
              placeholder={t('vehicles.modal.capacityPlaceholder')}
              value={formData.capacity_kg}
              onChange={(e) => setFormData({ ...formData, capacity_kg: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn--secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={createVehicle.isPending}>
              {createVehicle.isPending ? t('common.saving') : t('common.create')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default Vehicles;