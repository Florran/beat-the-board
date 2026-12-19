
import { AttendeeView } from "./AttendeeView";
import { goingPeople } from "../utilities";

export function MeetupGoingView(props) {
  function attendeeRowCB(person) {
    return (
      <div key={person.uid} className="between">
        <AttendeeView name={person.username} isMe={person.uid === props.me} isHost={person.uid === props.meetup.host} />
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
