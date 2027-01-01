import { describe, expect, it, vi } from 'vitest'
import { connectOfflineStatus } from './offline'

describe('offline service worker registration', () => {
  it('keeps the worker and its scope inside a GitHub Pages repository path', () => {
    const serviceWorkers = {
      controller: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      register: vi.fn().mockResolvedValue({}),
    } as unknown as ServiceWorkerContainer

    connectOfflineStatus(serviceWorkers, vi.fn(), '/ghar-saathi/')

    expect(serviceWorkers.register).toHaveBeenCalledWith('/ghar-saathi/service-worker.js', {
      scope: '/ghar-saathi/',
    })
  })
})
