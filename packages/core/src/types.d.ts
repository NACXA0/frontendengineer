export type LayoutType = "flex" | "grid" | "absolute" | "none";
export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface TextRun {
    text: string;
    fontSize?: number;
    fontWeight?: number | string;
    fontFamily?: string;
    colorToken?: string;
    color?: string;
}
export interface Fill {
    kind: "solid" | "gradient" | "image";
    token?: string;
    color?: string;
    stops?: Array<{
        offset: number;
        token?: string;
        color?: string;
    }>;
    imageId?: string;
    imageUrl?: string;
}
export interface IrNode {
    id: string;
    type: "frame" | "text" | "image" | "path" | "group" | "component" | "instance";
    name?: string;
    rect: Rect;
    rotation?: number;
    boolOp?: string | null;
    mask?: boolean;
    hidden?: boolean;
    opacity?: number;
    locked?: boolean;
    childrenIds: string[];
    layout?: {
        type: LayoutType;
        direction?: "row" | "column" | "row-reverse" | "column-reverse";
        gap?: {
            row?: number;
            column?: number;
        };
        alignItems?: string;
        justifyContent?: string;
        alignContent?: string;
        padding?: {
            top: number;
            right: number;
            bottom: number;
            left: number;
        };
        wrap?: boolean;
        tracks?: {
            columns?: string[];
            rows?: string[];
        };
        cells?: unknown;
    };
    sizing?: {
        width?: {
            mode: "fix" | "hug" | "fill";
            value?: number;
        };
        height?: {
            mode: "fix" | "hug" | "fill";
            value?: number;
        };
        minWidth?: number;
        maxWidth?: number;
        minHeight?: number;
        maxHeight?: number;
    };
    constraints?: {
        horizontal?: "left" | "right" | "center" | "scale" | "left-right";
        vertical?: "top" | "bottom" | "center" | "scale" | "top-bottom";
    };
    fills?: Fill[];
    strokes?: Array<{
        color?: string;
        token?: string;
        width?: number;
    }>;
    cornerRadius?: number;
    text?: {
        runs: TextRun[];
        align?: "left" | "center" | "right" | "justify";
    };
    component?: {
        mainId?: string;
        variantProps?: Record<string, string>;
        isInstance?: boolean;
    };
    resourceId?: string;
    svgMarkup?: string;
    overflow?: "hidden" | "scroll" | "auto" | "visible";
    breakpoint?: "hidden" | "wrap" | "stretch" | "stack";
    classification?: string | null;
    level?: "L0" | "L1" | "L2" | "L3" | "L4" | null;
    confidence?: number | null;
    annotation?: Record<string, unknown>;
}
export interface IrDocument {
    schemaVersion: 1;
    pageId: string;
    viewport: {
        width: number;
        dpr: number;
    };
    nodes: IrNode[];
    resources?: Record<string, {
        url: string;
        kind: string;
    }>;
}
export interface CodeBinding {
    path: string;
    exportName: string;
}
export interface ShapeRecord {
    fingerprint: string;
    level?: string;
    classification?: string;
    codeBinding?: CodeBinding;
    slotBindings?: Record<string, unknown>;
    sourceOfTruth?: "design" | "code";
    /** Node-level UI library override id; unset inherits ProjectConfig.uiLibrary. */
    libraryOverride?: string;
    snapshotHashTree?: Record<string, string>;
    roundTripCount?: number;
    author?: string;
    updatedBy?: string;
    updatedAt?: string;
    source?: string;
}
export interface Registry {
    schemaVersion: 1;
    shapes: Record<string, ShapeRecord>;
    components?: Record<string, unknown>;
    libraries?: {
        detected: string[];
        notes?: string[];
        mapped?: Record<string, string>;
    };
    quarantine?: Record<string, ShapeRecord>;
}
export interface ProjectConfig {
    schemaVersion: 1;
    aliases: {
        components: string;
    };
    registry: string;
    /** Project default UI library (never rewritten by canvas detection). */
    uiLibrary: "radix" | "none";
    iconLibrary: "lucide" | "remix";
    /** Registered adapters available for node libraryOverride (built-ins + future adapter packs). */
    adapters?: Partial<Record<"radix" | "none", {
        enabled: boolean;
    }>>;
    fontsDir?: string;
    daemon?: {
        port: number;
    };
    httpApi?: {
        enabled: boolean;
    };
}
export interface Profile {
    alignTolerancePx: number;
    equalGapVariance: number;
    relaxedGapVariance: number;
    overlapRatio: number;
    autoApplyConfidence: number;
    queueConfidence: number;
    snapTolerancePx: number;
    inferenceEnabled: boolean;
    viewports: number[];
}
export interface VirtualFile {
    path: string;
    content: string;
}
export interface SourceMapEntry {
    file: string;
    shapeId: string;
    start: {
        line: number;
        column: number;
    };
    end: {
        line: number;
        column: number;
    };
}
export interface AuditReport {
    levels: Record<string, number>;
    losses: Array<{
        code: string;
        shapeId?: string;
        detail: string;
    }>;
    a11y: Array<{
        id: string;
        result: "fail" | "pass" | "unknown";
        detail: string;
    }>;
    unconfirmed: string[];
    outOfScale: Array<{
        shapeId: string;
        prop: string;
        value: number;
    }>;
    writeSkips: Array<{
        path: string;
        reason: string;
    }>;
    unresolvedConflicts: Array<{
        path: string;
        reason: string;
    }>;
    missingFonts: string[];
    confidence?: Record<string, number>;
    overrides?: Array<{
        path: string;
        from: string;
        to: string;
    }>;
    library?: {
        status: string;
        notes: string[];
    };
    tasks?: {
        pending: number;
        resolved: number;
    };
    ssim?: {
        average: number;
        passed: boolean;
    };
    productAcceptance?: number;
}
export interface CompileResult {
    files: VirtualFile[];
    audit: AuditReport;
    sourceMap: SourceMapEntry[];
    ok: boolean;
    error?: string;
}
export type WriteAction = {
    action: "write";
    path: string;
    content: string;
} | {
    action: "skip";
    path: string;
    reason: string;
};
export interface WritePlan {
    actions: WriteAction[];
    conflicts: Array<{
        path: string;
        reason: string;
    }>;
}
