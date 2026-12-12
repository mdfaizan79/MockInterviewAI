/** Only expose fields that are safe to send to the browser (for the authenticated owner). */
export const publicUser = (user) => {
  if (!user) return null
  const links = user.links || {}
  const savedResume = user.savedResume || null
  return {
    id:        String(user._id),
    name:      user.name || 'Candidate',
    email:     user.email || null,
    mobile:    user.mobile || null,
    avatar:    user.avatar || '🧑‍💻',
    skills:    Array.isArray(user.skills) ? user.skills : [],
    bio:       user.bio || '',
    education: user.education || '',
    experience: user.experience || '',
    targetRole: user.targetRole || '',
    links: {
      github: links.github || '',
      linkedin: links.linkedin || '',
      portfolio: links.portfolio || '',
    },
    savedResume: savedResume ? {
      fileName: savedResume.fileName || '',
      uploadedAt: savedResume.uploadedAt || null,
      name: savedResume.name || '',
      experience: savedResume.experience || '',
      education: savedResume.education || '',
      skills: Array.isArray(savedResume.skills) ? savedResume.skills : [],
      projects: Number(savedResume.projects) || 0,
      companies: Array.isArray(savedResume.companies) ? savedResume.companies : [],
      summary: savedResume.summary || '',
      rawText: savedResume.rawText || '',
    } : null,
    weeklyGoal: Math.min(20, Math.max(1, Number(user.weeklyGoal) || 3)),
    createdAt: user.createdAt,
  }
}
