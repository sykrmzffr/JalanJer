import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createFallback, RETRY_AFTER_MS } from './server-fallback.ts';

describe('createFallback', () => {
  const setup = (down: Set<string>) => {
    const tried: string[] = [];
    const clock = { now: 1_000 };
    const run = createFallback(['own', 'public'], () => clock.now);
    const attempt = async (server: string) => {
      tried.push(server);
      if (down.has(server)) throw new Error(`${server} down`);
      return server;
    };
    return { run, attempt, tried, clock };
  };
  const notCancelled = () => false;

  it('uses only the first server when it works', async () => {
    const { run, attempt, tried } = setup(new Set());
    assert.equal(await run(attempt, notCancelled), 'own');
    assert.deepEqual(tried, ['own']);
  });

  it('falls back, skips the failed server for a while, then tries it again', async () => {
    const down = new Set(['own']);
    const { run, attempt, tried, clock } = setup(down);
    assert.equal(await run(attempt, notCancelled), 'public');
    assert.equal(await run(attempt, notCancelled), 'public');
    assert.deepEqual(tried, ['own', 'public', 'public']);
    down.clear();
    clock.now += RETRY_AFTER_MS;
    assert.equal(await run(attempt, notCancelled), 'own');
  });

  it('throws the last error when every server fails', async () => {
    const { run, attempt } = setup(new Set(['own', 'public']));
    await assert.rejects(run(attempt, notCancelled), /public down/);
  });

  it('does not blame or skip a server when the request was cancelled', async () => {
    const down = new Set(['own']);
    const { run, attempt, tried } = setup(down);
    await assert.rejects(
      run(attempt, () => true),
      /own down/,
    );
    down.clear();
    assert.equal(await run(attempt, notCancelled), 'own');
    assert.deepEqual(tried, ['own', 'own']);
  });
});
