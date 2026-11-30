export default function SortableTh({ label, field, sortBy, sortOrder, onSort }) {
  const isActive = sortBy === field;
  const ariaSort = isActive
    ? (sortOrder === 'asc' ? 'ascending' : 'descending')
    : 'none';

  return (
    <th aria-sort={ariaSort}>
      <button
        type="button"
        className={`sort-th${isActive ? ' is-active' : ''}`}
        onClick={() => onSort(field)}
      >
        {label}
        <span className="sort-th__icon" aria-hidden="true">
          {isActive ? (sortOrder === 'asc' ? '▲' : '▼') : '⇅'}
        </span>
      </button>
    </th>
  );
}