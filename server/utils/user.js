/** Only expose fields that are safe to send to the browser. */
export const publicUser = (user) => {
  if (!user) return null
  return {
    id:        String(user._id),
    name:      user.name || 'Candidate',
    email:     user.email || null,
    mobile:    user.mobile || null,
    avatar:    user.avatar || '🧑‍💻',
    skills:    Array.isArray(user.skills) ? user.skills : [],
    createdAt: user.createdAt,
  }
}
