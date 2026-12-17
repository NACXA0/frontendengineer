/**
 * Length value + unit — unit control sits inside the input on the right (PX % EM REM AUTO…).
 */
import { LENGTH_UNITS } from "../../../seams/desktop/inspectorCatalog.js";

export function UnitField({
  name,
  value,
  unit,
  onValueChange,
  onUnitChange,
  min,
  testId,
}: {
  name: string;
  value: string;
  unit: string;
  onValueChange: (v: string) => void;
  onUnitChange: (u: string) => void;
  min?: number;
  testId?: string;
}) {
  const isAuto = unit === "auto";
  return (
    <div className="ds-unit-field" data-testid={testId ?? `unit-${name}`}>
      <input
        className="ds-unit-input"
        type="number"
        name={name}
        value={isAuto ? "" : value}
        disabled={isAuto}
        min={min}
        step={1}
        onChange={(e) => onValueChange(e.target.value)}
        aria-label={name}
      />
      <select
        className="ds-unit-select"
        value={unit || "px"}
        aria-label={`${name} unit`}
        data-testid={`unit-btn-${name}`}
        onChange={(e) => onUnitChange(e.target.value)}
      >
        {LENGTH_UNITS.map((u) => (
          <option key={u.value} value={u.value}>
            {u.label}
          </option>
        ))}
      </select>
    </div>
  );
}
