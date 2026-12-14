import type { SiwcAccountStatus, SiwcSignInStart, SiwcSignOutResult } from '../../account-types.ts';
import type { LoginOptions, LoginResult } from '../../oauth-types.ts';
import type { AccountRecord, SiwcAccountsStore } from '../../store-types.ts';
/** The real host mechanisms, injected by reference (no namesake copies). */
export interface SiwcSessionHost {
    store: () => SiwcAccountsStore;
    agentNameHint: () => string;
    auth: {
        login: (options: LoginOptions) => Promise<LoginResult>;
        logout: (store: SiwcAccountsStore, clientId?: string) => Promise<SiwcSignOutResult>;
    };
    newId: () => string;
    emit: () => void;
    log: (level: 'info' | 'warn', text: string) => void;
    isSignedIn: (account: AccountRecord | undefined) => account is AccountRecord;
    planGranted: (account: AccountRecord | undefined) => boolean;
    doctorReport: (store: SiwcAccountsStore) => Promise<Record<string, unknown>>;
    refreshCatalog?: () => Promise<void>;
}
export declare class SiwcAccountSession {
    private readonly host;
    private attempt;
    private signingOut;
    constructor(host: SiwcSessionHost);
    getStatus(): Promise<SiwcAccountStatus>;
    refreshCatalog(): Promise<SiwcAccountStatus>;
    private assertIdle;
    switchWorkspace(clientId: string): Promise<SiwcAccountStatus>;
    /** Forget only the selected local registration. Never revoke a remote workspace. */
    removeWorkspace(clientId: string, expectedActiveId: string): Promise<SiwcAccountStatus>;
    renameWorkspace(clientId: string, label: string): Promise<SiwcAccountStatus>;
    startSignIn(clientId?: string, label?: string): Promise<SiwcSignInStart>;
    cancelSignIn(attemptId: string): Promise<SiwcAccountStatus>;
    signOut(clientId?: string): Promise<SiwcSignOutResult>;
    /** Token-free diagnostics (same report as `dsh-chatgpt-siwc doctor`). */
    diagnose(): Promise<Record<string, unknown>>;
    dispose(): Promise<void>;
    private publicAttempt;
}
