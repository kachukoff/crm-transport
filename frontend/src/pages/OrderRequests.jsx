import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useToast } from '../components/ToastContext';
import ErrorMessage from '../components/ErrorMessage';
import DropdownSelect from '../components/DropdownSelect';

const STATUSES = ['new', 'processed', 'rejected'];

export default function OrderRequests() {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['order-requests', statusFilter],
    queryFn: () => api.get(`/order-requests/?limit=100${statusFilter ? `&status=${statusFilter}` : ''}`),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/order-requests/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-requests'] });
      toast.success(t('requests.updated'));
    },
    onError: (err) => toast.error(t('requests.updateError', { message: err.message })),
  });

  const convertRequest = useMutation({
    mutationFn: (id) => api.post(`/order-requests/${id}/convert`),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['order-requests'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success(t('requests.converted'));
      navigate(`/orders/${data.order_id}`);
    },
    onError: (err) => toast.error(t('requests.convertError', { message: err.message })),
  });

  const requests = data?.items ?? [];

  if (isLoading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  return (  
    <>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">{t('requests.title')}</h2>
          <p className="page-header__subtitle">{t('requests.subtitle')}</p>
        </div>
      </div>

      <div className="toolbar">
        <DropdownSelect
          className="driver-select--auto"
          compact
          options={STATUSES.map((status) => ({
            value: status,
            label: t(`requests.statuses.${status}`),
          }))}
          value={statusFilter}
          onChange={setStatusFilter}
          placeholder={t('requests.allStatuses')}
          emptyLabel={t('requests.allStatuses')}
          ariaLabel={t('requests.allStatuses')}
          allowEmpty
        />
      </div>

      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>№</th>
              <th>{t('requests.table.contact')}</th>
              <th>{t('requests.table.route')}</th>
              <th>{t('requests.table.cargo')}</th>
              <th>{t('requests.table.status')}</th>
              <th>{t('requests.table.created')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr><td colSpan="7" className="table__empty">{t('common.noData')}</td></tr>
            ) : (
              requests.map((request) => (
                <tr key={request.id}>
                  <td>#{request.id}</td>
                  <td>
                    <strong>{request.name}</strong>
                    <div className="table__cell-muted">{request.phone}{request.email ? ` · ${request.email}` : ''}</div>
                  </td>
                  <td>
                    <div>{request.from_address}</div>
                    <div className="table__cell-muted">{request.to_address}</div>
                  </td>
                  <td>
                    <div>{request.cargo_name || '—'}</div>
                    <div className="table__cell-muted">{request.weight_kg ? `${request.weight_kg} кг` : ''}</div>
                  </td>
                  <td>
                    <span className={`badge ${request.status === 'new' ? 'badge--info' : request.status === 'processed' ? 'badge--success' : 'badge--danger'}`}>
                      {t(`requests.statuses.${request.status}`)}
                    </span>
                  </td>
                  <td className="table__cell-muted">{new Date(request.created_at).toLocaleDateString()}</td>
                  <td>
                    {request.status === 'new' && (
                      <div className="requests-actions">
                        <button type="button" className="btn btn--primary btn--sm" onClick={() => convertRequest.mutate(request.id)}>
                          {t('requests.convert')}
                        </button>
                        <button type="button" className="btn btn--danger btn--sm" onClick={() => updateStatus.mutate({ id: request.id, status: 'rejected' })}>
                          {t('requests.reject')}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
