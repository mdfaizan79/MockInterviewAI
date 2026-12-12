import { cx } from './cx'

export default function Tabs({
  tabs,
  value,
  onChange,
  label = 'Sections',
  className = '',
}) {
  return (
    <div role="tablist" aria-label={label} className={cx('flex gap-1 overflow-x-auto rounded-2xl border border-ink/10 bg-panel p-1 dark:border-white/10 dark:bg-panel-dark', className)}>
      {tabs.map((tab) => {
        const selected = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={tab.panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cx(
              'whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-violet',
              selected
                ? 'bg-[linear-gradient(135deg,#5B3DF0,#2A6FD0)] text-white shadow-sm'
                : 'text-ink-muted hover:bg-ink/5 dark:text-ink-muted-dark dark:hover:bg-white/5',
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
