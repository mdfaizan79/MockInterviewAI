import { cx } from './cx'

function CellValue({ column, row }) {
  const value = column.render ? column.render(row) : row[column.key]
  if (value == null || value === '') return <span className="text-ink-muted">—</span>
  return value
}

export default function Table({
  columns,
  rows,
  caption,
  empty = 'Nothing to show yet.',
  getRowKey,
  onRowClick,
  className = '',
}) {
  const rowKey = (row, index) => (getRowKey ? getRowKey(row, index) : index)

  return (
    <div className={cx('min-w-0 max-w-full', className)}>
      {/* Mobile cards — no horizontal page scroll, full-width readable rows */}
      <div className="space-y-3 md:hidden" role="list" aria-label={caption || undefined}>
        {rows.length === 0 && (
          <p className="rounded-2xl border border-[var(--glass-border)] px-4 py-10 text-center text-sm text-ink-muted">
            {empty}
          </p>
        )}
        {rows.map((row, index) => {
          const interactive = Boolean(onRowClick)
          return (
            <div
              key={rowKey(row, index)}
              role={interactive ? 'button' : 'listitem'}
              tabIndex={interactive ? 0 : undefined}
              onClick={interactive ? () => onRowClick(row) : undefined}
              onKeyDown={interactive ? (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onRowClick(row) } } : undefined}
              className={cx(
                'rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3.5',
                interactive && 'cursor-pointer transition hover:border-violet-400/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
              )}
            >
              <dl className="space-y-2.5">
                {columns.map(column => (
                  <div key={column.key} className="flex min-w-0 items-start justify-between gap-3">
                    <dt className="shrink-0 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">{column.header}</dt>
                    <dd className="min-w-0 flex-1 break-words-safe text-right text-sm text-ink">
                      <CellValue column={column} row={row} />
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )
        })}
      </div>

      {/* Tablet/desktop table with card-local horizontal scroll + visible hint */}
      <div className="hidden min-w-0 md:block">
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
          <span aria-hidden>↔</span> Scroll the table sideways to see every column.
        </p>
        <div className="max-w-full overflow-x-auto overscroll-x-contain rounded-2xl border border-[var(--glass-border)]">
          <table className="min-w-full border-collapse text-left text-sm">
            {caption && <caption className="sr-only">{caption}</caption>}
            <thead className="bg-white/[0.035] text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={cx(
                      'whitespace-nowrap px-4 py-3 font-semibold',
                      index === 0 && 'sticky left-0 z-10 bg-[rgb(var(--panel-rgb))]',
                      column.align === 'right' && 'text-right',
                    )}
                  >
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
                  key={rowKey(row, index)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  onKeyDown={onRowClick ? (event) => { if (event.key === 'Enter') onRowClick(row) } : undefined}
                  className={cx(
                    'border-t border-[var(--glass-border)] transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-white/[0.04] focus-visible:bg-white/[0.04] focus-visible:outline-none',
                  )}
                >
                  {columns.map((column, colIndex) => (
                    <td
                      key={column.key}
                      className={cx(
                        'px-4 py-3 align-middle',
                        colIndex === 0 && 'sticky left-0 z-[1] bg-[rgb(var(--panel-rgb))]',
                        column.align === 'right' && 'text-right',
                      )}
                    >
                      <CellValue column={column} row={row} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
