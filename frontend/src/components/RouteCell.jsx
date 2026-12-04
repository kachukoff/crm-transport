import { useTranslation } from 'react-i18next';

export default function RouteCell({ route, showDistance = false }) {
  const { t } = useTranslation();

  if (!route) return '—';

  return (
    <div className="route-cell">
      <span className="route-cell__from" title={route.from_address}>
        {route.from_address}
      </span>
      <span className="route-cell__to" title={route.to_address}>
        {route.to_address}
      </span>
      {showDistance && route.distance_km != null && (
        <span className="route-cell__distance">
          {route.distance_km} {t('common.km')}
        </span>
      )}
    </div>
  );
}
