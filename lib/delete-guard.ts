/**
 * Helpers for deletes the backend may refuse with a 409 + code (e.g.
 * STAFF_HAS_RESULTS, POSITION_IN_USE), whose body is { error: code, details }.
 * Shared by the admin list pages so single and bulk deletes report the same way.
 */

export interface ApiErrorBody {
  error?: string
  details?: Record<string, number>
}

/** The { error, details } body of a failed API call (axios-style error), if any. */
export function apiErrorBody(err: unknown): ApiErrorBody {
  const data = (err as { response?: { data?: unknown } })?.response?.data
  return data && typeof data === "object" ? (data as ApiErrorBody) : {}
}

/**
 * Delete every item, one request each, without stopping at the first refusal
 * (Promise.all used to abort the toast on the first 409 while the rest went
 * through). Returns which went and which didn't, with each failure's body.
 */
export async function deleteEach<T>(
  items: T[],
  del: (item: T) => Promise<unknown>,
): Promise<{ deleted: T[]; failed: { item: T; body: ApiErrorBody }[] }> {
  const settled = await Promise.allSettled(items.map((item) => del(item)))
  const deleted: T[] = []
  const failed: { item: T; body: ApiErrorBody }[] = []
  settled.forEach((r, i) => {
    if (r.status === "fulfilled") deleted.push(items[i])
    else failed.push({ item: items[i], body: apiErrorBody(r.reason) })
  })
  return { deleted, failed }
}

/** "A, B, C and 4 more" style list for toasts. */
export function shortNameList(names: string[], max = 5): string {
  const shown = names.slice(0, max).join(", ")
  return names.length > max ? `${shown} (+${names.length - max})` : shown
}
