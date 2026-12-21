import { formatDayTime, formatTime, leaveText, lineColor, goingPeople, mapBounds, tripStartPoint } from "../utilities";
import { MapView } from "./MapView";
import { MeetupIconView } from "./MeetupIconView";
import { TriangleExclamationPoint } from "lucide-react";
import { Fragment } from "react";

export function NextMeetupView(props) {
  function openClickACB() {
    props.onMeetupSelect(props.meetup.id);
  }

  const leave = props.trip && leaveText(props.trip.departure, props.now);

  return (
    <div className="col">
      <div className="label">Next meetup</div>
      <div className="hero nextMeetup">
        <div className="between">
          <div>
            <div className="t1"><MeetupIconView icon={props.meetup.icon} /> {props.meetup.title} @ {props.meetup.place}</div>
            <div className="sub">{formatDayTime(props.meetup.startTime)}</div>
          </div>
          <div className="stack">{goingPeople(props.meetup).map(avatarCB)}</div>
        </div>
        {props.trip && (
          <div className="panel">
            <div>
              <div className="between cap">
                <span>{leave.label}</span>
                <span>Arrive</span>
              </div>
              <div className="between">
                <span className="num">{leave.value}</span>
                <span className="num2">{formatTime(props.trip.arrival)}</span>
              </div>
            </div>
            <div className="row">{props.trip.lines.map(lineBadgeCB)}</div>
            {props.trip.delay > 0 && <div className="sub"><TriangleExclamationPoint size={14} /> Delayed {props.trip.delay} min</div>}
            <a className="sub routeLink" href="#/route">See route →</a>
          </div>
        )}
        {!props.trip && props.hasRoute && <a className="sub routeLink" href="#/route">See route →</a>}
        {props.trip && props.meetup.coord && (
          <MapView
            place={props.meetup}
            start={tripStartPoint(props.trip)}
            legs={props.trip.legs}
            bounds={mapBounds(props.meetup, props.trip)}
          />
        )}
        <a className="btn light" href="#/meetup" onClick={openClickACB} >Open meetup →</a>
      </div>
    </div>
  );

  function lineBadgeCB(line, index) {
    return (
      <Fragment key={index}>
        {index > 0 && <span>→</span>}
        <span className={"lineBadge " + lineColor(line)}>{line.name}</span>
      </Fragment>
    );
  }

  function avatarCB(person) {
    return <div key={person.uid} className="avatar">{person.username.slice(0, 2).toUpperCase()}</div>;
  }
}
