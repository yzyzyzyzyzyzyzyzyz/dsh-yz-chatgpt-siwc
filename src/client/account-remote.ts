/** Package-owned typed Remote contract for the token-free account panel. */
import { z } from 'zod'
import type { RemoteResult, TypertRemoteContribution, TypertRemoteNamespace, TypertRemoteNamespaceMap } from '@deepseek-ai/dsh-typert-protocol'
import type { SiwcAccountStatus, SiwcSignInStart, SiwcSignOutResult } from 'siwc-core/account-types'

const usage = () => z.object({
  requests: z.number(),
  inputTokens: z.number(),
  cacheReadTokens: z.number(),
  outputTokens: z.number(),
  reasoningTokens: z.number(),
  since: z.string(),
  lastAt: z.string(),
}).strict()
const safeCatalogModel = () => z.object({
  slug: z.string(),
  displayName: z.string(),
  contextWindow: z.number().optional(),
  maxContextWindow: z.number().optional(),
  efforts: z.array(z.string()),
  fastAvailable: z.boolean(),
  visibility: z.string().optional(),
}).strict()
const usageWindowBucket = () => z.object({
  usedPercent: z.number().optional(),
  windowMinutes: z.number().optional(),
  resetAfterSeconds: z.number().optional(),
  resetAt: z.string().optional(),
}).strict()
const usageWindow = () => z.object({
  capturedAt: z.string(),
  primary: usageWindowBucket().optional(),
  secondary: usageWindowBucket().optional(),
  headers: z.record(z.string(), z.string()),
}).strict()
const identity = () => z.object({
  email: z.string().optional(),
  name: z.string().optional(),
  clientId: z.string(),
  scopes: z.array(z.string()),
  planGranted: z.boolean(),
  accessTokenExpiresAt: z.string().optional(),
  usage: usage().optional(),
  catalog: z.array(safeCatalogModel()).optional(),
  catalogUpdatedAt: z.string().optional(),
  usageWindow: usageWindow().nullable().optional(),
}).strict()
const attempt = () => z.object({
  id: z.string(),
  phase: z.enum(['waiting', 'succeeded', 'failed', 'cancelled']),
  authorizationUrl: z.string().optional(),
  error: z.string().optional(),
  code: z.string().optional(),
  stage: z.enum(['listening', 'authorize', 'callback', 'registered', 'exchange', 'verify', 'save', 'done']).optional(),
}).strict()
const workspace = () => z.object({
  clientId: z.string(), label: z.string().optional(), email: z.string().optional(), name: z.string().optional(),
  signedIn: z.boolean(), planGranted: z.boolean(),
}).strict()
const status = () => z.object({ signedIn: z.boolean(), account: identity().optional(), attempt: attempt().optional(), workspaces: z.array(workspace()).optional() }).strict()
const start = () => z.object({ id: z.string(), authorizationUrl: z.string().url() }).strict()
const signout = () => z.object({ revoked: z.boolean(), email: z.string().optional() }).strict()
export const proxyResult = () => z.enum(['direct', 'http', 'socks5', 'failed', 'invalid', 'unsupported'])
export type ProxyTestResult = z.infer<ReturnType<typeof proxyResult>>
const descriptor = (method: string, parameters: TypertRemoteContribution['descriptors'][number]['parameters'], result: () => z.ZodType) => ({
  id: `dsh-chatgpt-siwc#siwcAccount/${method}`, service: 'siwcAccount', namespace: 'siwcAccount', method,
  invocation: { kind: 'direct' as const }, parameters,
  result: { mode: 'strict' as const, typeSymbol: `dsh-chatgpt-siwc#siwcAccount/${method}:result`, create: result },
})
const stringParameter = (name: string, acceptsUndefined = false) => ({ name, wire: name, source: 'json' as const, ...(acceptsUndefined ? { acceptsUndefined: true as const } : {}), codec: { mode: 'strict' as const, typeSymbol: 'string', create: () => z.string() } })
export interface SiwcAccountRemote {
  testProxy(mode: string, address: string): Promise<RemoteResult<string>>
  getStatus(): Promise<RemoteResult<SiwcAccountStatus>>
  refreshCatalog(): Promise<RemoteResult<SiwcAccountStatus>>
  startSignIn(clientId?: string, label?: string): Promise<RemoteResult<SiwcSignInStart>>
  switchWorkspace(clientId: string): Promise<RemoteResult<SiwcAccountStatus>>
  removeWorkspace(clientId: string, expectedActiveId: string): Promise<RemoteResult<SiwcAccountStatus>>
  renameWorkspace(clientId: string, label: string): Promise<RemoteResult<SiwcAccountStatus>>
  cancelSignIn(attemptId: string): Promise<RemoteResult<SiwcAccountStatus>>
  signOut(clientId?: string): Promise<RemoteResult<SiwcSignOutResult>>
}
declare module '@deepseek-ai/dsh-typert-protocol' {
  interface TypertRemoteMap {
    'siwcAccount/testProxy': SiwcAccountRemote['testProxy']
    'siwcAccount/getStatus': SiwcAccountRemote['getStatus']
    'siwcAccount/refreshCatalog': SiwcAccountRemote['refreshCatalog']
    'siwcAccount/startSignIn': SiwcAccountRemote['startSignIn']
    'siwcAccount/switchWorkspace': SiwcAccountRemote['switchWorkspace']
    'siwcAccount/removeWorkspace': SiwcAccountRemote['removeWorkspace']
    'siwcAccount/renameWorkspace': SiwcAccountRemote['renameWorkspace']
    'siwcAccount/cancelSignIn': SiwcAccountRemote['cancelSignIn']
    'siwcAccount/signOut': SiwcAccountRemote['signOut']
  }
  interface TypertRemoteNamespaceMap { siwcAccount: TypertRemoteNamespace<'siwcAccount'> }
}
export const SIWC_ACCOUNT_REMOTE: TypertRemoteContribution = {
  package: 'dsh-chatgpt-siwc', descriptors: [
    descriptor('getStatus', [], status),
    descriptor('testProxy', [stringParameter('mode'), stringParameter('address')], proxyResult),
    descriptor('refreshCatalog', [], status),
    descriptor('startSignIn', [stringParameter('clientId', true), stringParameter('label', true)], start),
    descriptor('switchWorkspace', [stringParameter('clientId')], status),
    descriptor('removeWorkspace', [stringParameter('clientId'), stringParameter('expectedActiveId')], status),
    descriptor('renameWorkspace', [stringParameter('clientId'), stringParameter('label')], status),
    descriptor('cancelSignIn', [stringParameter('attemptId')], status),
    descriptor('signOut', [stringParameter('clientId', true)], signout),
  ],
}
export type SiwcAccountNamespace = TypertRemoteNamespaceMap['siwcAccount']
