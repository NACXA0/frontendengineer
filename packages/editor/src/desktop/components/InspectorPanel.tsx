/**
 * Webflow-era right inspector restored beside Project Chat (foldable).
 * Style | Settings | Interactions — sections vary by selected tag.
 * Units inside inputs; native color; API connection reserved stub.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ChevronLeft,
  ChevronRight,
  Columns2,
  LayoutGrid,
  PanelTop,
  Square,
  StretchHorizontal,
} from "lucide-react";
import { useI18n } from "../../i18n/index.js";
import { useDesktopStore } from "../../seams/desktop/store.js";
import {
  DISPLAY_OPTIONS,
  ELEMENT_ACTIONS,
  ELEMENT_TRIGGERS,
  FONT_WEIGHT_OPTIONS,
  POSITION_OPTIONS,
  TEXT_ALIGN_OPTIONS,
  attrsFromSnippet,
  isTextContentTag,
  sectionVisibleForTag,
  settingsForTag,
  type InspectorPane,
  type StyleSection,
} from "../../seams/desktop/inspectorCatalog.js";
import type { MessageKey } from "../../i18n/en.js";
import { UnitField } from "./fields/UnitField.js";
import { ColorField } from "./fields/ColorField.js";
import { SegmentBar } from "./fields/SegmentBar.js";
import { SwitchField } from "./fields/SwitchField.js";
import { SelectionZoneCard } from "./SelectionZoneCard.js";

const DISPLAY_ICONS: Record<string, ReactNode> = {
  block: <Square size={13} />,
  flex: <Columns2 size={13} />,
  grid: <LayoutGrid size={13} />,
  "inline-flex": <StretchHorizontal size={13} />,
  "inline-block": <PanelTop size={13} />,
  none: <span className="ds-seg-label">∅</span>,
};

const ALIGN_ICONS: Record<string, ReactNode> = {
  left: <AlignLeft size={13} />,
  center: <AlignCenter size={13} />,
  right: <AlignRight size={13} />,
  justify: <AlignJustify size={13} />,
};

type StyleState = Record<string, string>;

function applyGuest(domId: string, frameId: string | null, style: Record<string, string>) {
  window.dispatchEvent(
    new CustomEvent("fe-apply-style", { detail: { frameId, domId, style } }),
  );
}

function Sec({
  id,
  title,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="ds-insp-sec" data-testid={`insp-sec-${id}`}>
      <button type="button" className="ds-insp-sec-head" onClick={onToggle}>
        {open ? <ChevronLeft size={12} style={{ transform: "rotate(-90deg)" }} /> : <ChevronRight size={12} />}
        <span>{title}</span>
      </button>
      {open ? <div className="ds-insp-sec-body">{children}</div> : null}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="ds-insp-row">
      <span>{label}</span>
      <div className="ds-insp-row-ctrl">{children}</div>
    </label>
  );
}

export function InspectorPanel() {
  const { t } = useI18n();
  const open = useDesktopStore((s) => s.inspectorOpen);
  const width = useDesktopStore((s) => s.inspectorWidth);
  const selectedDom = useDesktopStore((s) => s.selectedDom);
  const selectedNodeId = useDesktopStore((s) => s.selectedNodeId);
  const zones = useDesktopStore((s) => s.selectionZones);
  const elementSelections = useDesktopStore((s) => s.elementSelections);
  const [pane, setPane] = useState<InspectorPane>("style");
  const [folds, setFolds] = useState<Record<string, boolean>>({
    layout: true,
    spacing: false,
    size: true,
    position: false,
    typography: true,
    backgrounds: true,
    borders: false,
    effects: false,
    api: false,
    zone: true,
  });
  const [style, setStyle] = useState<StyleState>({
    display: "flex",
    gap: "8",
    gapUnit: "px",
    width: "",
    widthUnit: "px",
    height: "",
    heightUnit: "px",
    fontSize: "14",
    fontSizeUnit: "px",
    fontWeight: "400",
    textAlign: "left",
    color: "#18181b",
    background: "#ffffff",
    opacity: "100",
    position: "relative",
    marT: "0",
    marTUnit: "px",
    marR: "0",
    marRUnit: "px",
    marB: "0",
    marBUnit: "px",
    marL: "0",
    marLUnit: "px",
    padT: "0",
    padTUnit: "px",
    padR: "0",
    padRUnit: "px",
    padB: "0",
    padBUnit: "px",
    padL: "0",
    padLUnit: "px",
    borderRadius: "0",
    borderRadiusUnit: "px",
    borderWidth: "0",
    borderWidthUnit: "px",
  });
  const [attrs, setAttrs] = useState<Record<string, string>>({});
  const [apiMode, setApiMode] = useState<"off" | "mock" | "live">("off");
  const [apiMethod, setApiMethod] = useState("GET");
  const [apiUrl, setApiUrl] = useState("");
  const [apiMock, setApiMock] = useState('{"ok":true}');
  const [apiStatus, setApiStatus] = useState("");
  const [ixTrigger, setIxTrigger] = useState("click");
  const [ixAction, setIxAction] = useState("show");
  const [ixList, setIxList] = useState<{ trigger: string; action: string }[]>([]);

  const tag = (selectedDom?.tagName || "div").toLowerCase();
  const settings = useMemo(() => settingsForTag(tag), [tag]);

  // Seed Settings from selection evidence (text content + attrs from snippet).
  useEffect(() => {
    if (!selectedDom) {
      setAttrs({});
      return;
    }
    const ev = elementSelections.find((s) => s.evidence.id === selectedDom.domId)?.evidence;
    const fromSnippet = attrsFromSnippet(ev?.outerHtmlSnippet, tag);
    setAttrs({
      ...fromSnippet,
      textContent: ev?.textContent ?? fromSnippet.textContent ?? "",
      className: fromSnippet.className || (ev?.classes ?? []).join(" "),
      elementId: fromSnippet.elementId || (ev?.id?.startsWith("el-") ? "" : ev?.id) || "",
    });
    // Prefer Settings when picking textish elements so content is immediately editable.
    if (isTextContentTag(tag)) {
      setPane("attrs");
    }
  }, [selectedDom?.domId, selectedDom?.tagName, elementSelections, tag]);

  const toggleFold = (id: string) => setFolds((f) => ({ ...f, [id]: !f[id] }));

  const patch = (partial: StyleState, css?: Record<string, string>) => {
    setStyle((s) => ({ ...s, ...partial }));
    if (css && selectedDom) applyGuest(selectedDom.domId, selectedNodeId, css);
  };

  const applyText = (text: string) => {
    if (!selectedDom) return;
    window.dispatchEvent(
      new CustomEvent("fe-apply-text", {
        detail: { frameId: selectedNodeId, domId: selectedDom.domId, text },
      }),
    );
  };

  const applyAttrPatch = (name: string, value: string) => {
    if (!selectedDom) return;
    if (name === "textContent") {
      applyText(value);
      return;
    }
    window.dispatchEvent(
      new CustomEvent("fe-apply-attrs", {
        detail: {
          frameId: selectedNodeId,
          domId: selectedDom.domId,
          attrs: { [name]: value },
        },
      }),
    );
  };

  const showStickyContent = Boolean(selectedDom && isTextContentTag(tag));
  const settingsWithoutContent = useMemo(
    () => settings.filter((f) => f.name !== "textContent"),
    [settings],
  );

  if (!open) return null;

  const unitPair = (
    key: string,
    cssProp: string,
    label: string,
    opts?: { min?: number },
  ) => (
    <Row label={label}>
      <UnitField
        name={key}
        value={style[key] ?? ""}
        unit={style[`${key}Unit`] ?? "px"}
        min={opts?.min}
        onValueChange={(v) => {
          const u = style[`${key}Unit`] ?? "px";
          patch({ [key]: v }, u === "auto" ? { [cssProp]: "auto" } : { [cssProp]: `${v}${u}` });
        }}
        onUnitChange={(u) => {
          const v = style[key] ?? "";
          patch(
            { [`${key}Unit`]: u },
            u === "auto" ? { [cssProp]: "auto" } : v ? { [cssProp]: `${v}${u}` } : undefined,
          );
        }}
      />
    </Row>
  );

  return (
    <aside
      className="ds-inspector"
      data-testid="inspector-panel"
      data-fe-keep-selection
      style={{ width }}
      aria-label={t("inspector.title")}
    >
      <header className="ds-insp-head">
        <strong>{t("inspector.title")}</strong>
      </header>

      {!selectedDom ? (
        <p className="ds-artifacts-empty" data-testid="inspector-empty">
          {t("inspector.empty")}
        </p>
      ) : (
        <>
          <div className="ds-insp-sel">
            &lt;{tag}&gt; · {selectedDom.domId}
          </div>

          {showStickyContent ? (
            <div className="ds-insp-content" data-testid="insp-sticky-content">
              <span className="ds-insp-content-label">{t("inspector.field.textContent")}</span>
              <textarea
                className="ds-chat-input"
                rows={3}
                data-testid="insp-field-textContent"
                aria-label={t("inspector.content.hint")}
                value={attrs.textContent ?? ""}
                onChange={(e) => setAttrs((a) => ({ ...a, textContent: e.target.value }))}
                onBlur={(e) => applyText(e.target.value)}
              />
            </div>
          ) : null}

          <nav className="ds-insp-tabs" role="tablist">
            {(
              [
                ["style", "inspector.pane.style"],
                ["attrs", "inspector.pane.settings"],
                ["events", "inspector.pane.interactions"],
              ] as const
            ).map(([id, key]) => (
              <button
                key={id}
                type="button"
                role="tab"
                className={`ds-insp-tab ${pane === id ? "is-active" : ""}`}
                aria-selected={pane === id}
                data-testid={`insp-tab-${id}`}
                onClick={() => setPane(id)}
              >
                {t(key)}
              </button>
            ))}
          </nav>

          {pane === "style" ? (
            <div className="ds-insp-scroll" data-testid="insp-panel-style">
              {zones ? (
                <Sec id="zone" title={t("inspector.zone")} open={!!folds.zone} onToggle={() => toggleFold("zone")}>
                  <SelectionZoneCard />
                </Sec>
              ) : null}
              {(
                [
                  ["layout", "inspector.sec.layout"],
                  ["spacing", "inspector.sec.spacing"],
                  ["size", "inspector.sec.size"],
                  ["position", "inspector.sec.position"],
                  ["typography", "inspector.sec.typography"],
                  ["backgrounds", "inspector.sec.backgrounds"],
                  ["borders", "inspector.sec.borders"],
                  ["effects", "inspector.sec.effects"],
                ] as [StyleSection, string][]
              )
                .filter(([id]) => sectionVisibleForTag(id, tag))
                .map(([id, titleKey]) => (
                  <Sec
                    key={id}
                    id={id}
                    title={t(titleKey as never)}
                    open={!!folds[id]}
                    onToggle={() => toggleFold(id)}
                  >
                    {id === "layout" ? (
                      <>
                        <Row label={t("inspector.display")}>
                          <SegmentBar
                            name="display"
                            value={style.display}
                            testId="insp-display"
                            onChange={(v) => patch({ display: v }, { display: v })}
                            options={DISPLAY_OPTIONS.map((o) => ({
                              value: o.value,
                              label: t(o.labelKey as MessageKey),
                              icon: DISPLAY_ICONS[o.value],
                            }))}
                          />
                        </Row>
                        {unitPair("gap", "gap", t("inspector.gap"), { min: 0 })}
                      </>
                    ) : null}
                    {id === "spacing" ? (
                      <>
                        {unitPair("marT", "marginTop", t("inspector.marginT"))}
                        {unitPair("marR", "marginRight", t("inspector.marginR"))}
                        {unitPair("marB", "marginBottom", t("inspector.marginB"))}
                        {unitPair("marL", "marginLeft", t("inspector.marginL"))}
                        {unitPair("padT", "paddingTop", t("inspector.paddingT"))}
                        {unitPair("padR", "paddingRight", t("inspector.paddingR"))}
                        {unitPair("padB", "paddingBottom", t("inspector.paddingB"))}
                        {unitPair("padL", "paddingLeft", t("inspector.paddingL"))}
                      </>
                    ) : null}
                    {id === "size" ? (
                      <>
                        {unitPair("width", "width", t("inspector.width"), { min: 0 })}
                        {unitPair("height", "height", t("inspector.height"), { min: 0 })}
                      </>
                    ) : null}
                    {id === "position" ? (
                      <Row label={t("inspector.position")}>
                        <SegmentBar
                          name="position"
                          value={style.position}
                          testId="insp-position"
                          size="sm"
                          onChange={(v) => patch({ position: v }, { position: v })}
                          options={POSITION_OPTIONS.map((o) => ({
                            value: o.value,
                            label: t(o.labelKey as MessageKey),
                            title: t(o.labelKey as MessageKey),
                          }))}
                        />
                      </Row>
                    ) : null}
                    {id === "typography" ? (
                      <>
                        {unitPair("fontSize", "fontSize", t("inspector.fontSize"), { min: 0 })}
                        <Row label={t("inspector.fontWeight")}>
                          <select
                            className="ds-input"
                            value={style.fontWeight}
                            onChange={(e) =>
                              patch({ fontWeight: e.target.value }, { fontWeight: e.target.value })
                            }
                          >
                            {FONT_WEIGHT_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {t(o.labelKey as MessageKey)}
                              </option>
                            ))}
                          </select>
                        </Row>
                        <Row label={t("inspector.textAlign")}>
                          <SegmentBar
                            name="textAlign"
                            value={style.textAlign}
                            testId="insp-textAlign"
                            onChange={(v) => patch({ textAlign: v }, { textAlign: v })}
                            options={TEXT_ALIGN_OPTIONS.map((o) => ({
                              value: o.value,
                              label: t(o.labelKey as MessageKey),
                              icon: ALIGN_ICONS[o.value],
                            }))}
                          />
                        </Row>
                        <Row label={t("inspector.color")}>
                          <ColorField
                            name="color"
                            value={style.color}
                            onChange={(v) => patch({ color: v }, { color: v })}
                            testId="insp-color"
                          />
                        </Row>
                      </>
                    ) : null}
                    {id === "backgrounds" ? (
                      <Row label={t("inspector.background")}>
                        <ColorField
                          name="background"
                          value={style.background}
                          onChange={(v) =>
                            patch({ background: v }, { background: v, backgroundColor: v })
                          }
                          testId="insp-bg"
                        />
                      </Row>
                    ) : null}
                    {id === "borders" ? (
                      <>
                        {unitPair("borderRadius", "borderRadius", t("inspector.borderRadius"), {
                          min: 0,
                        })}
                        {unitPair("borderWidth", "borderWidth", t("inspector.borderWidth"), {
                          min: 0,
                        })}
                        <Row label={t("inspector.borderColor")}>
                          <ColorField
                            name="borderColor"
                            value={style.borderColor ?? "#e4e4e7"}
                            onChange={(v) => patch({ borderColor: v }, { borderColor: v })}
                          />
                        </Row>
                      </>
                    ) : null}
                    {id === "effects" ? (
                      <Row label={t("inspector.opacity")}>
                        <input
                          className="ds-input"
                          type="number"
                          min={0}
                          max={100}
                          value={style.opacity}
                          onChange={(e) => {
                            const n = e.target.value;
                            patch({ opacity: n }, { opacity: String(Number(n) / 100) });
                          }}
                        />
                      </Row>
                    ) : null}
                  </Sec>
                ))}
            </div>
          ) : null}

          {pane === "attrs" ? (
            <div className="ds-insp-scroll" data-testid="insp-panel-attrs">
              {(showStickyContent ? settingsWithoutContent : settings).map((field) => (
                <Row key={field.name} label={t(field.labelKey as MessageKey)}>
                  {field.name === "visibility" ||
                  (field.kind === "enum" && (field.options?.length ?? 0) === 2) ? (
                    <SwitchField
                      name={field.name}
                      testId={`insp-field-${field.name}`}
                      checked={
                        field.name === "visibility"
                          ? (attrs.visibility ?? "visible") !== "hidden"
                          : attrs[field.name] === (field.options?.[0]?.value ?? "true") ||
                            attrs[field.name] === "true"
                      }
                      labelOn={
                        field.name === "visibility"
                          ? t("inspector.opt.visible")
                          : t((field.options?.[0]?.labelKey ?? "inspector.opt.visible") as MessageKey)
                      }
                      labelOff={
                        field.name === "visibility"
                          ? t("inspector.opt.hidden")
                          : t((field.options?.[1]?.labelKey ?? "inspector.opt.hidden") as MessageKey)
                      }
                      onChange={(on) => {
                        const v =
                          field.name === "visibility"
                            ? on
                              ? "visible"
                              : "hidden"
                            : on
                              ? (field.options?.[0]?.value ?? "true")
                              : (field.options?.[1]?.value ?? "false");
                        setAttrs((a) => ({ ...a, [field.name]: v }));
                        applyAttrPatch(field.name, v);
                      }}
                    />
                  ) : field.kind === "enum" && (field.options?.length ?? 0) <= 5 ? (
                    <SegmentBar
                      name={field.name}
                      testId={`insp-field-${field.name}`}
                      size="sm"
                      value={attrs[field.name] ?? field.options?.[0]?.value ?? ""}
                      onChange={(v) => {
                        setAttrs((a) => ({ ...a, [field.name]: v }));
                        applyAttrPatch(field.name, v);
                      }}
                      options={(field.options ?? []).map((o) => ({
                        value: o.value,
                        label: t(o.labelKey as MessageKey),
                      }))}
                    />
                  ) : field.kind === "enum" ? (
                    <select
                      className="ds-input"
                      data-testid={`insp-field-${field.name}`}
                      value={attrs[field.name] ?? field.options?.[0]?.value ?? ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        setAttrs((a) => ({ ...a, [field.name]: v }));
                        applyAttrPatch(field.name, v);
                      }}
                    >
                      {(field.options ?? []).map((o) => (
                        <option key={o.value} value={o.value}>
                          {t(o.labelKey as MessageKey)}
                        </option>
                      ))}
                    </select>
                  ) : field.kind === "boolean" ? (
                    <SwitchField
                      name={field.name}
                      testId={`insp-field-${field.name}`}
                      checked={attrs[field.name] === "true"}
                      labelOn={t("inspector.opt.on")}
                      labelOff={t("inspector.opt.off")}
                      onChange={(on) => {
                        const v = on ? "true" : "false";
                        setAttrs((a) => ({ ...a, [field.name]: v }));
                        applyAttrPatch(field.name, v);
                      }}
                    />
                  ) : field.kind === "textarea" || field.name === "textContent" ? (
                    <textarea
                      className="ds-chat-input"
                      rows={3}
                      data-testid={`insp-field-${field.name}`}
                      value={attrs[field.name] ?? ""}
                      onChange={(e) => setAttrs((a) => ({ ...a, [field.name]: e.target.value }))}
                      onBlur={(e) => applyAttrPatch(field.name, e.target.value)}
                    />
                  ) : (
                    <input
                      className="ds-input"
                      type={field.kind === "url" ? "url" : field.kind === "number" ? "number" : "text"}
                      data-testid={`insp-field-${field.name}`}
                      value={attrs[field.name] ?? ""}
                      onChange={(e) => setAttrs((a) => ({ ...a, [field.name]: e.target.value }))}
                      onBlur={(e) => applyAttrPatch(field.name, e.target.value)}
                    />
                  )}
                </Row>
              ))}
              <Sec id="api" title={t("inspector.api")} open={!!folds.api} onToggle={() => toggleFold("api")}>
                <div className="ds-insp-api" data-testid="api-connection">
                  <Row label={t("inspector.api.mode")}>
                    <select
                      className="ds-input"
                      data-testid="api-mode"
                      value={apiMode}
                      onChange={(e) => setApiMode(e.target.value as typeof apiMode)}
                    >
                      <option value="off">{t("inspector.api.off")}</option>
                      <option value="mock">{t("inspector.api.mock")}</option>
                      <option value="live">{t("inspector.api.live")}</option>
                    </select>
                  </Row>
                  {apiMode !== "off" ? (
                    <>
                      <Row label={t("inspector.api.method")}>
                        <select
                          className="ds-input"
                          data-testid="api-method"
                          value={apiMethod}
                          onChange={(e) => setApiMethod(e.target.value)}
                        >
                          {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                      </Row>
                      <Row label={t("inspector.api.url")}>
                        <input
                          className="ds-input"
                          type="url"
                          data-testid="api-url"
                          placeholder="https://api.example.com/…"
                          value={apiUrl}
                          onChange={(e) => setApiUrl(e.target.value)}
                        />
                      </Row>
                      <Row label={t("inspector.api.mockBody")}>
                        <textarea
                          className="ds-chat-input"
                          rows={3}
                          data-testid="api-mock"
                          value={apiMock}
                          onChange={(e) => setApiMock(e.target.value)}
                        />
                      </Row>
                      <div className="ds-insp-api-actions">
                        <button
                          type="button"
                          className="ds-btn"
                          data-testid="api-test"
                          onClick={() =>
                            setApiStatus(
                              apiMode === "mock"
                                ? t("inspector.api.status.mock")
                                : t("inspector.api.status.reserved"),
                            )
                          }
                        >
                          {t("inspector.api.test")}
                        </button>
                        <button
                          type="button"
                          className="ds-btn ghost"
                          data-testid="api-accept-mock"
                          onClick={() => setApiStatus(t("inspector.api.status.accepted"))}
                        >
                          {t("inspector.api.accept")}
                        </button>
                      </div>
                      <p className="ds-artifacts-empty" data-testid="api-status">
                        {apiStatus || t("inspector.api.status.idle")}
                      </p>
                    </>
                  ) : null}
                </div>
              </Sec>
            </div>
          ) : null}

          {pane === "events" ? (
            <div className="ds-insp-scroll" data-testid="insp-panel-events">
              <p className="ds-artifacts-empty">{t("inspector.ix.hint")}</p>
              <Row label={t("inspector.ix.trigger")}>
                <select
                  className="ds-input"
                  value={ixTrigger}
                  onChange={(e) => setIxTrigger(e.target.value)}
                >
                  {ELEMENT_TRIGGERS.map((tr) => (
                    <option key={tr.value} value={tr.value}>
                      {t(tr.labelKey as MessageKey)}
                    </option>
                  ))}
                </select>
              </Row>
              <Row label={t("inspector.ix.action")}>
                <select
                  className="ds-input"
                  value={ixAction}
                  onChange={(e) => setIxAction(e.target.value)}
                >
                  {ELEMENT_ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {t(a.labelKey as MessageKey)}
                    </option>
                  ))}
                </select>
              </Row>
              <button
                type="button"
                className="ds-btn"
                data-testid="ix-add"
                onClick={() =>
                  setIxList((list) => [...list, { trigger: ixTrigger, action: ixAction }])
                }
              >
                {t("inspector.ix.add")}
              </button>
              <ul className="ds-insp-ix-list" data-testid="events-list">
                {ixList.map((item, i) => (
                  <li key={`${item.trigger}-${item.action}-${i}`}>
                    {item.trigger} → {item.action}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      )}
    </aside>
  );
}
