// One retry for the deploy steps that fail at random: a slow page load or screenshot in
// Chromium, or a dropped connection during the Cloudflare upload (18 December 2026: four
// deploys stopped on one of these, and each passed when run again).

/** What went wrong, in one line. */
export const reason = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message.split('\n')[0]}` : String(e))

/** Runs `step`; when it throws, says so with `warn` and runs it once more. A second failure throws. */
export async function retryOnce<T>(step: () => Promise<T>, label: string, warn: (message: string) => void = console.warn): Promise<T> {
  try {
    return await step()
  } catch (e) {
    warn(`${label} failed (${reason(e)}); trying once more`)
    return step()
  }
}

/** The same for a step that returns a spawnSync result: retried once when its status isn't 0. */
export function retrySyncOnce<T extends { status: number | null }>(step: () => T, label: string, warn: (message: string) => void = console.warn): T {
  const first = step()
  if (first.status === 0) return first
  warn(`${label} failed (exit ${first.status}); trying once more`)
  return step()
}
