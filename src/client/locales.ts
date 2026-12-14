/**
 * Copy for the ChatGPT SIWC card, in the two locales the harness ships.
 *
 * The card's own copy plus the plugin's error vocabulary (from
 * `../locales/errors.ts`), each error key prefixed `err` (`planNotGranted`
 * → `errPlanNotGranted`), so an account error renders through `ctx.locale`
 * in the active language. Both dictionaries are registered together as
 * `ctx.locale.register(NS, { zh, en })`; templates use the host's `{name}`
 * placeholders.
 *
 * @module dsh-chatgpt-siwc/client/locales
 */

import { errorEn, errorZh, type ErrorMessageKey } from 'siwc-core/locales/errors'

/** The card dictionary key an error message key renders under. */
export type SiwcErrorLocaleKey = `err${Capitalize<ErrorMessageKey>}`

/** Map an error message key to its card dictionary key. */
export function errorLocaleKey(key: ErrorMessageKey): SiwcErrorLocaleKey {
  return `err${key.charAt(0).toUpperCase()}${key.slice(1)}` as SiwcErrorLocaleKey
}

function prefixErrors(dictionary: Readonly<Record<ErrorMessageKey, string>>): Record<SiwcErrorLocaleKey, string> {
  const out = {} as Record<SiwcErrorLocaleKey, string>
  for (const key of Object.keys(dictionary) as ErrorMessageKey[]) out[errorLocaleKey(key)] = dictionary[key]
  return out
}

/** The card's own English copy. */
export const cardEn = {
  title: 'ChatGPT — Sign in with ChatGPT',
  summary: 'Connect your account through Sign in with ChatGPT, then choose an available model in the host.',
  unavailable: "This plugin's configuration is not served by this host.",
  readOnly: 'This deployment stores settings read-only; edit the profile configuration instead.',
  save: 'Save',
  saving: 'Saving…',
  saveFailed: 'The save did not land; the drafts were kept.',
  overridden: 'overridden',
  reset: 'reset',
  invalidText: 'This value is not accepted here.',
  proxyModeLabel: 'Network proxy',
  proxySystem: 'Use system settings (default)', proxyDirect: 'Direct connection',
  proxyHttp: 'Manual HTTP proxy', proxySocks: 'Manual SOCKS5 proxy',
  proxySystemHint: 'Uses the static Windows proxy or HTTPS_PROXY / HTTP_PROXY on other systems. PAC scripts are not supported. No address required.',
  proxyDirectHint: 'This plugin connects directly, ignoring proxy settings. System-wide VPN routing may still apply.',
  proxyManualHint: 'Use a trusted proxy. This setting applies only to the ChatGPT plugin.',
  proxyAddressLabel: 'Proxy address (required)',
  proxyAddressHint: 'Enter host:port, e.g. 127.0.0.1:7890 or [::1]:7890. Do not include a scheme, credentials or path.',
  proxyInvalid: 'Enter host:port with port 1–65535, e.g. 127.0.0.1:7890. No scheme, credentials or path.',
  proxyTest: 'Test connection', proxyTesting: 'Testing connection…',
  proxyTestHint: 'Tests the current draft without saving. Select Save below to apply changes.',
  proxyConnectedDirect: 'Connected to OpenAI directly.', proxyConnectedHttp: 'Connected to OpenAI via HTTP proxy.',
  proxyConnectedSocks: 'Connected to OpenAI via SOCKS5 proxy.',
  proxyFailed: 'Connection failed. Check the network and proxy settings, then retry.',
  proxyUnsupported: 'The system proxy cannot be used. Select a manual proxy or direct connection.',
  providerLabel: 'Provider route',
  providerHint: 'The route name harness configs select this provider by.',
  agentNameHintLabel: 'App name at registration',
  agentNameHintHint: 'Shown on the first sign-in consent screen. Use one name consistently across installs.',
  effortLabel: 'Default reasoning effort',
  effortHint: 'Applied when a call names no effort. Empty keeps the model default. Supported levels vary by model.',
  effortDefault: '(model default)',
  serviceTierLabel: 'Service tier',
  serviceTierHint: 'Default omits service_tier. Fast (priority) requests 2x speed when supported and may burn ChatGPT plan usage faster.',
  serviceTierDefault: '(default)',
  serviceTierOptionDefault: 'default (standard speed)',
  serviceTierOptionPriority: 'priority — Fast (2x speed, higher plan usage burn)',
  contextBudgetLabel: 'Context budget (tokens)',
  contextBudgetHint: 'Optional global token cap. Never exceeds a model’s disclosed catalog context window.',
  invalidContextBudget: 'Enter a positive whole number of tokens, or leave empty.',
  includeHiddenModelsLabel: 'Include hidden catalog models',
  includeHiddenModelsHint: 'Show models marked hidden in the account catalog (non-chat utility slugs stay excluded unless overridden).',
  modelOverridesLabel: 'Per-model overrides (JSON)',
  modelOverridesHint: 'Optional JSON map of model id to { "contextWindow": number, "efforts": string[] }. Leave empty to clear.',
  invalidModelOverrides: 'Enter a valid JSON object with positive integer contextWindow and/or supported effort names.',
  apiBaseUrlLabel: 'API base URL',
  apiBaseUrlHint: 'The public API base the plan token is scoped to.',
  storePathLabel: 'Accounts file',
  storePathHint: 'Where SIWC accounts are stored; empty uses the Harness home default.',
  signInTitle: 'Sign-in',
  signInBody: 'Use the account panel above to sign in in your browser and approve plan access. You can also run dsh-chatgpt-siwc login in a terminal.',
  wsTitle: 'Workspaces', wsAdd: 'Add workspace', wsLabel: 'Local label, e.g. Design', wsCurrent: 'Default',
  wsDelete: 'Remove', wsDeleteTitle: 'Remove this local login?', wsDeleteConfirm: 'Remove from device',
  wsEmpty: 'No local registrations. Choose Sign in with ChatGPT to add the first workspace.',
  wsDeleteBody: 'Removes the local credentials, label, model cache and usage history for this registration. This does not delete the ChatGPT workspace or revoke access at OpenAI.',
  wsDeleteCurrent: 'This is the default workspace. Select another model or set a new default after removal.',
  wsReconnectHint: 'When reconnecting, choose the original account and workspace. If that registration no longer works, remove its local entry and add the workspace again.',
  wsRename: 'Edit label', wsSwitch: 'Set default', wsContinue: 'Continue in browser', wsCancel: 'Cancel', wsSave: 'Save label',
  wsAddHint: 'Choose the account and workspace in the browser. This label is local only. Adding a login keeps your current connection selected.',
  wsScope: 'Choose the workspace badge beside a model in chat. Only Default follows the shared setting. Start a new chat to keep history and attachments separate.',
  manageUsage: 'Manage usage (ChatGPT settings)',

  localBurn: 'Local spend meter (provider-reported, recorded here): {requests} requests · {input} input · {cached} cached read · {output} output tokens.',
  cacheHitRate: 'Cache hit: {pct}%.',
  localBurnNote: 'A local record of what this app spent — not the remaining plan budget.',
  catalogTitle: 'Cached model catalog',
  catalogUpdatedAt: 'Updated {time}',
  refreshCatalog: 'Refresh all workspaces',
  catalogEmpty: 'No cached models yet. Refresh all workspaces to update the catalogs.',
  catalogColModel: 'Model',
  catalogColContext: 'Context',
  catalogColMaxContext: 'Max (recorded fact)',
  catalogColEfforts: 'Efforts',
  catalogColTier: 'Tier / Visibility',
  catalogFastBadge: 'Fast',
  catalogHiddenBadge: 'Hidden',
  usageWindowTitle: 'Observed usage window (passive response headers)',
  usageWindowCaptured: 'Captured {time}',
  usageWindowPrimary: 'Primary window',
  usageWindowSecondary: 'Secondary window',
  usageWindowUsed: '{pct}% used',
  usageWindowMinutes: '{minutes}m window',
  usageWindowReset: 'resets in {seconds}s',

  signInFailed: 'Sign-in could not be completed. Try again.',
  failedAt: 'Stopped at: {stage}', stageListening: 'starting the local listener', stageAuthorize: 'waiting for ChatGPT approval', stageCallback: 'receiving the approval', stageRegistered: 'app registered', stageExchange: 'exchanging the approval for access', stageVerify: 'verifying your identity', stageSave: 'saving the account', stageDone: 'done',
  accountTitle: 'ChatGPT account', accountDescription: 'Connect your account to use its plan in this host.', connected: 'Connected', disconnected: 'Not connected', loading: 'Checking account…', planReady: 'Plan access ready', planMissing: 'Plan access not available', waitingForSignIn: 'Complete sign-in in the browser window.', openSignIn: 'Open sign-in page', cancelSignIn: 'Cancel sign-in', refresh: 'Refresh status', working: 'Working…', signIn: 'Sign in with ChatGPT', reauthorize: 'Reconnect account', signOut: 'Disconnect', signOutConfirmTitle: 'Disconnect this account?', signOutConfirmBody: 'Only this workspace will be disconnected. The plugin will attempt revocation and clear local tokens, keeping the label and registration for reconnection.', keepConnected: 'Keep connected', tokenRefreshes: 'Current access expires',
} as const

/** The card's own keys (without the error vocabulary). */
export type SiwcCardOwnKey = keyof typeof cardEn

/** Every key this card's dictionary carries. */
export type SiwcCardLocaleKey = SiwcCardOwnKey | SiwcErrorLocaleKey

/** The card's own Simplified Chinese copy. */
export const cardZh: Record<SiwcCardOwnKey, string> = {
  title: 'ChatGPT — 通过 ChatGPT 登录',
  summary: '通过 Sign in with ChatGPT 连接账户，然后在主机中选择可用模型。',
  unavailable: '当前主机未提供此插件的配置。',
  readOnly: '此部署的设置为只读；请改为编辑 profile 配置。',
  save: '保存',
  saving: '保存中…',
  saveFailed: '保存未生效；草稿已保留。',
  overridden: '已覆盖',
  reset: '重置',
  invalidText: '该值不被接受。',
  proxyModeLabel: '网络代理',
  proxySystem: '跟随系统代理（默认）', proxyDirect: '直接连接',
  proxyHttp: '手动设置 HTTP 代理', proxySocks: '手动设置 SOCKS5 代理',
  proxySystemHint: 'Windows 使用系统静态代理，其他系统读取 HTTPS_PROXY / HTTP_PROXY 环境变量。不支持 PAC 脚本，无需填写地址。',
  proxyDirectHint: '插件不使用代理。系统级 VPN 或虚拟网卡仍可能接管连接。',
  proxyManualHint: '请仅使用可信代理。此设置只影响 ChatGPT 插件。',
  proxyAddressLabel: '代理地址（必填）',
  proxyAddressHint: '仅填写主机和端口，例如 127.0.0.1:7890 或 [::1]:7890。请勿填写协议、账户、密码或路径。',
  proxyInvalid: '请填写主机和端口，例如 127.0.0.1:7890。端口范围为 1–65535，不能包含协议、凭据或路径。',
  proxyTest: '测试连接', proxyTesting: '正在测试连接…',
  proxyTestHint: '可直接测试当前草稿，不会自动保存。要应用更改，请点击下方“保存”。',
  proxyConnectedDirect: '已直连 OpenAI。', proxyConnectedHttp: '已通过 HTTP 代理连接 OpenAI。',
  proxyConnectedSocks: '已通过 SOCKS5 代理连接 OpenAI。',
  proxyFailed: '连接失败，请检查网络与代理设置后重试。',
  proxyUnsupported: '无法使用系统代理，请改用手动代理或直接连接。',
  providerLabel: '提供方路由',
  providerHint: 'harness 配置选择此提供方时使用的路由名。',
  agentNameHintLabel: '注册时的应用名称',
  agentNameHintHint: '显示在首次登录的授权确认页。跨安装请保持同一名称。',
  effortLabel: '默认推理力度',
  effortHint: '调用未指定力度时采用。留空则使用模型默认。支持的级别因模型而异。',
  effortDefault: '（模型默认）',
  serviceTierLabel: '服务层级',
  serviceTierHint: '默认（default）不发送 service_tier。快速（priority）在模型支持时提供 2 倍速度，但可能会更快消耗你的 ChatGPT 套餐额度。',
  serviceTierDefault: '（默认）',
  serviceTierOptionDefault: 'default（标准速度）',
  serviceTierOptionPriority: 'priority — 快速（2 倍速度，消耗额度更快）',
  contextBudgetLabel: '上下文预算（tokens）',
  contextBudgetHint: '可选的全局 token 上限，不会超过模型目录公开的上下文窗口。',
  invalidContextBudget: '请输入正整数 token 数量，或留空。',
  includeHiddenModelsLabel: '包含隐藏的目录模型',
  includeHiddenModelsHint: '显示账户目录中标记为隐藏的模型（除非在覆盖项中显式指定，否则仍排除非对话工具模型）。',
  modelOverridesLabel: '单模型覆盖配置（JSON）',
  modelOverridesHint: '可选的 JSON 对象，键为模型 ID，值为 { "contextWindow": 数字, "efforts": 字符串数组 }。留空即可清除。',
  invalidModelOverrides: '请输入合法的 JSON 对象，包含正整数 contextWindow 和/或受支持的推理力度名称。',
  apiBaseUrlLabel: 'API 基础 URL',
  apiBaseUrlHint: '套餐令牌所绑定到的公共 API 基址。',
  storePathLabel: '账户文件',
  storePathHint: 'SIWC 账户的存储位置；留空使用 Harness 主目录默认值。',
  signInTitle: '登录',
  signInBody: '使用上方账户面板在浏览器中登录，并授权套餐访问。你也可以在终端运行 dsh-chatgpt-siwc login。',
  wsTitle: '工作空间', wsAdd: '添加工作空间', wsLabel: '本地备注，例如：设计组', wsCurrent: '默认',
  wsDelete: '删除', wsDeleteTitle: '删除这条本机登录记录？', wsDeleteConfirm: '确认从本机删除',
  wsEmpty: '还没有本机登录记录。点击“使用 ChatGPT 登录”即可添加第一个工作空间。',
  wsDeleteBody: '仅清除这条记录的本地凭据、备注、模型缓存和用量统计。不会删除 ChatGPT 工作空间，也不会撤销 OpenAI 端的授权。',
  wsDeleteCurrent: '这是默认工作空间。删除后，请另选模型或设置新的默认工作空间。',
  wsReconnectHint: '重新连接时，请选择原来的账户和工作空间。如果旧授权已失效，可以删除对应的本机记录，再重新添加工作空间。',
  wsRename: '修改备注', wsSwitch: '设为默认', wsContinue: '在浏览器中继续', wsCancel: '取消', wsSave: '保存备注',
  wsAddHint: '备注只用于本地辨认，请在浏览器中选择目标账户和工作空间。添加不会替换当前登录。',
  wsScope: '在模型列表中按模型名旁的账户标签选择工作空间。只有“默认”项跟随默认设置。若要隔离历史消息和附件，请新建会话。',
  manageUsage: '管理用量（ChatGPT 设置）',

  localBurn: '本地用量计（提供方报告、本地记录）：{requests} 次请求 · {input} 输入 · {cached} 缓存读取 · {output} 输出 tokens。',
  cacheHitRate: '缓存命中率：{pct}%。',
  localBurnNote: '这是本应用消耗的本地记录，不是套餐剩余额度。',
  catalogTitle: '缓存模型目录',
  catalogUpdatedAt: '更新于 {time}',
  refreshCatalog: '刷新所有工作空间',
  catalogEmpty: '暂无缓存模型。点击“刷新所有工作空间”即可更新模型目录。',
  catalogColModel: '模型',
  catalogColContext: '上下文窗口',
  catalogColMaxContext: '最大窗口（记录值）',
  catalogColEfforts: '推理力度',
  catalogColTier: '层级 / 可见性',
  catalogFastBadge: '快速',
  catalogHiddenBadge: '隐藏',
  usageWindowTitle: '观测到的用量窗口（被动响应头）',
  usageWindowCaptured: '记录于 {time}',
  usageWindowPrimary: '主窗口',
  usageWindowSecondary: '次窗口',
  usageWindowUsed: '已用 {pct}%',
  usageWindowMinutes: '{minutes} 分钟窗口',
  usageWindowReset: '{seconds} 秒后重置',

  signInFailed: '登录未能完成，请重试。',
  failedAt: '停在：{stage}', stageListening: '启动本地监听', stageAuthorize: '等待 ChatGPT 授权', stageCallback: '接收授权结果', stageRegistered: '应用已注册', stageExchange: '用授权换取访问令牌', stageVerify: '验证身份', stageSave: '保存账户', stageDone: '完成',
  accountTitle: 'ChatGPT 账户', accountDescription: '连接账户后即可在此主机使用套餐。', connected: '已连接', disconnected: '未连接', loading: '正在检查账户…', planReady: '套餐访问已就绪', planMissing: '套餐访问不可用', waitingForSignIn: '请在浏览器窗口完成登录。', openSignIn: '打开登录页面', cancelSignIn: '取消登录', refresh: '刷新状态', working: '处理中…', signIn: '使用 ChatGPT 登录', reauthorize: '重新连接账户', signOut: '断开连接', signOutConfirmTitle: '断开此账户？', signOutConfirmBody: '仅断开当前工作空间。插件将尝试撤销授权并清除本地令牌，保留备注和注册信息，方便重新连接。', keepConnected: '保持连接', tokenRefreshes: '当前访问令牌到期时间',
}

/** The registered English dictionary. */
export const en: Record<SiwcCardLocaleKey, string> = { ...cardEn, ...prefixErrors(errorEn) }

/** The registered Simplified Chinese dictionary. */
export const zh: Record<SiwcCardLocaleKey, string> = { ...cardZh, ...prefixErrors(errorZh) }
