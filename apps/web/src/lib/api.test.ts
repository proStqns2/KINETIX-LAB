import type { AiHealth } from '@kinetix/spark-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askSpark, fetchHealth, invalidateHealth } from './api';

const health = (state: AiHealth['state']): AiHealth => ({
  state,
  providers: [],
  incomplete: [],
  timeoutMs: 5000,
  telemetry: [],
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('santé et appels IA', () => {
  beforeEach(() => {
    invalidateHealth();
  });

  afterEach(() => {
    invalidateHealth();
    vi.unstubAllGlobals();
  });

  it('partage une lecture en vol et ignore une réponse invalidée', async () => {
    let release: ((response: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => {
      release = resolve;
    });
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => pending)
      .mockImplementationOnce(async () => json(health('degraded')));
    vi.stubGlobal('fetch', fetchMock);

    const first = fetchHealth();
    expect(fetchHealth()).toBe(first);
    invalidateHealth();
    release?.(json(health('operational')));
    await first;
    await expect(fetchHealth()).resolves.toMatchObject({ state: 'degraded' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('relit la santé après un refus sans configuration', async () => {
    let healthReads = 0;
    let sparkCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/ai/health') {
        healthReads += 1;
        return json(health(healthReads === 1 ? 'not_configured' : 'operational'));
      }
      if (url === '/api/ai/spark') {
        sparkCalls += 1;
        return json({ ok: false, reason: 'http_error', upstreamStatus: 503, message: 'indisponible' });
      }
      throw new Error(`URL inattendue : ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(askSpark('Bielle-manivelle')).resolves.toMatchObject({ reason: 'not_configured' });
    await expect(askSpark('Bielle-manivelle')).resolves.toMatchObject({ reason: 'http_error' });
    expect(healthReads).toBe(2);
    expect(sparkCalls).toBe(1);
  });
});
