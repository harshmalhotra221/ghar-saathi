/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

type StubResponse = { ok: boolean; body: string; clone: () => StubResponse; text: () => Promise<string> }
type StubRequest = { url: string; method: string; mode: string }
type WorkerEvent = { waitUntil?: (promise: Promise<unknown>) => void; request?: StubRequest; respondWith?: (promise: Promise<StubResponse>) => void }
type WorkerHandler = (event: WorkerEvent) => void

const origin = 'https://ghar-saathi.test'
const root = `${origin}/`
const source = readFileSync(resolve(process.cwd(), 'public', 'service-worker.js'), 'utf8')

function response(body: string): StubResponse {
  return { ok: true, body, clone: () => response(body), text: async () => body }
}

function createWorkerHarness() {
  const handlers = new Map<string, WorkerHandler>()
  const cached = new Map<string, StubResponse>()
  const requested: string[] = []
  let online = true
  const keyFor = (input: string | StubRequest) => typeof input === 'string' ? new URL(input, origin).href : new URL(input.url).href
  const fetcher = vi.fn(async (input: string | StubRequest) => {
    const url = keyFor(input)
    requested.push(url)
    if (!online) throw new Error('network is offline')
    return response(url === root
      ? '<script src="/assets/app.js"></script><link href="/assets/app.css"><link href="/ghar-saathi.svg"><a href="/api/ledger">dynamic</a><script src="https://cdn.example/app.js"></script>'
      : `asset ${url}`)
  })
  const cache = {
    addAll: vi.fn(async (urls: string[]) => {
      for (const url of urls) cached.set(keyFor(url), await fetcher(url))
    }),
    match: vi.fn(async (input: string | StubRequest, _options?: { ignoreVary?: boolean }) => cached.get(keyFor(input))),
    put: vi.fn(async (input: string | StubRequest, value: StubResponse) => { cached.set(keyFor(input), value) }),
  }
  const cacheStorage = {
    open: vi.fn(async () => cache),
    keys: vi.fn(async () => ['ghar-saathi-static-v0', 'ghar-saathi-static-v1']),
    delete: vi.fn(async () => true),
  }
  const worker = {
    location: new URL(origin),
    registration: { scope: root },
    clients: { claim: vi.fn(async () => undefined) },
    skipWaiting: vi.fn(async () => undefined),
    addEventListener: (type: string, handler: WorkerHandler) => handlers.set(type, handler),
  }

  runInNewContext(source, { self: worker, caches: cacheStorage, fetch: fetcher, URL })
  return { handlers, cached, requested, cache, cacheStorage, fetcher, setOnline: (value: boolean) => { online = value }, worker }
}

describe('static app service worker', () => {
  it('precaches only the app shell and referenced same-origin static assets, then serves the shell offline', async () => {
    const harness = createWorkerHarness()
    let installPromise: Promise<unknown> | undefined
    harness.handlers.get('install')?.({ waitUntil: (promise) => { installPromise = promise } })
    await installPromise
    expect(harness.cacheStorage.open).toHaveBeenCalledWith('ghar-saathi-static-v2')

    expect([...harness.cached.keys()]).toEqual([
      root,
      `${origin}/assets/app.js`,
      `${origin}/assets/app.css`,
      `${origin}/ghar-saathi.svg`,
    ])
    expect(harness.requested).not.toContain(`${origin}/api/ledger`)
    expect(harness.requested).not.toContain('https://cdn.example/app.js')

    const fetchHandler = harness.handlers.get('fetch')
    let dynamicResponse: Promise<StubResponse> | undefined
    fetchHandler?.({
      request: { url: `${origin}/api/ledger`, method: 'GET', mode: 'cors' },
      respondWith: (promise) => { dynamicResponse = promise },
    })
    expect(dynamicResponse).toBeUndefined()

    harness.setOnline(false)
    let reloadResponse: Promise<StubResponse> | undefined
    fetchHandler?.({
      request: { url: root, method: 'GET', mode: 'navigate' },
      respondWith: (promise) => { reloadResponse = promise },
    })
    expect((await reloadResponse)?.body).toContain('/assets/app.js')
    expect(harness.cache.match).toHaveBeenLastCalledWith(root, { ignoreVary: true })

    let assetResponse: Promise<StubResponse> | undefined
    const assetRequest = { url: `${origin}/assets/app.js`, method: 'GET', mode: 'cors' }
    fetchHandler?.({ request: assetRequest, respondWith: (promise) => { assetResponse = promise } })
    expect((await assetResponse)?.body).toBe(`asset ${origin}/assets/app.js`)
    expect(harness.cache.match).toHaveBeenLastCalledWith(assetRequest, { ignoreVary: true })
    expect(harness.fetcher).toHaveBeenCalledTimes(4)
  })

  it('ignores non-GET and off-origin requests', () => {
    const harness = createWorkerHarness()
    const fetchHandler = harness.handlers.get('fetch')
    const respondWith = vi.fn()
    fetchHandler?.({ request: { url: `${origin}/assets/app.js`, method: 'POST', mode: 'cors' }, respondWith })
    fetchHandler?.({ request: { url: 'https://third-party.test/assets/app.js', method: 'GET', mode: 'cors' }, respondWith })
    expect(respondWith).not.toHaveBeenCalled()
  })
})
