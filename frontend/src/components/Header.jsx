import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { formatCurrency, formatDate } from '../lib/format';
import LanguageSwitcher from './LanguageSwitcher';
import UserMenu from './UserMenu';

function Header({ sidebarCollapsed, onToggleSidebar }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationsRef = useRef(null);

  const { data: newOrdersData } = useQuery({
    queryKey: ['notifications', 'new-orders'],
    queryFn: () => api.get('/orders/?status=new&limit=20&sort_by=date&sort_order=desc'),
    enabled: user?.role !== 'driver',
    refetchInterval: 30000,
  });

  const newOrders = newOrdersData?.items ?? [];
  const newOrdersCount = newOrdersData?.total ?? 0;

  useEffect(() => {
    if (!isNotificationsOpen) return undefined;

    const handlePointerDown = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isNotificationsOpen]);

  const openOrder = (orderId) => {
    setIsNotificationsOpen(false);
    navigate(`/orders/${orderId}`);
  };

  const openAllNewOrders = () => {
    setIsNotificationsOpen(false);
    navigate('/orders?status=new');
  };

  return (
    <header className="header">
      <div className="header__left">
        <button
          type="button"
          className="header__burger"
          onClick={onToggleSidebar}
          aria-expanded={!sidebarCollapsed}
          title={sidebarCollapsed ? t('header.expandSidebar') : t('header.collapseSidebar')}
          aria-label={sidebarCollapsed ? t('header.expandSidebar') : t('header.collapseSidebar')}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </div>

      <div className="header__right">
        {user?.role !== 'driver' && (
          <div className="header__notifications" ref={notificationsRef}>
            <button
              type="button"
              className={`header__icon-btn${isNotificationsOpen ? ' is-active' : ''}`}
              title={t('header.notifications')}
              aria-label={t('header.notifications')}
              aria-haspopup="menu"
              aria-expanded={isNotificationsOpen}
              onClick={() => setIsNotificationsOpen((open) => !open)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 01-3.46 0" />
              </svg>
              {newOrdersCount > 0 && (
                <span className="header__badge">
                  {newOrdersCount > 99 ? '99+' : newOrdersCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="notifications" role="menu">
                <div className="notifications__header">
                  <span>{t('header.newOrders')}</span>
                  <span className="notifications__count">{newOrdersCount}</span>
                </div>

                {newOrders.length === 0 ? (
                  <div className="notifications__empty">
                    {t('header.noNewOrders')}
                  </div>
                ) : (
                  <div className="notifications__list">
                    {newOrders.map((order) => (
                      <button
                        key={order.id}
                        type="button"
                        className="notifications__item"
                        role="menuitem"
                        onClick={() => openOrder(order.id)}
                      >
                        <div className="notifications__item-top">
                          <strong>#{order.id}</strong>
                          <span>{formatDate(order.created_at, i18n.language)}</span>
                        </div>
                        <div className="notifications__item-route">
                          {order.route
                            ? `${order.route.from_address} → ${order.route.to_address}`
                            : order.cargo_name || '—'}
                        </div>
                        <div className="notifications__item-bottom">
                          <span>{order.client?.name || '—'}</span>
                          <strong>
                            {order.price != null
                              ? formatCurrency(order.price, i18n.language)
                              : '—'}
                          </strong>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="notifications__footer"
                  role="menuitem"
                  onClick={openAllNewOrders}
                >
                  {t('header.allNewOrders')}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          className="header__icon-btn"
          onClick={toggleTheme}
          title={theme === 'light' ? t('header.themeToDark') : t('header.themeToLight')}
          aria-label={theme === 'light' ? t('header.themeToDark') : t('header.themeToLight')}
        >
          {theme === 'light' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          )}
        </button>

        <LanguageSwitcher />

        <UserMenu />
      </div>
    </header>
  );
}

export default Header;
