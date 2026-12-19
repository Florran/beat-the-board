import { MeetupRulesView } from "./MeetupRulesView";
import { MeetupIconView } from "./MeetupIconView";
import { goingPeople, formatTime } from "../utilities";

export function MeetupResultsView(props) {
  function attendeeRowCB(person) {
    function lateClickACB() {
      props.onReportLate(person.uid);
    }

    // the check-in decides the result, reports are only for older meetups without it
    const arrivedAt = props.meetup.progress?.[person.uid]?.arrivedAt;
    if (props.meetup.liveEnabled) {
      return (
        <div key={person.uid} className="between">
          <div className="t2">{person.username}</div>
          <span className="sub">{arrivedAt ? "Checked in " + formatTime(arrivedAt) : "Didn't check in"}</span>
        </div>
      );
    }

    return (
      <div key={person.uid} className="between">
        <div className="t2">{person.username}</div>
        {person.uid !== props.me && (props.reported.includes(person.uid)
          ? <span className="sub">Reported</span>
          : <button className="pill sm" onClick={lateClickACB}>Late</button>)}
      </div>
    );
  }

  return (
    <div className="col">
      <a href="#/" className="sub">← Home</a>
      <div className="t2"><MeetupIconView icon={props.meetup.icon} /> {props.meetup.title} @ {props.meetup.place}</div>
      <div className="label">Results</div>
      <MeetupRulesView meetup={props.meetup} />
      {props.error && <p role="alert">{props.error}</p>}
      <div className="card col">
        {goingPeople(props.meetup).map(attendeeRowCB)}
      </div>
    </div>
  );
}
