/**
 * Radix Themes + Lucide chrome for the plugin UI.
 * Hydrates rail, segmented controls, selects, undo/redo, export.
 */
import React from "react";
import { createRoot } from "react-dom/client";
import {
  Theme,
  SegmentedControl,
  Select,
  Tooltip,
  IconButton,
  Button,
  Flex,
  Text,
  Kbd,
  RadioGroup,
  Slider,
  Popover,
} from "@radix-ui/themes";
import {
  Undo2,
  Redo2,
  Plus,
  FileText,
  Layers,
  Component,
  Variable,
  Paintbrush,
  Image,
  Library,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import {
  EyeOpenIcon,
  EyeNoneIcon,
  ViewVerticalIcon,
  SizeIcon,
  CropIcon,
  BoxModelIcon,
  BoxIcon,
  type IconProps,
} from "@radix-ui/react-icons";
import { lucideByName } from "./lucideMap";
import "@radix-ui/themes/styles.css";

const RADIX_ICON_MAP: Record<string, React.ComponentType<IconProps>> = {
  EyeOpenIcon,
  EyeNoneIcon,
  ViewVerticalIcon,
  SizeIcon,
  CropIcon,
  BoxModelIcon,
  BoxIcon,
};

function RadixNamedIcon({ name, ...rest }: { name: string } & IconProps) {
  const Icon = RADIX_ICON_MAP[name] || SizeIcon;
  return <Icon {...rest} />;
}

/* Monaco worker stub — read-only viewer does not need language services. */
declare global {
  interface Window {
    MonacoEnvironment?: { getWorker: () => Worker };
  }
}
if (typeof window !== "undefined") {
  window.MonacoEnvironment = {
    getWorker: () =>
      ({
        postMessage() {},
        terminate() {},
        addEventListener() {},
        removeEventListener() {},
        onmessage: null,
        onerror: null,
        onmessageerror: null,
        dispatchEvent: () => false,
      }) as unknown as Worker,
  };
}

function dispatchForm(el: Element): void {
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function post(type: string, payload: Record<string, unknown> = {}): void {
  const msg = { source: "frontendengineer", type, payload };
  try {
    parent.postMessage(msg, "*");
  } catch {
    /* ignore */
  }
  try {
    window.postMessage(msg, "*");
  } catch {
    /* ignore */
  }
}

function withTheme(node: React.ReactNode) {
  return (
    <Theme
      className="fe-theme-root"
      appearance="light"
      accentColor="indigo"
      grayColor="slate"
      radius="medium"
      scaling="95%"
      style={{ height: "auto", minHeight: 0 }}
    >
      {node}
    </Theme>
  );
}

function SegIsland({
  name,
  value,
  options,
}: {
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  const [val, setVal] = React.useState(value);
  React.useEffect(() => setVal(value), [value]);
  return (
    <SegmentedControl.Root
      value={val}
      onValueChange={(next) => {
        if (!next) return;
        setVal(next);
        const hidden = document.querySelector(
          `[data-testid=box-form] [name="${name}"]`,
        ) as HTMLInputElement | null;
        if (hidden) {
          hidden.value = name === "target" && next === "_self" ? "" : next;
          dispatchForm(hidden);
        }
        const host = document.querySelector(`[data-radix-toggle="${name}"]`);
        if (host) {
          host.setAttribute("data-value", next);
          host.dispatchEvent(
            new CustomEvent("fe-seg-change", { bubbles: true, detail: { name, value: next } }),
          );
        }
      }}
      size="1"
      className="fe-radix-seg"
      data-testid={`seg-${name}`}
      data-sync={name}
      data-value={val}
    >
      {options.map((opt) => (
        <SegmentedControl.Item key={opt.value} value={opt.value}>
          {opt.label}
        </SegmentedControl.Item>
      ))}
    </SegmentedControl.Root>
  );
}

function HistoryButtons() {
  return (
    <Flex gap="2" align="center" className="fe-history-btns">
      <Tooltip content="撤回 Ctrl+Z">
        <IconButton
          size="1"
          variant="soft"
          color="gray"
          data-testid="history-undo"
          onClick={() => post("history.undo")}
          aria-label="撤回"
        >
          <Undo2 size={14} strokeWidth={1.75} />
        </IconButton>
      </Tooltip>
      <Tooltip content="前进 Ctrl+Shift+Z">
        <IconButton
          size="1"
          variant="soft"
          color="gray"
          data-testid="history-redo"
          onClick={() => post("history.redo")}
          aria-label="前进"
        >
          <Redo2 size={14} strokeWidth={1.75} />
        </IconButton>
      </Tooltip>
      <Text size="1" color="gray" className="fe-history-hint">
        <Kbd size="1">Ctrl</Kbd>+<Kbd size="1">Z</Kbd>
        {" / "}
        <Kbd size="1">Ctrl</Kbd>+<Kbd size="1">⇧</Kbd>+<Kbd size="1">Z</Kbd>
      </Text>
    </Flex>
  );
}

function TagSelectIsland({ value, options }: { value: string; options: string[] }) {
  const [val, setVal] = React.useState(value || "div");
  React.useEffect(() => setVal(value || "div"), [value]);
  return (
    <Select.Root
      value={val}
      onValueChange={(next) => {
        setVal(next);
        const sel = document.querySelector(
          "[data-testid=html-tag]",
        ) as HTMLSelectElement | null;
        if (sel) {
          sel.value = next;
          dispatchForm(sel);
        }
      }}
      size="1"
    >
      <Select.Trigger data-testid="html-tag-radix" />
      <Select.Content position="popper">
        {options.map((t) => (
          <Select.Item key={t} value={t}>
            {t}
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

function NativeSelectIsland({
  selectEl,
  testId,
}: {
  selectEl: HTMLSelectElement;
  testId?: string;
}) {
  const options = Array.from(selectEl.options).map((o) => ({
    value: o.value,
    label: o.textContent || o.value,
  }));
  const [val, setVal] = React.useState(selectEl.value);
  React.useEffect(() => {
    const sync = () => setVal(selectEl.value);
    selectEl.addEventListener("change", sync);
    return () => selectEl.removeEventListener("change", sync);
  }, [selectEl]);
  const toItem = (v: string) => (v === "" ? "__empty" : v);
  const fromItem = (v: string) => (v === "__empty" ? "" : v);
  return (
    <Select.Root
      value={toItem(val || options[0]?.value || "")}
      onValueChange={(next) => {
        const real = fromItem(next);
        setVal(real);
        selectEl.value = real;
        dispatchForm(selectEl);
      }}
      size="1"
    >
      <Select.Trigger data-testid={testId} />
      <Select.Content position="popper">
        {options.map((o) => (
          <Select.Item key={toItem(o.value)} value={toItem(o.value)}>
            {o.label || "(空)"}
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

function ModeTabsIsland({ value }: { value: string }) {
  const [val, setVal] = React.useState(value);
  return (
    <SegmentedControl.Root
      value={val}
      onValueChange={(next) => {
        if (!next) return;
        setVal(next);
        const btn = document.querySelector(
          `[data-mode-target="${next}"]`,
        ) as HTMLButtonElement | null;
        btn?.click();
      }}
      size="1"
      className="fe-radix-mode-tabs"
      data-testid="mode-tabs-radix"
    >
      <SegmentedControl.Item value="preview">预览</SegmentedControl.Item>
      <SegmentedControl.Item value="edit">编辑</SegmentedControl.Item>
    </SegmentedControl.Root>
  );
}

function PropTabsIsland({ value }: { value: string }) {
  const [val, setVal] = React.useState(value);
  return (
    <SegmentedControl.Root
      value={val}
      onValueChange={(next) => {
        if (!next) return;
        setVal(next);
        const btn = document.querySelector(
          `[data-prop-pane="${next}"]`,
        ) as HTMLButtonElement | null;
        btn?.click();
      }}
      size="1"
      className="fe-radix-prop-tabs"
      data-testid="prop-tabs-radix"
    >
      <SegmentedControl.Item value="style">样式</SegmentedControl.Item>
      <SegmentedControl.Item value="attrs">设置</SegmentedControl.Item>
      <SegmentedControl.Item value="events">交互</SegmentedControl.Item>
    </SegmentedControl.Root>
  );
}

/** Webflow left rail: Add / Pages / Components / Variables / Navigator / Selectors / Assets / Libraries */
function RailIsland({ value }: { value: string }) {
  const [val, setVal] = React.useState(value || "navigator");
  React.useEffect(() => setVal(value || "navigator"), [value]);
  const toggle = (name: string) => {
    const next = val === name ? "none" : name;
    setVal(next);
    document.dispatchEvent(
      new CustomEvent("fe-left-panel", { bubbles: true, detail: { panel: next } }),
    );
    post("left.panel", { panel: next });
  };
  const item = (
    name: string,
    label: string,
    Icon: LucideIcon,
    testId: string,
    shortcut: string,
  ) => (
    <Tooltip content={`${label}${shortcut ? ` (${shortcut})` : ""}`} key={name}>
      <IconButton
        size="1"
        variant={val === name ? "soft" : "ghost"}
        color={val === name ? "indigo" : "gray"}
        highContrast={val === name}
        data-testid={testId}
        data-left-panel={name}
        aria-label={label}
        aria-pressed={val === name}
        onClick={() => toggle(name)}
      >
        <Icon size={16} strokeWidth={1.75} />
      </IconButton>
    </Tooltip>
  );
  return (
    <Flex
      direction="column"
      gap="5"
      align="center"
      className="fe-rail-react"
      data-testid="rail-radix"
      style={{ gap: "1rem" }}
    >
      {item("add", "添加", Plus, "rail-add", "A")}
      {item("pages", "页面", FileText, "rail-pages", "P")}
      {item("components", "组件", Component, "rail-components", "")}
      {item("variables", "变量", Variable, "rail-variables", "")}
      {item("navigator", "页面结构", Layers, "rail-navigator", "Z")}
      {item("selectors", "样式选择器", Paintbrush, "rail-selectors", "")}
      {item("assets", "资产", Image, "rail-assets", "")}
      {item("libraries", "图书馆", Library, "rail-libraries", "")}
      <span hidden data-testid="side-outline" />
      <span hidden data-testid="side-component" />
    </Flex>
  );
}

function RadioIsland({
  name,
  value,
  options,
}: {
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  const [val, setVal] = React.useState(value);
  React.useEffect(() => setVal(value), [value]);
  return (
    <RadioGroup.Root
      value={val}
      onValueChange={(next) => {
        setVal(next);
        const hidden = document.querySelector(
          `[data-testid=box-form] [name="${name}"]`,
        ) as HTMLInputElement | null;
        if (hidden) {
          hidden.value = next;
          dispatchForm(hidden);
        }
      }}
      size="1"
      data-testid={`radio-${name}`}
    >
      <Flex gap="2" wrap="wrap">
        {options.map((o) => (
          <Text as="label" size="1" key={o.value}>
            <Flex gap="1" align="center">
              <RadioGroup.Item value={o.value} />
              {o.label}
            </Flex>
          </Text>
        ))}
      </Flex>
    </RadioGroup.Root>
  );
}

function SliderIsland({
  name,
  value,
  min,
  max,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
}) {
  const [val, setVal] = React.useState(value);
  React.useEffect(() => setVal(value), [value]);
  return (
    <Slider
      size="1"
      min={min}
      max={max}
      value={[val]}
      onValueChange={(v) => {
        const next = v[0] ?? min;
        setVal(next);
        const hidden = document.querySelector(
          `[data-testid=box-form] [name="${name}"]`,
        ) as HTMLInputElement | null;
        if (hidden) {
          hidden.value = String(next);
          dispatchForm(hidden);
        }
      }}
      data-testid={`slider-${name}`}
    />
  );
}

type MonacoEditorLike = {
  dispose: () => void;
  setValue: (v: string) => void;
  getValue: () => string;
};

const monacoEditors = new WeakMap<HTMLElement, MonacoEditorLike>();

function UnitIsland({
  name,
  value,
  options,
}: {
  name: string;
  value: string;
  options: { value: string; label: string }[];
}) {
  const [val, setVal] = React.useState(value || "px");
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setVal(value || "px"), [value]);

  const apply = (next: string) => {
    setVal(next);
    setOpen(false);
    const hidden = document.querySelector(
      `[data-unit-hidden="${name}"]`,
    ) as HTMLInputElement | null;
    const input = document.querySelector(
      `[data-unit-input="${name}"]`,
    ) as HTMLInputElement | null;
    const btn = document.querySelector(
      `[data-radix-unit="${name}"]`,
    ) as HTMLButtonElement | null;
    if (hidden) {
      hidden.value = next;
      dispatchForm(hidden);
    }
    if (btn) {
      btn.setAttribute("data-value", next);
      btn.textContent = next.toUpperCase();
    }
    if (input) {
      if (next === "auto") {
        input.value = "";
        input.disabled = true;
      } else {
        input.disabled = false;
      }
      dispatchForm(input);
    }
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger>
        <button
          type="button"
          className="fe-unit-btn"
          data-testid={`unit-btn-${name}`}
          aria-label={`${name} 单位`}
        >
          {val.toUpperCase()}
        </button>
      </Popover.Trigger>
      <Popover.Content
        size="1"
        side="bottom"
        align="end"
        className="fe-unit-pop"
        style={{ padding: 4, minWidth: 0, width: "max-content", maxWidth: 72 }}
      >
        <Flex direction="column" gap="1" style={{ minWidth: 0 }}>
          {options.map((o) => (
            <Button
              key={o.value}
              size="1"
              variant={val === o.value ? "soft" : "ghost"}
              color={val === o.value ? "indigo" : "gray"}
              highContrast={val === o.value}
              onClick={() => apply(o.value)}
              style={{ justifyContent: "center", minWidth: 0, width: "100%" }}
            >
              {o.label}
            </Button>
          ))}
        </Flex>
      </Popover.Content>
    </Popover.Root>
  );
}

function IconPopIsland({
  name,
  value,
  options,
}: {
  name: string;
  value: string;
  options: { value: string; label: string; icon: string }[];
}) {
  const [val, setVal] = React.useState(value);
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setVal(value), [value]);
  const current = options.find((o) => o.value === val) || options[0];

  const apply = (next: string) => {
    setVal(next);
    setOpen(false);
    const hidden = document.querySelector(
      `[data-testid=box-form] [name="${name}"]`,
    ) as HTMLInputElement | null;
    if (hidden) {
      hidden.value = next;
      dispatchForm(hidden);
    }
    const host = document.querySelector(`[data-radix-icon-pop="${name}"]`);
    if (host) host.setAttribute("data-value", next);
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger>
        <button
          type="button"
          className="fe-icon-pop-trigger"
          data-testid={`icon-pop-${name}`}
          aria-label={current?.label || name}
        >
          <Flex align="center" gap="2">
            <RadixNamedIcon name={current?.icon || "SizeIcon"} />
            <span>{current?.label || val}</span>
          </Flex>
          <ChevronDown size={12} strokeWidth={1.75} aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Content size="1" side="bottom" align="start" className="fe-icon-pop-menu">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className="fe-icon-pop-item"
            data-active={val === o.value ? "true" : "false"}
            onClick={() => apply(o.value)}
          >
            <RadixNamedIcon name={o.icon} />
            <span>{o.label}</span>
          </button>
        ))}
      </Popover.Content>
    </Popover.Root>
  );
}

function MonacoReadonly({ value, host }: { value: string; host: HTMLElement }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const editorRef = React.useRef<MonacoEditorLike | null>(null);

  React.useEffect(() => {
    let disposed = false;
    (async () => {
      try {
        const monaco = await import("monaco-editor/esm/vs/editor/editor.api");
        await import("monaco-editor/esm/vs/basic-languages/typescript/typescript");
        if (disposed || !ref.current) return;
        const editor = monaco.editor.create(ref.current, {
          value,
          language: "typescript",
          readOnly: true,
          minimap: { enabled: false },
          lineNumbers: "off",
          folding: false,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          fontSize: 11,
          lineHeight: 16,
          padding: { top: 8, bottom: 8 },
          automaticLayout: true,
          domReadOnly: true,
          renderLineHighlight: "none",
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
            useShadows: false,
          },
        });
        editorRef.current = editor;
        monacoEditors.set(host, editor);
        ref.current.setAttribute("data-monaco-ready", "true");
      } catch {
        if (ref.current) {
          ref.current.textContent = value;
          ref.current.classList.add("fe-monaco-fallback");
        }
      }
    })();
    return () => {
      disposed = true;
      monacoEditors.delete(host);
      editorRef.current?.dispose();
      editorRef.current = null;
    };
  }, [host]);

  React.useEffect(() => {
    if (editorRef.current && value !== editorRef.current.getValue()) {
      editorRef.current.setValue(value);
    } else if (ref.current?.classList.contains("fe-monaco-fallback")) {
      ref.current.textContent = value;
    }
  }, [value]);

  return (
    <div className="fe-monaco-wrap" data-testid="monaco-wrap">
      <div
        ref={ref}
        className="fe-monaco-readonly"
        data-testid="monaco-readonly"
      />
    </div>
  );
}

function ExportButton() {
  return (
    <Button
      size="1"
      highContrast
      data-testid="export-radix"
      onClick={() => {
        const native = document.querySelector(
          "[data-testid=export]",
        ) as HTMLButtonElement | null;
        native?.click();
      }}
    >
      导出
    </Button>
  );
}

/** Paint Lucide into [data-lucide="IconName"] placeholders. */
function hydrateLucidePlaceholders(): void {
  document.querySelectorAll<HTMLElement>("[data-lucide]").forEach((el) => {
    if (el.dataset.lucideMounted) return;
    const name = el.getAttribute("data-lucide") || "Square";
    el.dataset.lucideMounted = "1";
    const Icon = lucideByName(name);
    createRoot(el).render(<Icon size={14} strokeWidth={1.75} aria-hidden />);
  });
}

function mountSegs(): void {
  document.querySelectorAll<HTMLElement>("[data-radix-toggle]").forEach((host) => {
    if (host.dataset.radixMounted) return;
    host.dataset.radixMounted = "1";
    const name = host.getAttribute("data-radix-toggle") || "";
    const value = host.getAttribute("data-value") || "";
    let options: { value: string; label: string }[] = [];
    try {
      options = JSON.parse(host.getAttribute("data-options") || "[]");
    } catch {
      options = [];
    }
    createRoot(host).render(withTheme(<SegIsland name={name} value={value} options={options} />));
  });
}

function mountTagSelect(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-tag-select]");
  if (!host || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  const value = host.getAttribute("data-value") || "div";
  let options: string[] = [];
  try {
    options = JSON.parse(host.getAttribute("data-options") || "[]");
  } catch {
    options = [];
  }
  const native = document.querySelector<HTMLSelectElement>("[data-testid=html-tag]");
  if (native) native.classList.add("fe-native-hidden");
  createRoot(host).render(withTheme(<TagSelectIsland value={value} options={options} />));
}

function mountHistory(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-history]");
  if (!host || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  createRoot(host).render(withTheme(<HistoryButtons />));
}

function mountModeTabs(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-mode-tabs]");
  if (!host || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  const value = host.getAttribute("data-value") || "preview";
  const nav = document.querySelector(".fe-tabs");
  if (nav) {
    nav.classList.add("fe-native-hidden");
    nav.setAttribute("aria-hidden", "true");
  }
  createRoot(host).render(withTheme(<ModeTabsIsland value={value} />));
}

function mountPropTabs(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-prop-tabs]");
  if (!host || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  const value = host.getAttribute("data-value") || "style";
  const nav = document.querySelector(".fe-prop-tabs");
  if (nav) {
    nav.classList.add("fe-native-hidden");
    nav.setAttribute("aria-hidden", "true");
  }
  createRoot(host).render(withTheme(<PropTabsIsland value={value} />));
}

function mountRail(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-rail]");
  if (!host || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  const value = host.getAttribute("data-value") || "navigator";
  const nav = document.querySelector(".fe-rail");
  if (nav) {
    nav.classList.add("fe-native-hidden");
    nav.setAttribute("aria-hidden", "true");
  }
  createRoot(host).render(withTheme(<RailIsland value={value} />));
}

function mountViewport(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-viewport]");
  const native = document.querySelector<HTMLSelectElement>("[data-testid=viewport]");
  if (!host || !native || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  native.classList.add("fe-native-hidden");
  native.setAttribute("aria-hidden", "true");
  createRoot(host).render(
    withTheme(<NativeSelectIsland selectEl={native} testId="viewport-radix" />),
  );
}

function mountFormSelects(): void {
  document
    .querySelectorAll<HTMLSelectElement>(
      ".fe-box-form select:not(.fe-native-hidden):not([data-testid=html-tag])",
    )
    .forEach((sel) => {
      if (sel.dataset.radixMounted) return;
      const wrap = document.createElement("div");
      wrap.className = "fe-radix-host fe-radix-select-wrap";
      sel.parentNode?.insertBefore(wrap, sel);
      sel.classList.add("fe-native-hidden");
      sel.dataset.radixMounted = "1";
      wrap.dataset.radixMounted = "1";
      createRoot(wrap).render(withTheme(<NativeSelectIsland selectEl={sel} />));
    });
}

function mountExport(): void {
  const host = document.querySelector<HTMLElement>("[data-radix-export]");
  if (!host || host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  const native = document.querySelector<HTMLButtonElement>("[data-testid=export]");
  if (native) {
    native.classList.add("fe-native-hidden");
    native.setAttribute("aria-hidden", "true");
    native.tabIndex = -1;
  }
  createRoot(host).render(withTheme(<ExportButton />));
}

function mountRadios(): void {
  document.querySelectorAll<HTMLElement>("[data-radix-radio]").forEach((host) => {
    if (host.dataset.radixMounted) return;
    host.dataset.radixMounted = "1";
    const name = host.getAttribute("data-radix-radio") || "";
    const value = host.getAttribute("data-value") || "";
    let options: { value: string; label: string }[] = [];
    try {
      options = JSON.parse(host.getAttribute("data-options") || "[]");
    } catch {
      options = [];
    }
    createRoot(host).render(
      withTheme(<RadioIsland name={name} value={value} options={options} />),
    );
  });
}

function mountSliders(): void {
  document.querySelectorAll<HTMLElement>("[data-radix-slider]").forEach((host) => {
    if (host.dataset.radixMounted) return;
    host.dataset.radixMounted = "1";
    const name = host.getAttribute("data-radix-slider") || "";
    const value = Number(host.getAttribute("data-value") || "0");
    const min = Number(host.getAttribute("data-min") || "0");
    const max = Number(host.getAttribute("data-max") || "100");
    createRoot(host).render(
      withTheme(<SliderIsland name={name} value={value} min={min} max={max} />),
    );
  });
}

function decodeMonacoValue(raw: string): string {
  return raw
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function mountMonacoHost(host: HTMLElement): void {
  if (host.dataset.radixMounted) return;
  host.dataset.radixMounted = "1";
  const value = decodeMonacoValue(host.getAttribute("data-value") || "");
  createRoot(host).render(withTheme(<MonacoReadonly value={value} host={host} />));
}

function setMonacoHostValue(host: HTMLElement, text: string): void {
  host.setAttribute("data-value", text);
  const editor = monacoEditors.get(host);
  if (editor) {
    if (editor.getValue() !== text) editor.setValue(text);
    return;
  }
  const fallback = host.querySelector(".fe-monaco-fallback") as HTMLElement | null;
  if (fallback) fallback.textContent = text;
}

function mountMonaco(): void {
  document.querySelectorAll<HTMLElement>("[data-radix-monaco]").forEach(mountMonacoHost);
}

function mountUnits(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-radix-unit]").forEach((btn) => {
    if (btn.dataset.radixMounted) return;
    btn.dataset.radixMounted = "1";
    const name = btn.getAttribute("data-radix-unit") || "";
    const value = btn.getAttribute("data-value") || "px";
    let options: { value: string; label: string }[] = [];
    try {
      options = JSON.parse(btn.getAttribute("data-options") || "[]");
    } catch {
      options = [];
    }
    const host = document.createElement("div");
    host.className = "fe-radix-host fe-unit-pop-host";
    btn.replaceWith(host);
    host.dataset.radixMounted = "1";
    createRoot(host).render(
      withTheme(<UnitIsland name={name} value={value} options={options} />),
    );
  });
}

function mountIconPops(): void {
  document.querySelectorAll<HTMLElement>("[data-radix-icon-pop]").forEach((host) => {
    if (host.dataset.radixMounted) return;
    host.dataset.radixMounted = "1";
    const name = host.getAttribute("data-radix-icon-pop") || "";
    const value = host.getAttribute("data-value") || "";
    let options: { value: string; label: string; icon: string }[] = [];
    try {
      options = JSON.parse(host.getAttribute("data-options") || "[]");
    } catch {
      options = [];
    }
    createRoot(host).render(
      withTheme(<IconPopIsland name={name} value={value} options={options} />),
    );
  });
}

(
  window as unknown as {
    __feMountMonaco?: (el: HTMLElement) => void;
    __feSetMonacoValue?: (el: HTMLElement, text: string) => void;
    __feGetMonacoValue?: (el: HTMLElement) => string;
  }
).__feMountMonaco = mountMonacoHost;
(
  window as unknown as {
    __feSetMonacoValue?: (el: HTMLElement, text: string) => void;
  }
).__feSetMonacoValue = setMonacoHostValue;
(
  window as unknown as {
    __feGetMonacoValue?: (el: HTMLElement) => string;
  }
).__feGetMonacoValue = (el) => monacoEditors.get(el)?.getValue() || "";

function boot(): void {
  document.documentElement.classList.add("radix-themes");
  mountHistory();
  mountModeTabs();
  mountRail();
  mountPropTabs();
  mountViewport();
  mountExport();
  mountSegs();
  mountTagSelect();
  mountFormSelects();
  mountRadios();
  mountSliders();
  mountUnits();
  mountIconPops();
  mountMonaco();
  hydrateLucidePlaceholders();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
