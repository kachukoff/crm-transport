import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../components/ToastContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import DropdownSelect from '../components/DropdownSelect';
import ErrorMessage from '../components/ErrorMessage';
import SortableTh from '../components/SortableTh';

const PER_PAGE_OPTIONS = [10, 20, 50, 100];
const DEFAULT_PER_PAGE = 20;

function Users() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    password: '',
    role: 'manager',
  });

  const search = searchParams.get('search') || '';
  const roleFilter = searchParams.get('role') || '';
  const activeFilter = searchParams.get('active') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const perPageParam = Number(searchParams.get('per_page'));
  const perPage = PER_PAGE_OPTIONS.includes(perPageParam) ? perPageParam : DEFAULT_PER_PAGE;
  const sortBy = searchParams.get('sort_by') || 'id';
  const sortOrder = searchParams.get('sort_order') === 'asc' ? 'asc' : 'desc';

  const { data, isLoading, error } = useQuery({
    queryKey: ['users', { search, roleFilter, activeFilter, page, perPage, sortBy, sortOrder }],
    queryFn: () => {
      const params = new URLSearchParams({
        limit: String(perPage),
        offset: String((page - 1) * perPage),
      });

      if (search) params.set('search', search);
      if (roleFilter) params.set('role', roleFilter);
      if (activeFilter) params.set('is_active', activeFilter);
      params.set('sort_by', sortBy);
      params.set('sort_order', sortOrder);

      return api.get(`/users/?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const users = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const createUser = useMutation({
    mutationFn: (newUser) => api.post('/users/', newUser),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('users.created'));
      setIsModalOpen(false);
      setFormData({ email: '', full_name: '', password: '', role: 'manager' });
    },
    onError: (error) => {
      toast.error(t('users.createError', { message: error.message }));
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
    createUser.mutate(formData);
  };

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  return (
    <>
      <div className="toolbar">
        <input
          className="input toolbar__search"
          type="search"
          placeholder={t('users.searchPlaceholder')}
          aria-label={t('users.searchPlaceholder')}
          value={search}
          onChange={(e) => updateFilter('search', e.target.value)}
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={[
            { value: 'admin', label: t('roles.admin') },
            { value: 'manager', label: t('roles.manager') },
            { value: 'driver', label: t('roles.driver') },
          ]}
          value={roleFilter}
          onChange={(value) => updateFilter('role', value)}
          placeholder={t('users.allRoles')}
          emptyLabel={t('users.allRoles')}
          ariaLabel={t('users.allRoles')}
          allowEmpty
        />

        <DropdownSelect
          className="driver-select--auto"
          compact
          options={[
            { value: 'true', label: t('statuses.user.active') },
            { value: 'false', label: t('statuses.user.blocked') },
          ]}
          value={activeFilter}
          onChange={(value) => updateFilter('active', value)}
          placeholder={t('users.allStatuses')}
          emptyLabel={t('users.allStatuses')}
          ariaLabel={t('users.allStatuses')}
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
          ariaLabel={t('users.perPage')}
        />

        <div className="toolbar__spacer" />

        {user?.role === 'admin' && (
          <button className="btn btn--primary" onClick={() => setIsModalOpen(true)}>
            {t('users.add')}
          </button>
        )}
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <SortableTh label={t('users.table.name')} field="name" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('users.table.email')} field="email" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('users.table.role')} field="role" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              <SortableTh label={t('users.table.status')} field="status" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="4" className="table__empty">{t('common.noData')}</td>
              </tr>
            ) : (
              users.map(u => (
                <tr
                  key={u.id}
                  onClick={() => navigate(`/users/${u.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <td><strong>{u.full_name}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge--danger' :
                      u.role === 'manager' ? 'badge--primary' : 'badge--info'
                      }`}>
                      {t(`roles.${u.role}`, { defaultValue: u.role })}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${!u.is_approved ? 'badge--neutral' : u.is_active ? 'badge--success' : 'badge--danger'}`}>
                      {!u.is_approved
                        ? t('statuses.user.pending')
                        : u.is_active
                          ? t('statuses.user.active')
                          : t('statuses.user.blocked')}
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
              {t('users.showing', {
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
                {t('users.prev')}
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
                {t('users.next')}
              </button>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('users.modal.title')}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label">{t('users.modal.name')}</label>
            <input
              className="input"
              required
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-group__label">{t('users.modal.email')}</label>
            <input
              className="input"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-group__label">{t('users.modal.password')}</label>
            <input
              className="input"
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-group__label">{t('users.modal.role')}</label>
            <select
              className="select"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            >
              <option value="manager">{t('roles.manager')}</option>
              <option value="admin">{t('roles.admin')}</option>
              <option value="driver">{t('roles.driver')}</option>
            </select>
          </div>
          <div className="form-group" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn--secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={createUser.isPending}>
              {createUser.isPending ? t('common.saving') : t('common.create')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default Users;