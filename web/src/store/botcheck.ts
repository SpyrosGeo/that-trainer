import type PocketBase from 'pocketbase'

/**
 * The upstream proxy answers with a 302 to its bot check once the check's cookie expires. Followed, that redirect
 * returns HTML the SDK reads as an empty success, so a push would mark unsaved records synced. This stops redirects
 * and fails such a request with status 0, which sync treats as offline: records stay dirty and are retried.
 * PocketBase itself never redirects /api.
 */
export function guardBotCheck(pb: PocketBase, onCheck: () => void) {
  pb.beforeSend = (url, options) => ({ url, options: { ...options, redirect: 'manual' } })
  pb.afterSend = (response, data) => {
    if (response.type !== 'opaqueredirect') return data
    onCheck()
    throw new Error('bot check needed')
  }
}

/** Reloads so the browser navigates to the check page. At most once a minute, so a proxy that keeps redirecting can't loop. */
export function reloadForBotCheck() {
  const last = Number(sessionStorage.getItem('botCheckReloadAt'))
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem('botCheckReloadAt', String(Date.now()))
  location.reload()
}
