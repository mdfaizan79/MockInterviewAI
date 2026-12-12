import { cx } from './cx'

export default function Card({
  as: Tag = 'div',
  children,
  className = '',
  padding = true,
  ...props
}) {
  return (
    <Tag
      className={cx(
        'rounded-3xl border border-ink/10 bg-panel text-ink shadow-[0_14px_40px_-24px_rgba(11,16,32,.35)]',
        'dark:border-white/10 dark:bg-panel-dark dark:text-ink-dark dark:shadow-[0_20px_50px_-30px_rgba(0,0,0,.65)]',
        padding && 'p-5 sm:p-6',
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  )
}
