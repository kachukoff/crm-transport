import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../components/ToastContext';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import Modal from '../components/Modal';
import ErrorMessage from '../components/ErrorMessage';

function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const toast = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { data: user, isLoading, error } = useQuery({
    queryKey: ['user', id],
    queryFn: () => api.get(`/users/${id}`),
  });

  const [formData, setFormData] = useState({
    full_name: '',
    role: 'manager',
    is_active: true,
    is_approved: false,
  });

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        role: user.role || 'manager',
        is_active: user.is_active !== undefined ? user.is_active : true,
        is_approved: user.is_approved !== undefined ? user.is_approved : true,
      });
    }
  }, [user]);

  const updateUser = useMutation({
    mutationFn: (data) => api.patch(`/users/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', id] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsModalOpen(false);
    },
  });

  const deleteUser = useMutation({
    mutationFn: () => api.delete(`/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(t('userDetail.deleted'));
      navigate('/users');
    },
    onError: (error) => {
      toast.error(t('userDetail.deleteError', { message: error.message }));
    },
  });

  const handleDelete = () => {
    if (window.confirm(t('userDetail.deleteConfirm'))) {
      deleteUser.mutate();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateUser.mutate(formData);
  };

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;
  if (!user) return <div style={{ padding: '20px' }}>{t('userDetail.notFound')}</div>;

  return (
    <>
      <div className="page-header">
        <div>
          <button className="btn btn--ghost btn--sm" onClick={() => navigate('/users')} style={{ marginBottom: '10px' }}>
            {t('userDetail.back')}
          </button>
          <h2 className="page-header__title">{user.full_name}</h2>
          <p className="page-header__subtitle">{user.email}</p>
        </div>
        <div className="page-header__actions" style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn--primary" onClick={() => setIsModalOpen(true)}>
            {t('userDetail.edit')}
          </button>
          <button className="btn btn--danger" onClick={handleDelete}>
            {t('userDetail.delete')}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="profile__info">
          <div className="profile__row">
            <div className="profile__label">{t('userDetail.role')}</div>
            <div className="profile__value">
              <span className={`badge ${user.role === 'admin' ? 'badge--danger' :
                user.role === 'manager' ? 'badge--primary' : 'badge--info'
                }`}>
                {t(`roles.${user.role}`, { defaultValue: user.role })}
              </span>
            </div>
          </div>
          <div className="profile__row">
            <div className="profile__label">{t('userDetail.status')}</div>
            <div className="profile__value">
              <span className={`badge ${!user.is_approved ? 'badge--neutral' : user.is_active ? 'badge--success' : 'badge--danger'}`}>
                {!user.is_approved
                  ? t('statuses.user.pending')
                  : user.is_active
                    ? t('statuses.user.active')
                    : t('statuses.user.blocked')}
              </span>
            </div>
          </div>
          <div className="profile__row">
            <div className="profile__label">{t('userDetail.lastLogin')}</div>
            <div className="profile__value">—</div>
          </div>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={t('userDetail.modalTitle')}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-group__label">{t('userDetail.name')}</label>
            <input className="input" required value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-group__label">{t('userDetail.role')}</label>
            <select className="select" value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}>
              <option value="admin">{t('roles.admin')}</option>
              <option value="manager">{t('roles.manager')}</option>
              <option value="driver">{t('roles.driver')}</option>
            </select>
          </div>
          <div className="form-group">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={formData.is_approved}
                onChange={(e) => setFormData({ ...formData, is_approved: e.target.checked })}
              />
              {t('userDetail.approved')}
            </label>
          </div>
          <div className="form-group">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              />
              {t('userDetail.active')}
            </label>
          </div>
          <div className="form-group" style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
            <button type="button" className="btn btn--secondary" onClick={() => setIsModalOpen(false)}>
              {t('common.cancel')}
            </button>
            <button type="submit" className="btn btn--primary" disabled={updateUser.isPending}>
              {updateUser.isPending ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export default UserDetail;