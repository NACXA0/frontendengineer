/**
 * Webflow-style on/off switch for binary settings (visibility, disabled, …).
 */
export function SwitchField({
  name,
  checked,
  onChange,
  labelOn,
  labelOff,
  testId,
}: {
  name: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  labelOn?: string;
  labelOff?: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={name}
      title={checked ? labelOn : labelOff}
      className={`ds-switch ${checked ? "is-on" : ""}`}
      data-testid={testId ?? `switch-${name}`}
      onClick={() => onChange(!checked)}
    >
      <span className="ds-switch-thumb" />
      <span className="ds-switch-text">{checked ? labelOn : labelOff}</span>
    </button>
  );
}
