import type { Context } from '@deepseek-ai/cordis';
import { TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import type { LoginOptions, LoginResult } from './oauth.ts';
import type { SiwcAccountStatus, SiwcSignInStart, SiwcSignOutResult } from 'siwc-core/account-types';
import { AccountsStore } from './store.ts';
import type { CatalogModel, SiwcAccountsStore } from './store.ts';
import type { PluginNetwork } from './proxy.ts';
export interface SiwcAccountControllerOptions {
    network?: Pick<PluginNetwork, 'fetch' | 'test'>;
    store: () => AccountsStore;
    agentNameHint: () => string;
    apiBaseUrl?: () => string | undefined;
    provider?: () => string;
    refreshCatalog?: () => Promise<CatalogModel[]>;
    refreshWorkspaceCatalogs?: () => Promise<void>;
    auth?: {
        login: (options: LoginOptions) => Promise<LoginResult>;
        logout: (store: SiwcAccountsStore, clientId?: string) => Promise<SiwcSignOutResult>;
    };
}
export declare class SiwcAccountController extends TypertRemoteService {
    private readonly session;
    private readonly network;
    private probing;
    constructor(ctx: Context, options: SiwcAccountControllerOptions);
    testProxy(mode: string, address: string): Promise<string>;
    getStatus(): Promise<SiwcAccountStatus>;
    refreshCatalog(): Promise<SiwcAccountStatus>;
    startSignIn(clientId?: string, label?: string): Promise<SiwcSignInStart>;
    switchWorkspace(clientId: string): Promise<SiwcAccountStatus>;
    removeWorkspace(clientId: string, expectedActiveId: string): Promise<SiwcAccountStatus>;
    renameWorkspace(clientId: string, label: string): Promise<SiwcAccountStatus>;
    cancelSignIn(attemptId: string): Promise<SiwcAccountStatus>;
    signOut(clientId?: string): Promise<SiwcSignOutResult>;
    /** Token-free diagnostics (same report as `dsh-chatgpt-siwc doctor`). */
    diagnose(): Promise<Record<string, unknown>>;
    dispose(): Promise<void>;
    private log;
}
