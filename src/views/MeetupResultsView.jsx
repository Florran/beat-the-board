import { MeetupIconView } from "./MeetupIconView";

export function MeetupResultsView(props) {
  function attendeeRowCB(name) {
    function lateClickACB() {
      props.onReportLate(name);
    }

    return (
      <div key={name} className="between">
        <div className="t2">{name}</div>
        {name !== props.me && (props.reported.includes(name)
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
      <div className="card col">
        {props.meetup.attendees.map(attendeeRowCB)}
      </div>
    </div>
  );
}
