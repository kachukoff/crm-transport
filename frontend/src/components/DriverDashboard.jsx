import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import ErrorMessage from './ErrorMessage';
import SortableTh from './SortableTh';
import { formatCurrency, formatDate } from '../lib/format';
import { getDriverStatusBadge, getDriverStatusLabel } from '../lib/driverStatus';
import {
  getOrderStatusBadge,
  getOrderStatusLabel,
} from '../lib/orderStatus';

function DriverDashboard() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');

  const { data, isLoading, error } = useQuery({
    queryKey: ['driver-dashboard'],
    queryFn: () => api.get('/dashboard/driver'),
  });

  if (isLoading) {
    return <div style={{ padding: '20px' }}>{t('common.loading')}</div>;
  }

  if (error) {
    return <ErrorMessage message={error.message} />;
  }

  const { driver, stats, weekly, recent_orders: recentOrders } = data;

  const hasWeeklyEarnings = weekly.some((day) => day.earnings > 0);
  const weeklyEarnings = weekly.reduce(
    (sum, day) => sum + day.earnings,
    0
  );

  const maxEarnings = Math.max(
    ...weekly.map((day) => day.earnings),
    1
  );

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const sortedOrders = [...recentOrders].sort((a, b) => {
    let left;
    let right;

    switch (sortBy) {
      case 'id':
        left = a.id;
        right = b.id;
        break;
      case 'route':
        left = a.route?.from_address || '';
        right = b.route?.from_address || '';
        break;
      case 'status':
        left = a.status;
        right = b.status;
        break;
      case 'price':
        left = a.price ?? 0;
        right = b.price ?? 0;
        break;
      case 'date':
      default:
        left = new Date(a.created_at).getTime();
        right = new Date(b.created_at).getTime();
        break;
    }

    if (left < right) return sortOrder === 'asc' ? -1 : 1;
    if (left > right) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h2 className="page-header__title">{t('dashboard.title')}</h2>
          <p className="page-header__subtitle">
            {t('dashboard.welcome', { name: driver.full_name })}
          </p>
        </div>

        <div className="driver-dashboard__meta">
          <span className={`badge ${getDriverStatusBadge(driver.status)}`}>
            {getDriverStatusLabel(t, driver.status)}
          </span>
          {driver.vehicle_plate && (
            <span className="badge badge--neutral">
              {driver.vehicle_plate}
            </span>
          )}
        </div>
      </div>

      <div className="cards-grid">
        <div className="card card--metric card--accent-primary">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
            </svg>
          </div>
          <div className="card__value">{stats.active_orders}</div>
          <div className="card__label">
            {t('dashboard.driverDashboard.active')}
          </div>
        </div>

        <div className="card card--metric card--accent-success">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M8 12l3 3 5-6" />
            </svg>
          </div>
          <div className="card__value">{stats.completed_orders}</div>
          <div className="card__label">
            {t('dashboard.driverDashboard.completed')}
          </div>
        </div>

        <div className="card card--metric card--accent-warning">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="6" width="18" height="13" rx="2" />
              <path d="M3 10h18" />
              <path d="M7 15h3" />
            </svg>
          </div>
          <div className="card__value">
            {formatCurrency(stats.earnings, i18n.language)}
          </div>
          <div className="card__label">
            {t('dashboard.driverDashboard.earnings')}
          </div>
        </div>

        <div className="card card--metric card--accent-info">
          <div className="card__icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h10" />
            </svg>
          </div>
          <div className="card__value">{stats.total_orders}</div>
          <div className="card__label">
            {t('dashboard.driverDashboard.total')}
          </div>
        </div>
      </div>

      <div className="driver-dashboard__grid">
        <div className="card driver-dashboard__chart-card">
          <div className="card__header">
            <div>
              <h3 className="card__title">
                {t('dashboard.driverDashboard.weekly')}
              </h3>
              <p className="card__subtitle">
                {t('dashboard.driverDashboard.weeklySubtitle')}
              </p>
            </div>
            <div className="chart-total">
              {formatCurrency(weeklyEarnings, i18n.language)}
            </div>
          </div>

          {hasWeeklyEarnings ? (
            <div className="chart">
              <div className="chart__grid-lines" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>

              {weekly.map((day) => {
                const height = Math.max(
                  (day.earnings / maxEarnings) * 100,
                  4
                );

                return (
                  <div className="chart__item" key={day.date}>
                    <div className="chart__value">
                      {day.earnings
                        ? formatCurrency(day.earnings, i18n.language)
                        : ''}
                    </div>
                    <div className="chart__track">
                      <div
                        className="chart__bar"
                        style={{ height: `${height}%` }}
                        title={`${formatDate(day.date, i18n.language)}: ${formatCurrency(day.earnings, i18n.language)}`}
                      />
                    </div>
                    <div className="chart__label">
                      {formatDate(day.date, i18n.language)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="chart-empty">
              <div className="chart-empty__icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M4 19V5" />
                  <path d="M4 19h16" />
                  <path d="M8 15l3-3 3 2 4-5" />
                </svg>
              </div>
              <p className="chart-empty__title">
                {t('dashboard.driverDashboard.noEarnings')}
              </p>
              <p className="chart-empty__text">
                {t('dashboard.driverDashboard.noEarningsHint')}
              </p>
            </div>
          )}
        </div>

        <div className="card driver-dashboard__shift-card">
          <div className="card__header">
            <h3 className="card__title">
              {t('dashboard.driverDashboard.shift')}
            </h3>
          </div>

          <div className="driver-shift">
            <div className="driver-shift__row">
              <span className="driver-shift__label">
                {t('dashboard.driverDashboard.shiftStatus')}
              </span>
              <span className={`badge ${getDriverStatusBadge(driver.status)}`}>
                {getDriverStatusLabel(t, driver.status)}
              </span>
            </div>

            <div className="driver-shift__row">
              <span className="driver-shift__label">
                {t('dashboard.driverDashboard.shiftVehicle')}
              </span>
              <span className="driver-shift__value">
                {driver.vehicle_plate || t('dashboard.driverDashboard.noVehicle')}
              </span>
            </div>

            <div className="driver-shift__row">
              <span className="driver-shift__label">
                {t('dashboard.driverDashboard.shiftToday')}
              </span>
              <span className="driver-shift__value">
                {stats.today_orders}
              </span>
            </div>

            <button
              type="button"
              className="btn btn--secondary btn--block"
              onClick={() => navigate('/orders')}
            >
              {t('dashboard.driverDashboard.openOrders')}
            </button>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="card__header" style={{ padding: '20px 24px', marginBottom: 0 }}>
          <div>
            <h3 className="card__title">
              {t('dashboard.driverDashboard.recent')}
            </h3>
            <p className="card__subtitle">
              {t('dashboard.driverDashboard.recentSubtitle')}
            </p>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="table">
            <thead>
              <tr>
                <SortableTh label={t('dashboard.table.number')} field="id" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                <SortableTh label={t('dashboard.table.route')} field="route" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                <SortableTh label={t('dashboard.table.status')} field="status" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                <SortableTh label={t('dashboard.table.price')} field="price" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
                <SortableTh label={t('dashboard.table.date')} field="date" sortBy={sortBy} sortOrder={sortOrder} onSort={handleSort} />
              </tr>
            </thead>
            <tbody>
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="table__empty">
                    {t('dashboard.driverDashboard.noOrders')}
                  </td>
                </tr>
              ) : (
                sortedOrders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>#{order.id}</td>
                    <td>
                      {order.route
                        ? `${order.route.from_address} → ${order.route.to_address}`
                        : '—'}
                    </td>
                    <td>
                      <span className={`badge ${getOrderStatusBadge(order.status)}`}>
                        {getOrderStatusLabel(t, order.status)}
                      </span>
                    </td>
                    <td>
                      {order.price != null
                        ? formatCurrency(order.price, i18n.language)
                        : '—'}
                    </td>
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

export default DriverDashboard;
