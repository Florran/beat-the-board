import { MeetupIconView } from "./MeetupIconView";
import { goingPeople } from "../utilities";

export function MeetupResultsView(props) {
  function attendeeRowCB(person) {
    function lateClickACB() {
      props.onReportLate(person.uid);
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
      {props.error && <p role="alert">{props.error}</p>}
      <div className="card col">
        {goingPeople(props.meetup).map(attendeeRowCB)}
      </div>
    </div>
  );
}
