
import { goingPeople } from "../utilities";

export function MeetupGoingView(props) {
  function attendeeRowCB(person) {
    return (
      <div key={person.uid} className="between">
        <div className="row">
          <div className={person.uid === props.me ? "avatar me" : "avatar"}>{person.username.slice(0, 2).toUpperCase()}</div>
          <div className="t2">
            {person.uid === props.me ? "You" : person.username}
            {person.uid === props.meetup.host && <span className="sub"> host</span>}
          </div>
        </div>
        <span className="pill sm">going</span>
      </div>
    );
  }

  const going = goingPeople(props.meetup);

  return (
    <div className="col">
      <div className="label">Going ({going.length})</div>
      <div className="card col">
        {going.map(attendeeRowCB)}
      </div>
    </div>
  );
}
