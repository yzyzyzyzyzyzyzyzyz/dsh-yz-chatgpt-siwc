export type ProxyMode = 'system' | 'direct' | 'http' | 'socks5';
interface Settings {
    proxyMode?: string;
    proxyAddress?: string;
}
type Route = {
    mode: 'direct';
} | {
    mode: 'http' | 'socks5';
    uri: string;
};
interface SystemSettings {
    enabled: boolean;
    server?: string;
    bypass?: string;
    pac?: boolean;
}
export declare function configuredRoute({ proxyMode, proxyAddress }: Settings): Route | undefined;
/** Only read the Internet Settings values used by the current Windows user. */
declare function systemSettings(): Promise<SystemSettings>;
export declare function systemRoute(settings: SystemSettings, hostname: string): Route;
/** Reuse connections within this plugin instance; drain old pools on settings changes. */
export declare class PluginNetwork {
    private readonly settings;
    private readonly detect;
    private cached?;
    private pool?;
    private disposed;
    constructor(settings: () => Settings, detect?: typeof systemSettings);
    private route;
    readonly fetch: typeof fetch;
    dispose(): void;
    /** Draft-only connectivity check. No account lookup, headers, API keys, redirects or chat requests. */
    test(mode: string, address: string): Promise<string>;
}
export {};
