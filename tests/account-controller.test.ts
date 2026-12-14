import { Context } from '@deepseek-ai/cordis'
import { describe, expect, it, vi } from 'vitest'
import { SiwcAccountController } from '../src/account-controller.ts'
import type { LoginOptions, LoginResult } from '../src/oauth.ts'
import { accountRecord, signedInStore } from './store-fixture.ts'
import { AccountsStore } from '../src/store.ts'

const handoff = 'https://auth.openai.com/authorize?response_type=code&code_challenge_method=S256&redirect_uri=http%3A%2F%2F127.0.0.1%3A1455%2Fauth%2Fcallback&id_token_hint=secret-hint'
function pendingLogin(options: LoginOptions): Promise<LoginResult> {
  options.reporter?.line(handoff)
  return new Promise((_, reject) => {
    const abort = () => reject(new Error('cancelled'))
    if (options.signal?.aborted) abort()
    else options.signal?.addEventListener('abort', abort, { once: true })
  })
}

describe('account lifecycle Remote', () => {
  it('forgets a stale local registration without revocation and permits a fresh registration', async () => {
    const store = await signedInStore()
    const current = (await store.active())!
    const stale = { client_id: 'oaiapp_stale', ext_agent_host_id: current.ext_agent_host_id, workspaceLabel: 'Old' }
    await store.saveRegistration(stale)
    const logout = vi.fn(async () => ({ revoked: false }))
    const controller = new SiwcAccountController(new Context(), { store: () => store, agentNameHint: () => 'Test', auth: { login: pendingLogin, logout } })
    try {
      const result = await controller.removeWorkspace(stale.client_id, current.client_id)
      expect(result.workspaces?.map(w => w.clientId)).toEqual([current.client_id])
      expect(await store.active()).toEqual(current)
      expect(await store.account(stale.client_id)).toBeUndefined()
      expect(logout).not.toHaveBeenCalled()
      await store.saveRegistration({ ...stale, fresh: true, workspaceLabel: 'New' })
      expect((await store.account(stale.client_id))?.workspaceLabel).toBe('New')
    } finally { await controller.dispose() }
  })

  it('rejects stale deletion confirmations and never auto-selects the next account', async () => {
    const store = await signedInStore()
    const first = (await store.active())!
    const second = accountRecord({ clientId: 'oaiapp_b' })
    await store.saveSignIn(second)
    const controller = new SiwcAccountController(new Context(), { store: () => store, agentNameHint: () => 'Test' })
    try {
      await expect(controller.removeWorkspace(second.client_id, first.client_id)).rejects.toMatchObject({ code: 'ACCOUNT_CHANGED' })
      await expect(controller.removeWorkspace('__proto__', second.client_id)).rejects.toMatchObject({ code: 'UNKNOWN_ACCOUNT' })
      expect(await store.active()).toEqual(second)
      const removed = await controller.removeWorkspace(second.client_id, second.client_id)
      expect(removed.signedIn).toBe(false)
      expect(removed.account).toBeUndefined()
      expect(await store.account(first.client_id)).toEqual(first)
      expect((await controller.removeWorkspace(first.client_id, '')).workspaces).toEqual([])
    } finally { await controller.dispose() }
  })

  it('switches same-email registrations persistently and only returns safe picker fields', async () => {
    const store = await signedInStore()
    const a = (await store.active())!
    const b = accountRecord({ clientId: 'oaiapp_second', plan: false })
    await store.saveSignIn(b, { preserveActive: true })
    const ctx = new Context()
    const notify = vi.fn()
    ctx.on('llm/adapters-updated', notify)
    const reload = vi.fn()
    ctx.on('llm/models-updated', reload)
    const controller = new SiwcAccountController(ctx, { store: () => store, agentNameHint: () => 'Test', provider: () => 'test-route' })
    try {
      const state = await controller.renameWorkspace(b.client_id, '  另一个工作空间  ')
      expect(reload).toHaveBeenCalledExactlyOnceWith('test-route')
      expect(state.workspaces).toEqual([
        { clientId: a.client_id, email: a.email, planGranted: true, signedIn: true },
        { clientId: b.client_id, email: a.email, label: '另一个工作空间', planGranted: false, signedIn: true },
      ])
      expect(state.account?.clientId).toBe(a.client_id)
      const selected = await controller.switchWorkspace(b.client_id)
      expect(selected.account).toMatchObject({ clientId: b.client_id, planGranted: false })
      expect(notify).toHaveBeenCalledTimes(2)
      expect((await new AccountsStore(store.path).active())?.client_id).toBe(b.client_id)
      await expect(controller.signOut(a.client_id)).rejects.toMatchObject({ code: 'ACCOUNT_CHANGED' })
      await expect(controller.renameWorkspace(b.client_id, 'x'.repeat(49))).rejects.toMatchObject({ code: 'INVALID_WORKSPACE_LABEL' })
      await expect(controller.renameWorkspace('__proto__', 'x')).rejects.toMatchObject({ code: 'UNKNOWN_ACCOUNT' })
      await controller.renameWorkspace(b.client_id, '')
      expect((await store.account(b.client_id))?.workspaceLabel).toBeUndefined()
      await store.clearTokens(b.client_id)
      expect((await controller.getStatus()).signedIn).toBe(false)
      await controller.switchWorkspace(a.client_id)
      for (const id of ['unknown', 'constructor', b.client_id]) {
        await expect(controller.switchWorkspace(id)).rejects.toMatchObject({ code: 'REAUTH_REQUIRED' })
      }
      expect(await store.active()).toEqual(a)
    } finally { await controller.dispose() }
  })

  it('does not fall through to another signed-in workspace on disconnect or purge', async () => {
    const store = await signedInStore()
    const first = (await store.active())!
    const other = accountRecord({ clientId: 'oaiapp_other' })
    await store.saveSignIn(other, { preserveActive: true })
    const controller = new SiwcAccountController(new Context(), {
      store: () => store, agentNameHint: () => 'Test', auth: {
        login: pendingLogin,
        logout: async (target, id) => {
          expect(id).toBe(first.client_id)
          await target.clearTokens(id!)
          return { revoked: true }
        },
      },
    })
    try {
      await controller.signOut(first.client_id)
      expect((await controller.getStatus()).signedIn).toBe(false)
      await store.remove(first.client_id)
      expect(await store.active()).toBeUndefined()
      expect((await controller.getStatus()).workspaces).toHaveLength(1)
      await controller.switchWorkspace(other.client_id)
      expect(await store.active()).toEqual(other)
    } finally { await controller.dispose() }
  })

  it('starts fresh OAuth for Add and prevents switching while waiting for consent', async () => {
    const store = await signedInStore()
    const login = vi.fn(pendingLogin)
    const controller = new SiwcAccountController(new Context(), { store: () => store, agentNameHint: () => 'Test', auth: { login, logout: async () => ({ revoked: false }) } })
    try {
      const result = await controller.startSignIn(undefined, 'Second')
      await expect(controller.removeWorkspace('oaiapp_test', 'oaiapp_test')).rejects.toMatchObject({ code: 'LOGIN_IN_PROGRESS' })
      expect(login.mock.calls[0]![0]).toMatchObject({ clientId: undefined, preserveActive: true, workspaceLabel: 'Second' })
      await expect(controller.switchWorkspace('oaiapp_test')).rejects.toMatchObject({ code: 'LOGIN_IN_PROGRESS' })
      expect((await controller.cancelSignIn(result.id)).account?.clientId).toBe('oaiapp_test')
    } finally { await controller.dispose() }
  })

  it('redacts credentials and handoff hints, then settles a cancelled attempt', async () => {
    const store = await signedInStore()
    const controller = new SiwcAccountController(new Context(), { store: () => store, agentNameHint: () => 'Test', auth: { login: pendingLogin, logout: async () => ({ revoked: false }) } })
    try {
      const start = await controller.startSignIn()
      expect(start.authorizationUrl).not.toContain('secret-hint')
      expect(start.authorizationUrl).not.toContain('id_token_hint')
      const status = await controller.getStatus()
      expect(status.signedIn).toBe(true)
      const wire = JSON.stringify(status)
      expect(wire).not.toContain('at-1')
      expect(wire).not.toContain('rt-1')
      expect(wire).not.toContain('idt-1')
      expect((await controller.cancelSignIn(start.id)).attempt?.phase).toBe('cancelled')
    } finally { await controller.dispose() }
  })

  it('excludes concurrent sign-in and sign-out while logout mutates the account', async () => {
    const store = await signedInStore()
    let finish!: () => void
    const controller = new SiwcAccountController(new Context(), { store: () => store, agentNameHint: () => 'Test', auth: {
      login: pendingLogin,
      logout: async () => { await new Promise<void>(resolve => { finish = resolve }); return { revoked: false } },
    } })
    const pending = controller.signOut()
    await expect(controller.startSignIn()).rejects.toMatchObject({ code: 'SIGN_OUT_IN_PROGRESS' })
    await expect(controller.signOut()).rejects.toMatchObject({ code: 'SIGN_OUT_IN_PROGRESS' })
    finish()
    await pending
    expect((await controller.startSignIn()).authorizationUrl).toContain('auth.openai.com')
    await controller.dispose()
  })
})


describe('status spend disclosure', () => {
  it('exposes the token-free local spend meter once usage is recorded', async () => {
    const store = await signedInStore()
    const controller = new SiwcAccountController(new Context(), { store: () => store, agentNameHint: () => 'Test', auth: { login: pendingLogin, logout: async () => ({ revoked: false }) } })
    try {
      expect((await controller.getStatus()).account?.usage).toBeUndefined()
      const account = (await store.active())!
      await store.recordUsage(account, { inputTokens: 60, outputTokens: 20, cacheReadTokens: 40, reasoningTokens: 8 })
      const status = await controller.getStatus()
      expect(status.account?.usage).toMatchObject({ requests: 1, inputTokens: 60, cacheReadTokens: 40, outputTokens: 20, reasoningTokens: 8 })
      const wire = JSON.stringify(status)
      expect(wire).not.toContain('at-1')
      expect(wire).not.toContain('rt-1')
    } finally { await controller.dispose() }
  })
})

import { SIWC_ACCOUNT_REMOTE } from '../src/client/account-remote.ts'
import { modelCatalogEndpoint } from '../src/oauth.ts'

describe('RPC catalog projection privacy, refreshCatalog, and strict zod codecs (D7)', () => {
  it('getStatus never exposes raw or base_instructions and projects SafeCatalogModel + usageWindow', async () => {
    const store = await signedInStore()
    const account = (await store.active())!
    await store.saveModels(
      account,
      modelCatalogEndpoint(),
      [{
        slug: 'gpt-safe',
        displayName: 'GPT Safe',
        contextWindow: 272000,
        maxContextWindow: 872000,
        reasoningEfforts: ['low', 'high'],
        serviceTiers: [{ id: 'priority' }],
        visibility: 'list',
        raw: { slug: 'gpt-safe', base_instructions: 'SECRET_BASE_INSTRUCTIONS_DO_NOT_LEAK' },
      }],
      { fetchedAt: 1_730_000_000_000 },
    )
    await store.recordUsageWindow(account, {
      capturedAt: '2026-12-02T00:00:00.000Z',
      primary: { usedPercent: 25, windowMinutes: 300 },
      headers: { 'x-codex-primary-used-percent': '25' },
    })
    const controller = new SiwcAccountController(new Context(), {
      store: () => store,
      agentNameHint: () => 'Test',
      auth: { login: pendingLogin, logout: async () => ({ revoked: false }) },
    })
    try {
      const status = await controller.getStatus()
      const wire = JSON.stringify(status)
      expect(wire).not.toContain('SECRET_BASE_INSTRUCTIONS_DO_NOT_LEAK')
      expect(wire).not.toContain('base_instructions')
      expect(status.account?.catalog).toEqual([{
        slug: 'gpt-safe',
        displayName: 'GPT Safe',
        contextWindow: 272000,
        maxContextWindow: 872000,
        efforts: ['low', 'high'],
        fastAvailable: true,
        visibility: 'list',
      }])
      expect(status.account?.catalogUpdatedAt).toBe(new Date(1_730_000_000_000).toISOString())
      expect(status.account?.usageWindow?.primary?.usedPercent).toBe(25)

      // Strict zod codec parses valid payload and rejects leaked raw/base_instructions
      const getStatusCodec = SIWC_ACCOUNT_REMOTE.descriptors.find(d => d.method === 'getStatus')!.result.create()
      expect(() => getStatusCodec.parse(status)).not.toThrow()
      const poisoned = structuredClone(status)
      ;(poisoned.account!.catalog![0] as unknown as Record<string, unknown>).raw = { base_instructions: 'leak' }
      expect(() => getStatusCodec.parse(poisoned)).toThrow()
    } finally { await controller.dispose() }
  })

  it('refreshCatalog handles merge-per-slug, 304 notModified, and empty-catalog guard', async () => {
    const store = await signedInStore()
    const account = (await store.active())!
    await store.saveModels(account, modelCatalogEndpoint(), [{
      slug: 'gpt-rich',
      displayName: 'GPT Rich',
      contextWindow: 272000,
      reasoningEfforts: ['low', 'high'],
      serviceTiers: [{ id: 'priority' }],
      unsupportedServiceTiers: ['priority'],
      raw: { base_instructions: 'SECRET_SYS_PROMPT' },
    }], { etag: 'W/"v1"' })

    let mode: 'thin' | '304' | 'empty' = 'thin'
    vi.stubGlobal('fetch', vi.fn(async () => {
      if (mode === '304') return new Response(null, { status: 304, headers: { etag: 'W/"v2"' } })
      if (mode === 'empty') return Response.json({ models: [] })
      return Response.json({ data: [{ id: 'gpt-rich' }] })
    }))

    const controller = new SiwcAccountController(new Context(), {
      store: () => store,
      agentNameHint: () => 'Test',
      auth: { login: pendingLogin, logout: async () => ({ revoked: false }) },
    })
    try {
      const s1 = await controller.refreshCatalog()
      expect(s1.account?.catalog?.[0]).toMatchObject({
        slug: 'gpt-rich',
        displayName: 'GPT Rich',
        contextWindow: 272000,
        efforts: ['low', 'high'],
        fastAvailable: false,
      })
      expect(JSON.stringify(s1)).not.toContain('SECRET_SYS_PROMPT')

      mode = '304'
      const s2 = await controller.refreshCatalog()
      expect(s2.account?.catalog?.length).toBe(1)
      expect((await store.active())?.modelsEtag).toBe('W/"v2"')

      mode = 'empty'
      const s3 = await controller.refreshCatalog()
      expect(s3.account?.catalog?.length).toBe(1)
    } finally {
      vi.unstubAllGlobals()
      await controller.dispose()
    }
  })
})
