const sizeMap = {
  sm: 'w-8 h-8 text-lg',
  md: 'w-10 h-10 text-xl',
  lg: 'w-14 h-14 text-3xl',
  xl: 'w-24 h-24 text-5xl',
}

/**
 * Avatars are stored as either an emoji sticker or an image URL, so no file
 * upload service is required for the profile feature.
 */
export default function Avatar({ avatar = '🧑‍💻', name = 'Candidate', size = 'md', className = '' }) {
  const isUrl = typeof avatar === 'string' && /^https?:\/\//i.test(avatar)

  return (
    <div
      title={name}
      className={`${sizeMap[size] || sizeMap.md} rounded-2xl bg-gradient-to-br from-primary-100 to-violet-100 dark:from-primary-900/40 dark:to-violet-900/40 border border-white/70 dark:border-slate-700/70 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm ${className}`}
    >
      {isUrl ? (
        <img src={avatar} alt={name} className="w-full h-full object-cover" />
      ) : (
        <span aria-hidden="true">{avatar || '🧑‍💻'}</span>
      )}
    </div>
  )
}
