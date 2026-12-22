import { Footprints } from "lucide-react";
import { formatTime, lineColor } from "../utilities";

export function RouteTimelineView(props) {
  const { completed, legs, current } = props.progress;
  const last = legs.at(-1);

  return (
    <>
      {props.progress.offRoute && (
        <p role="status">Your last location is far from this route. Showing the full SL journey.</p>
      )}
      <div className="card timeline">
        {props.onSelectLeg && <p className="sub legHint">
          {props.progress.manual
            ? "Tap another section to move, or tap the selected one to clear it."
            : "Tap a section here or on the map to mark where you are."}
        </p>}
        {completed.length > 0 && (
          <details className="completedLegs">
            <summary>{completed.length} completed {completed.length === 1 ? "section" : "sections"}</summary>
            {completed.map(legRowCB)}
          </details>
        )}
        {legs.map(legRowCB)}
        <div className="timelineRow end">
          <span className="timelineTime">{formatTime(props.trip.arrival)}</span>
          <span className="timelineDot"></span>
          <div>
            <div className="t2">{props.meetup.place}</div>
            <div className="sub">Arrive · meetup starts {formatTime(props.meetup.startTime)}</div>
          </div>
        </div>
      </div>
      {props.tooEarly && <p className="sub">The others can see your planned arrival. From 2 hours before the meetup it follows SL's delays while the app is open.</p>}
      {props.sharing && <p role="status">{props.hasEta ? "Your ETA is being shared." : "No current ETA."} Open the meetup to check in.</p>}
    </>
  );

  function legRowCB(leg, index, section) {
    const legIndex = section === completed ? index : completed.length + index;
    function selectLegACB() {
      props.onSelectLeg(legIndex);
    }
    const connector = leg.kind === "ride" ? lineColor(leg) : "walk";

    return (
      <button key={legIndex} type="button" className={"timelineRow " + connector}
        disabled={!props.onSelectLeg} onClick={selectLegACB} aria-current={leg === current ? "step" : undefined}
        aria-pressed={!!props.progress.manual && leg === current}>
        <span className="timelineTime">{formatTime(leg.from.time)}</span>
        <span className="timelineDot"></span>
        <span>
          {leg === current && <span className="cap">{props.progress.manual ? "Selected" : "Near you"}</span>}
          <span className="t2">{leg.from.name}</span>
          {legDetail(leg)}
        </span>
      </button>
    );
  }

  function legDetail(leg) {
    if (leg.kind === "ride") {
      return (
        <span className="row sub">
          <span className={"lineBadge " + lineColor(leg)}>{leg.name}</span>
          <span>towards {leg.direction} · {stopsText(leg.stops)}</span>
        </span>
      );
    }

    if (leg.kind === "transfer") return <span className="sub">Transfer · {leg.minutes} min</span>;

    const destination = leg === last ? props.meetup.place : leg.to.name;
    const distance = leg.distance ? " · " + leg.distance + " m" : "";
    return (
      <span className="row sub">
        <Footprints size={14} />
        <span>Walk {leg.minutes} min to {destination}{distance}</span>
      </span>
    );
  }
}

function stopsText(stops) {
  return stops === 1 ? "1 stop" : stops + " stops";
}
