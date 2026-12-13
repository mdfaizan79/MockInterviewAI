import { cx } from './cx'

export default function Table({
  columns,
  rows,
  caption,
  empty = 'Nothing to show yet.',
  getRowKey,
  onRowClick,
  className = '',
}) {
  return (
    <div className={cx('overflow-x-auto rounded-2xl border border-[var(--glass-border)]', className)}>
      <table className="min-w-full border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-white/[0.035] text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          <tr>
            {columns.map(column => (
              <th key={column.key} scope="col" className={cx('px-4 py-3 font-semibold', column.align === 'right' && 'text-right')}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-ink-muted">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row, index) => (
            <tr
              key={getRowKey ? getRowKey(row, index) : index}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={onRowClick ? (event) => { if (event.key === 'Enter') onRowClick(row) } : undefined}
              className={cx(
                'border-t border-[var(--glass-border)] transition-colors',
                onRowClick && 'cursor-pointer hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none',
              )}
            >
              {columns.map(column => (
                <td key={column.key} className={cx('px-4 py-3 align-middle', column.align === 'right' && 'text-right')}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
