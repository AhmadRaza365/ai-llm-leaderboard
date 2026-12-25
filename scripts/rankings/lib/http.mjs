/**
 * Small fetch wrapper: every ranking source is an external service, and a
 * leaderboard refresh that dies because one source returned a 503 halfway
 * through leaves the site half-updated. So every call gets a timeout, a retry
 * with backoff, and a hard error message naming the source.
 */

const DEFAULT_TIMEOUT_MS = 30_000

export async function fetchText(url, { headers = {}, timeoutMs = DEFAULT_TIMEOUT_MS, retries = 3, label = url } = {}) {
  let lastError

  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const res = await fetch(url, {
        headers: { "user-agent": "ai-llm-leaderboard-rankings/1.0", ...headers },
        signal: controller.signal,
      })

      if (res.status === 404) throw new Error(`${label}: 404 not found`)
      if (!res.ok) throw new Error(`${label}: HTTP ${res.status}`)

      return await res.text()
    } catch (error) {
      lastError = error
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
      }
    } finally {
      clearTimeout(timer)
    }
  }

  throw new Error(`${label}: ${lastError?.message ?? "request failed"}`)
}

export async function fetchJson(url, options = {}) {
  const text = await fetchText(url, options)
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`${options.label ?? url}: response was not JSON`)
  }
}

/**
 * Sources are allowed to fail without failing the refresh — the caller decides
 * which sources are load-bearing. Returns `{ ok, data, error }` instead of
 * throwing so one dead feed does not blank the whole site.
 */
export async function trySource(name, fn) {
  try {
    const data = await fn()
    return { ok: true, name, data }
  } catch (error) {
    return { ok: false, name, error: error.message }
  }
}
