export function compareAnnotationVersions(a, b) {
    if (!a && !b)
        return "equal";
    if (!a)
        return "b";
    if (!b)
        return "a";
    if (a.schemaVersion !== b.schemaVersion) {
        return a.schemaVersion > b.schemaVersion ? "a" : "b";
    }
    const aMax = maxFieldVersion(a);
    const bMax = maxFieldVersion(b);
    if (aMax !== bMax)
        return aMax > bMax ? "a" : "b";
    if (a.updatedAt && b.updatedAt && a.updatedAt !== b.updatedAt) {
        return a.updatedAt > b.updatedAt ? "a" : "b";
    }
    if (JSON.stringify(a) === JSON.stringify(b))
        return "equal";
    return "unknown";
}
function maxFieldVersion(ann) {
    if (!ann.fieldVersions)
        return 0;
    return Math.max(0, ...Object.values(ann.fieldVersions));
}
export function diffAnnotationStores(backup, pluginDataById) {
    const ids = new Set([
        ...Object.keys(backup?.annotations ?? {}),
        ...Object.keys(pluginDataById),
    ]);
    const out = [];
    for (const shapeId of ids) {
        const bak = backup?.annotations[shapeId] ?? null;
        const live = pluginDataById[shapeId] ?? null;
        const cmp = compareAnnotationVersions(bak, live);
        if (cmp === "equal")
            continue;
        out.push({
            shapeId,
            backup: bak,
            pluginData: live,
            newer: cmp === "a" ? "backup" : cmp === "b" ? "pluginData" : "unknown",
        });
    }
    return out;
}
export function pickRestoreSide(mismatch, userChoice) {
    return userChoice === "backup" ? mismatch.backup : mismatch.pluginData;
}
