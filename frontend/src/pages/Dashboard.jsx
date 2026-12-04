import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ErrorMessage from '../components/ErrorMessage';
import DriverDashboard from '../components/DriverDashboard';
import RouteCell from '../components/RouteCell';
import { formatCurrency, formatDate } from '../lib/format';
import {
  ORDER_STATUSES,
  getOrderStatusBadge,
  getOrderStatusLabel,
} from '../lib/orderStatus';

function Dashboard() {
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [summary, setSummary] = useState({
    active_orders: 0,
    available_vehicles: 0,
    active_drivers: 0,
    new_orders: 0,
    revenue_month: 0,
    revenue_today: 0,
    completed_month: 0,
    cancelled_month: 0,
    status_counts: {},
    weekly: [],
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dashboard-snap');

    return () => root.classList.remove('dashboard-snap');
  }, []);

  useEffect(() => {
    if (user?.role === 'driver') {
      setLoading(false);
      return;
    }

    Promise.all([
      api.get('/dashboard/summary'),
      api.get('/orders/?limit=8'),
    ]).then(([summaryData, ordersData]) => {
      setSummary({
        ...summaryData,
        status_counts: summaryData.status_counts || {},
        weekly: summaryData.weekly || [],
      });
      setRecentOrders(ordersData.items || []);
      setLoading(false);
    }).catch((err) => {
      setError(err.message);
      setLoading(false);
    });
  }, [user]);

  if (loading) return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  if (error) return <ErrorMessage message={error.message} />;

  if (user?.role === 'driver') {
    return <DriverDashboard />;
  }

  const maxDailyOrders = Math.max(
    ...summary.weekly.map((day) => day.orders),
    1
  );

  const totalStatuses = ORDER_STATUSES.reduce(
    (sum, status) => sum + (summary.status_counts[status] || 0),
    0
  );

  return (
    <>
      <div className="cards-grid">
        <div className="card card--metric card--accent-primary">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
          </div>
          <div className="card__value">{summary.active_orders}</div>
          <div className="card__label">{t('dashboard.metrics.activeOrders')}</div>
        </div>

        <div className="card card--metric card--accent-success">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 3h15v13H1z" />
              <path d="M16 8h4l3 3v5h-7V8z" />
              <circle cx="5.5" cy="18.5" r="2.5" />
              <circle cx="18.5" cy="18.5" r="2.5" />
            </svg>
          </div>
          <div className="card__value">{summary.available_vehicles}</div>
          <div className="card__label">{t('dashboard.metrics.availableVehicles')}</div>
        </div>

        <div className="card card--metric card--accent-warning">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="8" r="4" />
              <path d="M6 21v-2a4 4 0 014-4h4a4 4 0 014 4v2" />
            </svg>
          </div>
          <div className="card__value">{summary.active_drivers}</div>
          <div className="card__label">{t('dashboard.metrics.activeDrivers')}</div>
        </div>

        <div className="card card--metric card--accent-info">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
          </div>
          <div className="card__value">{summary.new_orders}</div>
          <div className="card__label">{t('dashboard.metrics.newOrders')}</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card dashboard-chart-card">
          <div className="card__header">
            <div>
              <h3 className="card__title">{t('dashboard.weeklyTitle')}</h3>
              <p className="card__subtitle">{t('dashboard.weeklySubtitle')}</p>
            </div>
            <div className="chart-total">
              {summary.weekly.reduce((sum, day) => sum + day.orders, 0)}
            </div>
          </div>

          <div className="chart chart--admin">
            <div className="chart__grid-lines" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>

            {summary.weekly.map((day) => {
              const height = Math.max(
                (day.orders / maxDailyOrders) * 100,
                4
              );

              return (
                <div className="chart__item" key={day.date}>
                  <div className="chart__value">
                    {day.orders || ''}
                  </div>
                  <div className="chart__track">
                    <div
                      className="chart__bar"
                      style={{ height: `${height}%` }}
                      title={`${formatDate(day.date, i18n.language)}: ${day.orders}`}
                    />
                  </div>
                  <div className="chart__label">
                    {formatDate(day.date, i18n.language)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

          <div className="card dashboard-finance-card">
            <div className="card__header">
              <h3 className="card__title">{t('dashboard.financeTitle')}</h3>
            </div>

            <div className="dashboard-finance">
              <div className="dashboard-finance__row">
                <span>{t('dashboard.revenueMonth')}</span>
                <strong>{formatCurrency(summary.revenue_month, i18n.language)}</strong>
              </div>
              <div className="dashboard-finance__row">
                <span>{t('dashboard.revenueToday')}</span>
                <strong>{formatCurrency(summary.revenue_today, i18n.language)}</strong>
              </div>
              <div className="dashboard-finance__row">
                <span>{t('dashboard.completedMonth')}</span>
                <strong>{summary.completed_month}</strong>
              </div>
              <div className="dashboard-finance__row">
                <span>{t('dashboard.cancelledMonth')}</span>
                <strong>{summary.cancelled_month}</strong>
              </div>
            </div>
          </div>

          <div className="card dashboard-status-card">
            <div className="card__header">
              <div>
                <h3 className="card__title">{t('dashboard.statusTitle')}</h3>
                <p className="card__subtitle">{t('dashboard.statusSubtitle')}</p>
              </div>
            </div>

            <div className="dashboard-status">
              {ORDER_STATUSES.map((status) => {
                const count = summary.status_counts[status] || 0;
                const percent = totalStatuses
                  ? (count / totalStatuses) * 100
                  : 0;

                return (
                  <div className="dashboard-status__item" key={status}>
                    <div className="dashboard-status__head">
                      <span className={`badge ${getOrderStatusBadge(status)}`}>
                        {getOrderStatusLabel(t, status)}
                      </span>
                      <strong>{count}</strong>
                    </div>
                    <div className="dashboard-status__bar">
                      <span style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card__header" style={{ padding: '20px 24px', marginBottom: 0, borderBottom: '1px solid var(--color-border)' }}>
          <div>
            <h3 className="card__title">{t('dashboard.recentOrders')}</h3>
            <p className="card__subtitle">{t('dashboard.recentSubtitle')}</p>
          </div>
          <a href="/orders" className="btn btn--ghost btn--secondary">
            {t('dashboard.allOrders')}
          </a>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <th>{t('dashboard.table.number')}</th>
                <th>{t('dashboard.table.client')}</th>
                <th>{t('dashboard.table.route')}</th>
                <th>{t('dashboard.table.status')}</th>
                <th>{t('dashboard.table.price')}</th>
                <th>{t('dashboard.table.date')}</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="table__empty">{t('common.noData')}</td>
                </tr>
              ) : (
                recentOrders.map(order => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>
                    <td>{order.client?.name || '—'}</td>
                    <td><RouteCell route={order.route} /></td>
                    <td>
                      <span className={`badge ${getOrderStatusBadge(order.status)}`}>
                        {getOrderStatusLabel(t, order.status)}
                      </span>
                    </td>
                    <td>{order.price != null ? formatCurrency(order.price, i18n.language) : '—'}</td>
                    <td className="table__cell-muted">
                      {formatDate(order.created_at, i18n.language)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default Dashboard;
