const sizeMap = {
  xs: 'h-7 w-7 text-sm rounded-lg',
  sm: 'h-8 w-8 text-base rounded-xl',
  md: 'h-10 w-10 text-xl rounded-xl',
  lg: 'h-14 w-14 text-3xl rounded-2xl',
  xl: 'h-24 w-24 text-5xl rounded-3xl',
}

const ringMap = {
  xs: 'ring-1',
  sm: 'ring-2',
  md: 'ring-2',
  lg: 'ring-2',
  xl: 'ring-4',
}

/**
 * Avatars are stored as either an emoji sticker or an image URL, so no file
 * upload service is required for the profile feature.
 */
export default function Avatar({ avatar = '🧑‍💻', name = 'Candidate', size = 'md', className = '', online = false }) {
  const isUrl = typeof avatar === 'string' && /^(https?:\/\/|data:image)/i.test(avatar)

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        title={name}
        className={`${sizeMap[size] || sizeMap.md} flex items-center justify-center overflow-hidden border border-white/15 bg-[linear-gradient(135deg,rgba(124,92,255,.35),rgba(34,211,238,.2))] shadow-[0_6px_20px_-10px_rgba(124,92,255,.65)] ${ringMap[size] || ringMap.md} ring-white/10`}
      >
        {isUrl ? (
          <img src={avatar} alt={name} width="64" height="64" className="h-full w-full object-cover" loading="lazy" decoding="async" />
        ) : (
          <span aria-hidden="true">{avatar || '🧑‍💻'}</span>
        )}
      </div>
      {online && (
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#070A12] bg-lime-400" role="img" aria-label="Online" />
      )}
    </div>
  )
}
