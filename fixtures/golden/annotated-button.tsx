/* @frontendengineer: pageId=Buttons */
import { Button } from "ui/Button";

export function Buttons() {
  return (
    <div className="relative" data-page="Buttons">
      {/* @frontendengineer: locked shapeId=btn level=L0 immutable basis */}
      {/* @frontendengineer: editable prop=variant */}
      {/* @frontendengineer: editable prop=disabled */}
      {/* @frontendengineer: slot name=label */}
      <Button data-fe-id={"btn"} label="Save" variant="primary" disabled={false} />
    </div>
  );
}
