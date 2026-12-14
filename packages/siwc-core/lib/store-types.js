/** Resolve a single snapshot, including legacy documents without a selector. */
export function activeRegistration(doc) {
    if (doc.activeClientId === undefined)
        return Object.values(doc.accounts)[0];
    return Object.hasOwn(doc.accounts, doc.activeClientId) ? doc.accounts[doc.activeClientId] : undefined;
}
//# sourceMappingURL=store-types.js.map