import { TriangleExclamationPoint } from "lucide-react";
import { formatTime, lineColor } from "../utilities";

export function RouteDisruptionView(props) {
  const disruption = props.disruption;

  return (
    <div role="status">
      {disruption && (
        <div className="hero">
          <div className="row">
            {disruption.line ? (
              <span className={"lineBadge " + lineColor(disruption.line)}>{disruption.line.name}</span>
            ) : (
              <TriangleExclamationPoint size={18} aria-hidden="true" />
            )}
            <span className="t1">{disruption.title}</span>
          </div>
          <div>
            {disruption.arrival && <div className="t2">Arrive {formatTime(disruption.arrival)}</div>}
            <div className="sub">{disruption.detail}</div>
          </div>
        </div>
      )}
    </div>
  );
}
