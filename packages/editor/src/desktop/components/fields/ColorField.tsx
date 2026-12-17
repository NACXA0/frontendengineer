/** Native `<input type="color">` + hex text (Webflow-simple). */

function toHex(css: string): string {
  if (/^#[0-9a-fA-F]{6}$/.test(css)) return css;
  if (/^#[0-9a-fA-F]{3}$/.test(css)) {
    const r = css[1]!;
    const g = css[2]!;
    const b = css[3]!;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return "#18181b";
}

export function ColorField({
  name,
  value,
  onChange,
  testId,
}: {
  name: string;
  value: string;
  onChange: (v: string) => void;
  testId?: string;
}) {
  const hex = toHex(value || "#18181b");
  return (
    <div className="ds-color-field" data-testid={testId ?? `color-${name}`}>
      <input
        type="color"
        className="ds-color-native"
        value={hex}
        aria-label={name}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="text"
        className="ds-color-hex"
        value={value || hex}
        spellCheck={false}
        placeholder="#146ef5"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
