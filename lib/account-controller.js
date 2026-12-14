var __runInitializers = (this && this.__runInitializers) || function (thisArg, initializers, value) {
    var useValue = arguments.length > 2;
    for (var i = 0; i < initializers.length; i++) {
        value = useValue ? initializers[i].call(thisArg, value) : initializers[i].call(thisArg);
    }
    return useValue ? value : void 0;
};
var __esDecorate = (this && this.__esDecorate) || function (ctor, descriptorIn, decorators, contextIn, initializers, extraInitializers) {
    function accept(f) { if (f !== void 0 && typeof f !== "function") throw new TypeError("Function expected"); return f; }
    var kind = contextIn.kind, key = kind === "getter" ? "get" : kind === "setter" ? "set" : "value";
    var target = !descriptorIn && ctor ? contextIn["static"] ? ctor : ctor.prototype : null;
    var descriptor = descriptorIn || (target ? Object.getOwnPropertyDescriptor(target, contextIn.name) : {});
    var _, done = false;
    for (var i = decorators.length - 1; i >= 0; i--) {
        var context = {};
        for (var p in contextIn) context[p] = p === "access" ? {} : contextIn[p];
        for (var p in contextIn.access) context.access[p] = contextIn.access[p];
        context.addInitializer = function (f) { if (done) throw new TypeError("Cannot add initializers after decoration has completed"); extraInitializers.push(accept(f || null)); };
        var result = (0, decorators[i])(kind === "accessor" ? { get: descriptor.get, set: descriptor.set } : descriptor[key], context);
        if (kind === "accessor") {
            if (result === void 0) continue;
            if (result === null || typeof result !== "object") throw new TypeError("Object expected");
            if (_ = accept(result.get)) descriptor.get = _;
            if (_ = accept(result.set)) descriptor.set = _;
            if (_ = accept(result.init)) initializers.unshift(_);
        }
        else if (_ = accept(result)) {
            if (kind === "field") initializers.unshift(_);
            else descriptor[key] = _;
        }
    }
    if (target) Object.defineProperty(target, contextIn.name, descriptor);
    done = true;
};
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
import { randomUUID } from 'node:crypto';
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol';
import { ensureAccessToken, fetchModels, login, logout, modelCatalogEndpoint } from "./oauth.js";
import { mergeCatalogModels } from 'siwc-core/catalog';
import { doctorReport } from "./doctor.js";
import { isSignedIn, planGranted } from "./store.js";
import { SiwcAccountSession } from 'siwc-core/core/account/session';
let SiwcAccountController = (() => {
    let _classSuper = TypertRemoteService;
    let _instanceExtraInitializers = [];
    let _testProxy_decorators;
    let _getStatus_decorators;
    let _refreshCatalog_decorators;
    let _startSignIn_decorators;
    let _switchWorkspace_decorators;
    let _removeWorkspace_decorators;
    let _renameWorkspace_decorators;
    let _cancelSignIn_decorators;
    let _signOut_decorators;
    let _diagnose_decorators;
    return class SiwcAccountController extends _classSuper {
        static {
            const _metadata = typeof Symbol === "function" && Symbol.metadata ? Object.create(_classSuper[Symbol.metadata] ?? null) : void 0;
            _testProxy_decorators = [Remote];
            _getStatus_decorators = [Remote];
            _refreshCatalog_decorators = [Remote];
            _startSignIn_decorators = [Remote];
            _switchWorkspace_decorators = [Remote];
            _removeWorkspace_decorators = [Remote];
            _renameWorkspace_decorators = [Remote];
            _cancelSignIn_decorators = [Remote];
            _signOut_decorators = [Remote];
            _diagnose_decorators = [Remote];
            __esDecorate(this, null, _testProxy_decorators, { kind: "method", name: "testProxy", static: false, private: false, access: { has: obj => "testProxy" in obj, get: obj => obj.testProxy }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _getStatus_decorators, { kind: "method", name: "getStatus", static: false, private: false, access: { has: obj => "getStatus" in obj, get: obj => obj.getStatus }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _refreshCatalog_decorators, { kind: "method", name: "refreshCatalog", static: false, private: false, access: { has: obj => "refreshCatalog" in obj, get: obj => obj.refreshCatalog }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _startSignIn_decorators, { kind: "method", name: "startSignIn", static: false, private: false, access: { has: obj => "startSignIn" in obj, get: obj => obj.startSignIn }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _switchWorkspace_decorators, { kind: "method", name: "switchWorkspace", static: false, private: false, access: { has: obj => "switchWorkspace" in obj, get: obj => obj.switchWorkspace }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _removeWorkspace_decorators, { kind: "method", name: "removeWorkspace", static: false, private: false, access: { has: obj => "removeWorkspace" in obj, get: obj => obj.removeWorkspace }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _renameWorkspace_decorators, { kind: "method", name: "renameWorkspace", static: false, private: false, access: { has: obj => "renameWorkspace" in obj, get: obj => obj.renameWorkspace }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _cancelSignIn_decorators, { kind: "method", name: "cancelSignIn", static: false, private: false, access: { has: obj => "cancelSignIn" in obj, get: obj => obj.cancelSignIn }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _signOut_decorators, { kind: "method", name: "signOut", static: false, private: false, access: { has: obj => "signOut" in obj, get: obj => obj.signOut }, metadata: _metadata }, null, _instanceExtraInitializers);
            __esDecorate(this, null, _diagnose_decorators, { kind: "method", name: "diagnose", static: false, private: false, access: { has: obj => "diagnose" in obj, get: obj => obj.diagnose }, metadata: _metadata }, null, _instanceExtraInitializers);
            if (_metadata) Object.defineProperty(this, Symbol.metadata, { enumerable: true, configurable: true, writable: true, value: _metadata });
        }
        session = __runInitializers(this, _instanceExtraInitializers);
        network;
        probing = false;
        constructor(ctx, options) {
            super(ctx, 'siwcAccount');
            this.network = options.network;
            const overrides = options.network ? { fetchFn: options.network.fetch } : undefined;
            this.session = new SiwcAccountSession({
                store: options.store,
                agentNameHint: options.agentNameHint,
                auth: options.auth ?? {
                    login: input => login({ ...input, overrides }),
                    logout: (store, clientId) => logout(store, { clientId, overrides }),
                },
                newId: () => randomUUID(),
                emit: () => {
                    this.ctx.emit('llm/adapters-updated');
                    if (options.provider)
                        this.ctx.emit('llm/models-updated', options.provider());
                },
                log: (level, text) => this.log(level, text),
                isSignedIn,
                planGranted,
                doctorReport,
                refreshCatalog: options.refreshWorkspaceCatalogs ?? (async () => {
                    const store = options.store();
                    const { account, accessToken } = await ensureAccessToken(store, { overrides });
                    const base = options.apiBaseUrl?.();
                    const endpoint = modelCatalogEndpoint(base);
                    if (options.refreshCatalog !== undefined) {
                        const models = await options.refreshCatalog();
                        if (models.length === 0 && (account.models?.length ?? 0) > 0)
                            return;
                        const merged = mergeCatalogModels(account.models, models);
                        await store.saveModels(account, endpoint, merged);
                        return;
                    }
                    const fetched = await fetchModels(accessToken, { ...overrides, apiBaseUrl: base, etag: account.modelsEtag });
                    if (fetched.notModified) {
                        const lastGood = account.models ?? [];
                        await store.saveModels(account, endpoint, lastGood, { etag: fetched.etag });
                        return;
                    }
                    if (fetched.models.length === 0 && (account.models?.length ?? 0) > 0)
                        return;
                    const merged = mergeCatalogModels(account.models, fetched.models);
                    await store.saveModels(account, endpoint, merged, { etag: fetched.etag });
                }),
            });
        }
        async testProxy(mode, address) {
            if (this.probing || !this.network)
                return 'failed';
            if (typeof mode !== 'string' || typeof address !== 'string')
                return 'invalid';
            this.probing = true;
            try {
                return await this.network.test(mode, address);
            }
            catch {
                return 'failed';
            }
            finally {
                this.probing = false;
            }
        }
        async getStatus() {
            return this.session.getStatus();
        }
        async refreshCatalog() {
            return this.session.refreshCatalog();
        }
        async startSignIn(clientId, label) {
            return this.session.startSignIn(clientId, label);
        }
        async switchWorkspace(clientId) {
            return this.session.switchWorkspace(clientId);
        }
        async removeWorkspace(clientId, expectedActiveId) {
            return this.session.removeWorkspace(clientId, expectedActiveId);
        }
        async renameWorkspace(clientId, label) {
            return this.session.renameWorkspace(clientId, label);
        }
        async cancelSignIn(attemptId) {
            return this.session.cancelSignIn(attemptId);
        }
        async signOut(clientId) {
            return this.session.signOut(clientId);
        }
        /** Token-free diagnostics (same report as `dsh-chatgpt-siwc doctor`). */
        async diagnose() {
            return this.session.diagnose();
        }
        async dispose() {
            return this.session.dispose();
        }
        log(level, text) {
            try {
                const logger = this.ctx.logger;
                const fn = logger !== null && typeof logger === 'object' ? Reflect.get(logger, level) : undefined;
                if (typeof fn === 'function')
                    fn.call(logger, `dsh-chatgpt-siwc: ${text}`);
            }
            catch { /* diagnostics never break sign-in */ }
        }
    };
})();
export { SiwcAccountController };
//# sourceMappingURL=account-controller.js.map