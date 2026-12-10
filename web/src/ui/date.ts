const pad = (n: number) => String(n).padStart(2, '0')

/** Local date as `YYYY-MM-DD`, built by hand: every date the app stores comes from here, so no locale may shape it. */
export const today = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

/** `YYYY-MM-DD` as "Thu 10 Dec", with the year only when it is not this year. Fixed `en-GB`, as the app's copy is English. */
export const formatDate = (iso: string) => {
  const d = new Date(`${iso}T00:00`)
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
  if (d.getFullYear() !== new Date().getFullYear()) options.year = 'numeric'
  return d.toLocaleDateString('en-GB', options)
}
