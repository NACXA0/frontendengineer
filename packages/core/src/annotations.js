/**
 * Contract annotations stored on Penpot main-component pluginData.
 * schemaVersion drives migrations; never invalidate old annotations in place.
 */
export const ANNOTATION_NAMESPACE = "frontendengineer";
export const ANNOTATION_SCHEMA_VERSION = 1;
const MIGRATIONS = {
// Future: 1 -> 2 migrators land here.
};
/** Migrate a raw pluginData payload to the current schema. */
export function migrateAnnotation(raw) {
    if (!raw || typeof raw !== "object")
        return null;
    const obj = raw;
    let version = typeof obj.schemaVersion === "number" ? obj.schemaVersion : 0;
    let current = { ...obj };
    while (version < ANNOTATION_SCHEMA_VERSION) {
        const next = MIGRATIONS[version];
        if (!next) {
            // Unknown older version without migrator: treat as v1 shape if fields present.
            if (typeof current.componentId === "string" && current.codeTarget) {
                current = { ...current, schemaVersion: ANNOTATION_SCHEMA_VERSION };
                version = ANNOTATION_SCHEMA_VERSION;
                break;
            }
            return null;
        }
        const migrated = next(current);
        current = migrated;
        version = ANNOTATION_SCHEMA_VERSION;
    }
    return normalizeAnnotation(current);
}
export function normalizeAnnotation(raw) {
    const componentId = typeof raw.componentId === "string" ? raw.componentId : null;
    const codeTarget = raw.codeTarget;
    if (!componentId || !codeTarget?.path || !codeTarget?.exportName)
        return null;
    return {
        schemaVersion: ANNOTATION_SCHEMA_VERSION,
        registryVersion: typeof raw.registryVersion === "string" ? raw.registryVersion : undefined,
        componentId,
        codeTarget: { path: codeTarget.path, exportName: codeTarget.exportName },
        slots: Array.isArray(raw.slots) ? raw.slots : [],
        editableProps: Array.isArray(raw.editableProps)
            ? raw.editableProps
            : [],
        lockedPaths: Array.isArray(raw.lockedPaths) ? raw.lockedPaths : [],
        fieldVersions: raw.fieldVersions && typeof raw.fieldVersions === "object"
            ? raw.fieldVersions
            : {},
        updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
        updatedBy: raw.updatedBy === "penpot" || raw.updatedBy === "editor" ? raw.updatedBy : undefined,
    };
}
export function createAnnotation(partial) {
    return {
        ...partial,
        schemaVersion: ANNOTATION_SCHEMA_VERSION,
        slots: partial.slots ?? [],
        editableProps: partial.editableProps ?? [],
        lockedPaths: partial.lockedPaths ?? [],
        fieldVersions: partial.fieldVersions ?? {},
    };
}
/** Slot child shape name must be exactly `slot:<name>`. */
export function slotShapeName(slotName) {
    return `slot:${slotName}`;
}
export function parseSlotShapeName(name) {
    if (!name?.startsWith("slot:"))
        return null;
    const rest = name.slice("slot:".length).trim();
    return rest.length > 0 ? rest : null;
}
export function validateEditableProp(def, value) {
    if (def.type === "string") {
        if (typeof value !== "string")
            return { ok: false, reason: "expected string" };
        return { ok: true, value };
    }
    if (def.type === "number") {
        if (typeof value !== "number" || Number.isNaN(value)) {
            return { ok: false, reason: "expected number" };
        }
        return { ok: true, value };
    }
    if (def.type === "boolean") {
        if (typeof value !== "boolean")
            return { ok: false, reason: "expected boolean" };
        return { ok: true, value };
    }
    if (def.type === "enum") {
        if (typeof value !== "string")
            return { ok: false, reason: "expected enum string" };
        if (!def.enumValues?.includes(value)) {
            return { ok: false, reason: `value not in enum: ${def.enumValues?.join(", ") ?? ""}` };
        }
        return { ok: true, value };
    }
    return { ok: false, reason: "unknown prop type" };
}
/** Escape text for JSX text content / string props (never splice `{`/`<` into expressions). */
export function escapePropString(text) {
    return text
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r");
}
export function isLibraryStale(annotation, currentRegistryVersion, knownComponentIds, knownPropNames) {
    if (annotation.registryVersion && currentRegistryVersion) {
        if (annotation.registryVersion !== currentRegistryVersion) {
            // Version bump alone is not stale; check component/prop existence.
        }
    }
    if (!knownComponentIds.has(annotation.componentId))
        return true;
    for (const prop of annotation.editableProps) {
        if (!knownPropNames.has(prop.name))
            return true;
    }
    return false;
}
