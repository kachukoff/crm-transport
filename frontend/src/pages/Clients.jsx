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

const PER_PAGE_OPTIONS = [10, 20, 50, 100];
const DEFAULT_PER_PAGE = 20;

function Clients() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    type: 'legal',
    inn: '',
    contact_person: '',
    phone: '',
    email: '',
  });

  const search = searchParams.get('search') || '';
  const typeFilter = searchParams.get('type') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const perPageParam = Number(searchParams.get('per_page'));
  const perPage = PER_PAGE_OPTIONS.includes(perPageParam) ? perPageParam : DEFAULT_PER_PAGE;
  const sortBy = searchParams.get('sort_by') || 'id';
  const sortOrder = searchParams.get('sort_order') === 'asc' ? 'asc' : 'desc';

  const { data, isLoading, error } = useQuery({
    queryKey: ['clients', { search, typeFilter, page, perPage, sortBy, sortOrder }],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: String(perPage),
        offset: String((page - 1) * perPage),
      });

      if (search) params.set('search', search);
      if (typeFilter) params.set('type', typeFilter);
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);

      return api.get(`/clients/?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const clients = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const createClient = useMutation({
    mutationFn: (newClient) => api.post('/clients/', newClient),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setIsModalOpen(false);
      setFormData({ name: '', type: 'legal', inn: '', contact_person: '', phone: '', email: '' });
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
    createClient.mutate(cleanData);
  };

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  return (
    <>
      <div className="toolbar">
        <input
          className="input toolbar__search"
          type="search"
          placeholder={t('clients.searchPlaceholder')}
          aria-label={t('clients.searchPlaceholder')}
          value={search}
          onChange={(e) => updateFilter('search', e.target.value)}
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={[
            { value: 'legal', label: t('clients.legalPlural') },
            { value: 'individual', label: t('clients.individualPlural') },
          ]}
          value={typeFilter}
          onChange={(value) => updateFilter('type', value)}
          placeholder={t('clients.allTypes')}
          emptyLabel={t('clients.allTypes')}
          ariaLabel={t('clients.allTypes')}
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
          ariaLabel={t('clients.perPage')}
        />

        <div className="toolbar__spacer" />

        {user?.role !== 'driver' && (
          <button className="btn btn--primary" onClick={() => setIsModalOpen(true)}>
            {t('clients.add')}
          </button>
        )}
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <SortableTh label={t('clients.table.name')} field="name" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('clients.table.type')} field="type" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('clients.table.inn')} field="inn" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('clients.table.contact')} field="contact" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('clients.table.phone')} field="phone" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {clients.length === 0 ? (
              <tr>
                <td colSpan="5" className="table__empty">{t('common.noData')}</td>
              </tr>
            ) : (
              clients.map(client => (
                <tr
                  key={client.id}
                  onClick={() => navigate(`/clients/${client.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <td><strong>{client.name}</strong></td>
                  <td>
                    <span className={`badge ${client.type === 'legal' ? 'badge--primary' : 'badge--info'}`}>
                      {client.type === 'legal' ? t('clientTypes.legalShort') : t('clientTypes.individualShort')}
                    </span>
                  </td>
                  <td className="table__cell-muted">{client.inn || '—'}</td>
                  <td>{client.contact_person || '—'}</td>
                  <td>{client.phone || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {total > 0 && (
          <div className="pagination">
            <span>
              {t('clients.showing', {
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
                {t('clients.prev')}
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
                {t('clients.next')}
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('clients.modal.title')}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label">{t('clients.modal.type')}</label>
            <select
              className="select"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            >
              <option value="legal">{t('clientTypes.legal')}</option>
              <option value="individual">{t('clientTypes.individual')}</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('clients.modal.name')}</label>
            <input
              className="input"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('clients.modal.inn')}</label>
            <input
              className="input"
              value={formData.inn}
              onChange={(e) => setFormData({ ...formData, inn: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('clients.modal.contact')}</label>
            <input
              className="input"
              value={formData.contact_person}
              onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('clients.modal.phone')}</label>
            <input
              className="input"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label">{t('clients.modal.email')}</label>
            <input
              className="input"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn--secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={createClient.isPending}>
              {createClient.isPending ? t('common.saving') : t('common.create')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default Clients;