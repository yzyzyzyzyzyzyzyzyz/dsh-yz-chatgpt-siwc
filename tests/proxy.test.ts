import { once } from 'node:events'
import { createServer, type AddressInfo } from 'node:net'
import { Context } from '@deepseek-ai/cordis'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { configuredRoute, PluginNetwork, systemRoute } from '../src/proxy.ts'
import { SiwcAccountController } from '../src/account-controller.ts'
import { tempStore } from './store-fixture.ts'

afterEach(() => { vi.unstubAllGlobals() })

describe('SIWC network settings', () => {
  it('defaults to the static Windows HTTPS proxy and understands split settings and exclusions', () => {
    expect(configuredRoute({})).toBeUndefined()
    const win = { enabled: true, server: 'http=localhost:8001;https=127.0.0.1:7890', bypass: '<local>;*.example.org;auth.openai.com' }
    expect(systemRoute(win, 'api.openai.com')).toEqual({ mode: 'http', uri: 'http://127.0.0.1:7890' })
    expect(systemRoute(win, 'auth.openai.com')).toEqual({ mode: 'direct' })
    expect(systemRoute(win, 'app.example.org')).toEqual({ mode: 'direct' })
    expect(systemRoute({ ...win, enabled: false }, 'api.openai.com')).toEqual({ mode: 'direct' })
    expect(systemRoute({ enabled: true, server: 'socks5://localhost:1080' }, 'auth.openai.com')).toMatchObject({ mode: 'socks5' })
    expect(configuredRoute({ proxyMode: 'http', proxyAddress: '[::1]:7890' })).toMatchObject({ mode: 'http' })
    expect(configuredRoute({ proxyMode: 'direct' })).toEqual({ mode: 'direct' })
  })

  it.each(['host', 'https://localhost:80', 'user:password@host:321', 'a:0', 'a:65536', 'host:8/path', 'a:99?x', 'a:99#y', 'a:80\r\nmalicious:1', ''])('refuses malformed addresses without echoing input: %s', proxyAddress => {
    expect(() => configuredRoute({ proxyMode: 'http', proxyAddress })).toThrow('Invalid proxy settings. Use host:port without credentials.')
  })

  it('uses a dedicated dispatcher, honors cancellation, reuses connections and follows live settings', async () => {
    const settings = { proxyMode: 'system', proxyAddress: '' }
    const detect = vi.fn(async () => ({ enabled: true, server: '127.0.0.1:7890' }))
    const network = new PluginNetwork(() => settings, detect)
    const spy = vi.fn(async () => new Response('mock'))
    vi.stubGlobal('fetch', spy)
    try {
      await network.fetch('https://api.openai.com/v1/responses')
      await network.fetch('https://auth.openai.com/oauth/token')
      expect(detect).toHaveBeenCalledOnce()
      const first = spy.mock.calls[0]![1].dispatcher
      expect(first.constructor.name).toBe('ProxyAgent')
      expect(spy.mock.calls[1]![1].dispatcher).toBe(first)
      settings.proxyMode = 'direct'
      await network.fetch('https://api.openai.com/v1/models')
      expect(spy.mock.calls[2]![1].dispatcher.constructor.name).toBe('Agent')
      settings.proxyMode = 'http'; settings.proxyAddress = 'localhost:8888'
      await network.fetch('http://localhost:9999/fixture')
      expect(spy.mock.calls[3]![1].dispatcher.constructor.name).toBe('Agent')
      await expect(network.fetch('https://auth.openai.com', { signal: AbortSignal.abort() })).rejects.toMatchObject({ name: 'AbortError' })
      expect(spy).toHaveBeenCalledTimes(4)
    } finally { network.dispose() }
  })

  it('does not disclose credentials, request chat, redirect or claim success on a refusal', async () => {
    const network = new PluginNetwork(() => ({}), async () => ({ enabled: true, server: '127.0.0.1:7890' }))
    const spy = vi.fn(async () => new Response(null, { status: 401 }))
    vi.stubGlobal('fetch', spy)
    const store = vi.fn(tempStore)
    const controller = new SiwcAccountController(new Context(), { store, agentNameHint: () => 'test', network })
    try {
      expect(await controller.testProxy('system', '')).toBe('http')
      expect(String(spy.mock.calls[0]![0])).toBe('https://api.openai.com/v1/models')
      expect(spy.mock.calls[0]![1]).toMatchObject({ credentials: 'omit', redirect: 'error' })
      expect(spy.mock.calls[0]![1].headers).toBeUndefined()
      expect(store).not.toHaveBeenCalled()
      spy.mockResolvedValueOnce(new Response(null, { status: 407 }))
      expect(await controller.testProxy('direct', '')).toBe('failed')
      expect(await controller.testProxy('http', 'user:pass@host:80')).toBe('invalid')
      expect(await controller.testProxy('other', '')).toBe('invalid')
      expect(spy).toHaveBeenCalledTimes(2)
    } finally { await controller.dispose(); network.dispose() }
  })

  it('rejects PAC and unsupported system proxy formats without falling back to direct', async () => {
    const spy = vi.fn()
    vi.stubGlobal('fetch', spy)
    for (const config of [{ enabled: true, pac: true }, { enabled: true, server: 'bad:pass@host:8000' }]) {
      const network = new PluginNetwork(() => ({}), async () => config)
      expect(await network.test('system', '')).toBe('unsupported')
      expect(spy).not.toHaveBeenCalled()
      network.dispose()
    }
  })

  it.each(['http', 'socks5'])('actually contacts the chosen %s proxy and stops if the tunnel is refused', async mode => {
    const received: Buffer[] = []
    const server = createServer(socket => {
      socket.on('error', () => {})
      socket.on('data', bytes => {
        received.push(bytes)
        if (mode === 'http') socket.end('HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n')
        else if (bytes[1] === 1 && bytes.length === 3) socket.write(Buffer.from([5, 0]))
        else socket.end(Buffer.from([5, 5, 0, 1, 0, 0, 0, 0, 0, 0]))
      })
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const network = new PluginNetwork(() => ({}))
    try {
      const address = `127.0.0.1:${(server.address() as AddressInfo).port}`
      expect(await network.test(mode, address)).toBe('failed')
      const wire = Buffer.concat(received).toString('latin1')
      expect(wire).toContain(mode === 'http' ? 'CONNECT api.openai.com:443' : 'api.openai.com')
      expect(wire).not.toMatch(/authorization|bearer|\/responses/iu)
    } finally { network.dispose(); server.close() }
  }, 13000)
})
