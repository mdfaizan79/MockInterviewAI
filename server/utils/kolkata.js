const TZ = 'Asia/Kolkata'

const partsInTz = (date = new Date()) => {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  // en-CA gives YYYY-MM-DD
  return fmt.format(date)
}

export const kolkataDateString = (date = new Date()) => partsInTz(date)

export const addDaysToDateString = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number)
  const utc = new Date(Date.UTC(y, m - 1, d + days))
  return utc.toISOString().slice(0, 10)
}

export const compareKolkataDate = (dateStr, todayStr = kolkataDateString()) => {
  if (dateStr < todayStr) return -1
  if (dateStr > todayStr) return 1
  return 0
}

export const todayKolkata = () => kolkataDateString(new Date())

export const isDueTodayOrPast = (dueDate, today = todayKolkata()) => dueDate <= today

export const KOLKATA_TZ = TZ
