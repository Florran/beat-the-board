
export function MeetupGoingView(props) {
  function attendeeRowCB(name) {
    return (
      <div key={name} className="between">
        <div className="row">
          <div className={name === props.me ? "avatar me" : "avatar"}>{name.slice(0, 2).toUpperCase()}</div>
          <div className="t2">
            {name === props.me ? "You" : name}
            {name === props.meetup.host && <span className="sub"> host</span>}
          </div>
        </div>
        <span className="pill sm">going</span>
      </div>
    );
  }

  return (
    <div className="col">
      <div className="label">Going ({props.meetup.attendees.length})</div>
      <div className="card col">
        {props.meetup.attendees.map(attendeeRowCB)}
      </div>
    </div>
  );
}
