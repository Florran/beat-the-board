import { Footprints } from "lucide-react";
import { formatTime, lineColor } from "../utilities";

export function RouteTimelineView(props) {
  const legs = props.trip.legs;
  const last = legs[legs.length - 1];

  return (
    <>
      <div className="card timeline">
        {legs.map(legRowCB)}
        <div className="timelineRow end">
          <span className="timelineTime">{formatTime(props.trip.arrival)}</span>
          <span className="timelineDot"></span>
          <div>
            <div className="t2">{last.to.name}</div>
            <div className="sub">Arrive · meetup starts {formatTime(props.meetup.startTime)}</div>
          </div>
        </div>
      </div>
      {props.tooEarly && <p className="sub">Your ETA is shared automatically from 2 hours before the meetup while the app is open.</p>}
      {props.sharing && <p role="status">{props.hasEta ? "Your ETA is being shared." : "No current ETA."} Open the meetup to check in.</p>}
    </>
  );

  function legRowCB(leg, index) {
    const connector = leg.kind === "ride" ? lineColor(leg) : "walk";

    return (
      <div key={index} className={"timelineRow " + connector}>
        <span className="timelineTime">{formatTime(leg.from.time)}</span>
        <span className="timelineDot"></span>
        <div>
          <div className="t2">{leg.from.name}</div>
          {legDetail(leg)}
        </div>
      </div>
    );
  }

  function legDetail(leg) {
    if (leg.kind === "ride") {
      return (
        <div className="row sub">
          <span className={"lineBadge " + lineColor(leg)}>{leg.name}</span>
          <span>towards {leg.direction} · {stopsText(leg.stops)}</span>
        </div>
      );
    }

    if (leg.kind === "transfer") return <div className="sub">Transfer · {leg.minutes} min</div>;

    const distance = leg.distance ? " · " + leg.distance + " m" : "";
    return (
      <div className="row sub">
        <Footprints size={14} />
        <span>Walk {leg.minutes} min to {leg.to.name}{distance}</span>
      </div>
    );
  }
}

function stopsText(stops) {
  return stops === 1 ? "1 stop" : stops + " stops";
}
