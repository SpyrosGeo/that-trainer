import type PocketBase from 'pocketbase'

/** The SDK wraps it in a ClientResponseError with status 0, as its `originalError`. */
export class BotCheckError extends Error {
  constructor() {
    super('bot check needed')
  }
}

/**
 * Once the check's cookie expires, the upstream proxy answers with a 302 (often without a Location) whose body is its
 * challenge page. The SDK reads that as an empty success, so a push would mark unsaved records synced. This stops
 * redirects and fails such a request with status 0, which sync treats as offline: records stay dirty and are retried.
 * PocketBase itself never redirects /api.
 */
export function guardBotCheck(pb: PocketBase, onCheck: () => void) {
  pb.beforeSend = (url, options) => ({ url, options: { ...options, redirect: 'manual' } })
  pb.afterSend = (response, data) => {
    // Without a Location, Chromium hands the 302 back as a plain response, not an opaqueredirect.
    const redirected = response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)
    if (!redirected) return data
    onCheck()
    throw new BotCheckError()
  }
}

/** Reloads so the browser navigates to the check page. At most once a minute, so a proxy that keeps redirecting can't loop. */
export function reloadForBotCheck() {
  const last = Number(sessionStorage.getItem('botCheckReloadAt'))
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem('botCheckReloadAt', String(Date.now()))
  location.reload()
}
