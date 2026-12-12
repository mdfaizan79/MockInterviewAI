import { cx } from './cx'

export default function Table({
  columns,
  rows,
  caption,
  empty = 'Nothing to show yet.',
  getRowKey,
  className = '',
}) {
  return (
    <div className={cx('overflow-x-auto rounded-2xl border border-ink/10 dark:border-white/10', className)}>
      <table className="min-w-full border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-ink/[0.03] text-xs font-semibold uppercase tracking-wide text-ink-muted dark:bg-white/[0.03] dark:text-ink-muted-dark">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-4 py-3 font-semibold">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-panel text-ink dark:bg-panel-dark dark:text-ink-dark">
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-ink-muted dark:text-ink-muted-dark">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row, index) => (
            <tr key={getRowKey ? getRowKey(row, index) : index} className="border-t border-ink/10 dark:border-white/10">
              {columns.map((column) => (
                <td key={column.key} className="px-4 py-3 align-middle">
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
