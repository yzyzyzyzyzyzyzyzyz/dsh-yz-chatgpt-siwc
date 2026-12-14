/** Plugin-local network routing. Does not change the system or the global fetch dispatcher. */
import { execFile } from 'node:child_process';
import { isIP } from 'node:net';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Agent, ProxyAgent, Socks5ProxyAgent } from 'undici';
import { API_BASE_URL } from 'siwc-core/constants';
import { SiwcError } from 'siwc-core/errors';
const direct = { mode: 'direct' };
const execute = promisify(execFile);
function invalid() {
    throw new SiwcError('Invalid proxy settings. Use host:port without credentials.', 'INVALID_CONFIG');
}
function unsupported() {
    throw new SiwcError('Cannot use the system proxy. Choose a manual proxy or direct mode.', 'UNSUPPORTED_PROXY');
}
function manual(mode, address) {
    const match = /^(\[[0-9a-f:]+\]|[a-z0-9.-]+):(\d{1,5})$/iu.exec(address);
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 65535)
        return invalid();
    const host = match[1];
    if (host.startsWith('[') ? isIP(host.slice(1, -1)) !== 6
        : host.length > 253 || host.split('.').some(part => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/iu.test(part)))
        return invalid();
    const uri = `${mode}://${address}`;
    if (!URL.canParse(uri) || new URL(uri).hostname.toLowerCase() !== host.toLowerCase() && !host.startsWith('['))
        return invalid();
    return { mode, uri };
}
export function configuredRoute({ proxyMode = 'system', proxyAddress = '' }) {
    if (typeof proxyAddress !== 'string' || proxyAddress.length > 260)
        return invalid();
    const address = proxyAddress.trim();
    if (proxyMode === 'http' || proxyMode === 'socks5')
        return manual(proxyMode, address);
    // A saved address can remain while the user changes the mode, but never allow secrets.
    if (address)
        manual('http', address);
    if (proxyMode === 'direct')
        return direct;
    if (proxyMode !== 'system')
        return invalid();
    return undefined;
}
/** Only read the Internet Settings values used by the current Windows user. */
async function systemSettings() {
    if (process.platform !== 'win32') {
        const env = process.env;
        const server = env.https_proxy || env.HTTPS_PROXY || env.http_proxy || env.HTTP_PROXY;
        return { enabled: !!server, server, bypass: env.no_proxy || env.NO_PROXY };
    }
    const reg = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'reg.exe');
    const key = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings';
    const value = async (name) => {
        try {
            const { stdout } = await execute(reg, ['query', key, '/v', name], { timeout: 2500, windowsHide: true });
            return /\bREG_(?:DWORD|SZ|EXPAND_SZ)\s+([^\r\n]+)/u.exec(stdout)?.[1]?.trim();
        }
        catch (error) {
            if (error.code === 1)
                return undefined; // unset optional value
            return unsupported();
        }
    };
    const [enabled, server, bypass, pac] = await Promise.all(['ProxyEnable', 'ProxyServer', 'ProxyOverride', 'AutoConfigURL'].map(value));
    return { enabled: Number(enabled) === 1, server, bypass, pac: !!pac };
}
export function systemRoute(settings, hostname) {
    if (settings.pac)
        return unsupported();
    if (!settings.enabled)
        return direct;
    const host = hostname.toLowerCase();
    for (const entry of (settings.bypass ?? '').toLowerCase().split(/[,;\s]+/u)) {
        const rule = entry.replace(/:443$/u, '');
        if (rule === '*' || rule === host || (rule.startsWith('*.') && host.endsWith(rule.slice(1)))
            || (rule.startsWith('.') && (host === rule.slice(1) || host.endsWith(rule))))
            return direct;
    }
    let server = settings.server?.trim();
    if (!server)
        return unsupported();
    if (server.includes('=')) {
        const entries = new Map(server.split(';').map(pair => {
            const [protocol, address] = pair.split('=');
            return [protocol.trim().toLowerCase(), address?.trim()];
        }));
        server = entries.get('https') ?? (entries.get('socks') ? `socks5://${entries.get('socks')}` : undefined);
        if (!server)
            return unsupported();
    }
    const match = /^(?:(http|socks5h?|socks):\/\/)?([^/]+)\/?$/iu.exec(server);
    if (!match)
        return unsupported();
    try {
        return manual(match[1]?.toLowerCase().startsWith('socks') ? 'socks5' : 'http', match[2]);
    }
    catch {
        return unsupported();
    }
}
function dispatcher(route) {
    if (route.mode === 'direct')
        return new Agent();
    if (route.mode === 'http')
        return new ProxyAgent(route.uri);
    return new Socks5ProxyAgent(route.uri);
}
/** Reuse connections within this plugin instance; drain old pools on settings changes. */
export class PluginNetwork {
    settings;
    detect;
    cached;
    pool;
    disposed = false;
    constructor(settings, detect = systemSettings) {
        this.settings = settings;
        this.detect = detect;
    }
    async route(url) {
        // Local test backends and the OAuth loopback must never pass through a proxy.
        if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
            return direct;
        const explicit = configuredRoute(this.settings());
        if (explicit)
            return explicit;
        if (!this.cached || Date.now() >= this.cached.expires) {
            this.cached = { settings: this.detect(), expires: Date.now() + 5000 };
        }
        return systemRoute(await this.cached.settings, url.hostname);
    }
    fetch = async (input, init) => {
        const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
        init?.signal?.throwIfAborted();
        const route = await this.route(url);
        init?.signal?.throwIfAborted();
        if (this.disposed)
            throw new Error('Plugin network closed');
        const key = route.mode === 'direct' ? 'direct' : route.uri;
        if (this.pool?.key !== key) {
            const old = this.pool;
            this.pool = { key, agent: dispatcher(route) };
            void old?.agent.close().catch(() => undefined);
        }
        // Node ships its own undici-types (FormData iterators differ across Node majors).
        // The dispatcher ABI is shared; keep the host's native Response/stream types.
        const options = { ...init, dispatcher: this.pool.agent, redirect: 'error' };
        return fetch(input, options);
    };
    dispose() {
        this.disposed = true;
        void this.pool?.agent.close().catch(() => undefined);
        this.pool = undefined;
    }
    /** Draft-only connectivity check. No account lookup, headers, API keys, redirects or chat requests. */
    async test(mode, address) {
        const probe = new PluginNetwork(() => ({ proxyMode: mode, proxyAddress: address }), this.detect);
        try {
            const url = new URL(`${API_BASE_URL}/models`);
            const signal = AbortSignal.timeout(10000);
            const response = await probe.fetch(url, { signal, credentials: 'omit' });
            await response.body?.cancel().catch(() => undefined);
            if (!response.ok && response.status !== 401)
                return 'failed';
            return probe.pool?.key === 'direct' ? 'direct' : probe.pool?.key.startsWith('socks5:') ? 'socks5' : 'http';
        }
        catch (error) {
            if (error instanceof SiwcError && error.code === 'INVALID_CONFIG')
                return 'invalid';
            if (error instanceof SiwcError && error.code === 'UNSUPPORTED_PROXY')
                return 'unsupported';
            return 'failed';
        }
        finally {
            probe.dispose();
        }
    }
}
//# sourceMappingURL=proxy.js.map