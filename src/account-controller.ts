/**
 * Host Remote for the plugin's file-backed SIWC account lifecycle.
 *
 * M7: the sign-in attempt state machine lives in the host-free core session
 * engine (`core/account/session.ts`). This Typert class is a façade: it wires the
 * real host mechanisms (node:crypto randomUUID, ctx.emit, ctx.logger, oauth
 * login/logout, doctorReport, the store predicates) into the session by reference
 * and keeps the `@Remote` surface and filename (the vitest decorator transform
 * targets `/src/account-controller.ts`).
 */
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { LoginOptions, LoginResult } from './oauth.ts'
import { ensureAccessToken, fetchModels, login, logout, modelCatalogEndpoint } from './oauth.ts'
import type { SiwcAccountStatus, SiwcSignInStart, SiwcSignOutResult } from 'siwc-core/account-types'
import { mergeCatalogModels } from 'siwc-core/catalog'
import { doctorReport } from './doctor.ts'
import { AccountsStore, isSignedIn, planGranted } from './store.ts'
import type { CatalogModel, SiwcAccountsStore } from './store.ts'
import { SiwcAccountSession } from 'siwc-core/core/account/session'
import type { PluginNetwork } from './proxy.ts'

export interface SiwcAccountControllerOptions {
  network?: Pick<PluginNetwork, 'fetch' | 'test'>
  store: () => AccountsStore
  agentNameHint: () => string
  apiBaseUrl?: () => string | undefined
  provider?: () => string
  refreshCatalog?: () => Promise<CatalogModel[]>
  refreshWorkspaceCatalogs?: () => Promise<void>
  auth?: { login: (options: LoginOptions) => Promise<LoginResult>; logout: (store: SiwcAccountsStore, clientId?: string) => Promise<SiwcSignOutResult> }
}

export class SiwcAccountController extends TypertRemoteService {
  private readonly session: SiwcAccountSession
  private readonly network: SiwcAccountControllerOptions['network']
  private probing = false
  constructor(ctx: Context, options: SiwcAccountControllerOptions) {
    super(ctx, 'siwcAccount')
    this.network = options.network
    const overrides = options.network ? { fetchFn: options.network.fetch } : undefined
    this.session = new SiwcAccountSession({
      store: options.store,
      agentNameHint: options.agentNameHint,
      auth: options.auth ?? {
        login: input => login({ ...input, overrides }),
        logout: (store, clientId) => logout(store, { clientId, overrides }),
      },
      newId: () => randomUUID(),
      emit: () => {
        this.ctx.emit('llm/adapters-updated')
        if (options.provider) this.ctx.emit('llm/models-updated', options.provider())
      },
      log: (level, text) => this.log(level, text),
      isSignedIn,
      planGranted,
      doctorReport,
      refreshCatalog: options.refreshWorkspaceCatalogs ?? (async () => {
        const store = options.store()
        const { account, accessToken } = await ensureAccessToken(store, { overrides })
        const base = options.apiBaseUrl?.()
        const endpoint = modelCatalogEndpoint(base)
        if (options.refreshCatalog !== undefined) {
          const models = await options.refreshCatalog()
          if (models.length === 0 && (account.models?.length ?? 0) > 0) return
          const merged = mergeCatalogModels(account.models, models)
          await store.saveModels(account, endpoint, merged)
          return
        }
        const fetched = await fetchModels(accessToken, { ...overrides, apiBaseUrl: base, etag: account.modelsEtag })
        if (fetched.notModified) {
          const lastGood = account.models ?? []
          await store.saveModels(account, endpoint, lastGood, { etag: fetched.etag })
          return
        }
        if (fetched.models.length === 0 && (account.models?.length ?? 0) > 0) return
        const merged = mergeCatalogModels(account.models, fetched.models)
        await store.saveModels(account, endpoint, merged, { etag: fetched.etag })
      }),
    })
  }

  @Remote
  async testProxy(mode: string, address: string): Promise<string> {
    if (this.probing || !this.network) return 'failed'
    if (typeof mode !== 'string' || typeof address !== 'string') return 'invalid'
    this.probing = true
    try { return await this.network.test(mode, address) }
    catch { return 'failed' }
    finally { this.probing = false }
  }

  @Remote
  async getStatus(): Promise<SiwcAccountStatus> {
    return this.session.getStatus()
  }

  @Remote
  async refreshCatalog(): Promise<SiwcAccountStatus> {
    return this.session.refreshCatalog()
  }

  @Remote
  async startSignIn(clientId?: string, label?: string): Promise<SiwcSignInStart> {
    return this.session.startSignIn(clientId, label)
  }

  @Remote
  async switchWorkspace(clientId: string): Promise<SiwcAccountStatus> {
    return this.session.switchWorkspace(clientId)
  }

  @Remote
  async removeWorkspace(clientId: string, expectedActiveId: string): Promise<SiwcAccountStatus> {
    return this.session.removeWorkspace(clientId, expectedActiveId)
  }

  @Remote
  async renameWorkspace(clientId: string, label: string): Promise<SiwcAccountStatus> {
    return this.session.renameWorkspace(clientId, label)
  }

  @Remote
  async cancelSignIn(attemptId: string): Promise<SiwcAccountStatus> {
    return this.session.cancelSignIn(attemptId)
  }

  @Remote
  async signOut(clientId?: string): Promise<SiwcSignOutResult> {
    return this.session.signOut(clientId)
  }

  /** Token-free diagnostics (same report as `dsh-chatgpt-siwc doctor`). */
  @Remote
  async diagnose(): Promise<Record<string, unknown>> {
    return this.session.diagnose()
  }

  async dispose(): Promise<void> {
    return this.session.dispose()
  }

  private log(level: 'info' | 'warn', text: string): void {
    try {
      const logger = (this.ctx as unknown as { logger?: unknown }).logger
      const fn = logger !== null && typeof logger === 'object' ? Reflect.get(logger, level) : undefined
      if (typeof fn === 'function') fn.call(logger, `dsh-chatgpt-siwc: ${text}`)
    } catch { /* diagnostics never break sign-in */ }
  }
}
