// Tries our own server first, then a backup (no React Native imports; unit-tested with `npm test`).

/** After a server fails, it goes to the back of the line for this long, so every search doesn't wait for it again. */
export const RETRY_AFTER_MS = 2 * 60_000;

/**
 * Returns a function that runs `attempt` on each server in order until one works.
 * A server that failed recently is tried last. If all fail, the last error is thrown.
 */
export function createFallback(servers: readonly string[], now: () => number = Date.now) {
  const failedAt = new Map<string, number>();
  return async <T>(attempt: (server: string) => Promise<T>, isCancelled: () => boolean): Promise<T> => {
    const failedRecently = (server: string) => now() - (failedAt.get(server) ?? -Infinity) < RETRY_AFTER_MS;
    const order = [...servers.filter((s) => !failedRecently(s)), ...servers.filter(failedRecently)];
    let lastError: unknown = new Error('No servers');
    for (const server of order) {
      try {
        const result = await attempt(server);
        failedAt.delete(server);
        return result;
      } catch (error) {
        // Replaced by a newer request: says nothing about the server.
        if (isCancelled()) throw error;
        failedAt.set(server, now());
        lastError = error;
      }
    }
    throw lastError;
  };
}
