import { formatDayTime } from "../utilities";
import { MeetupIconView } from "./MeetupIconView";

export function CancelledMeetupsView(props) {
  function cancelledCardCB(meetup) {
    function cardClickACB() {
      props.onMeetupSelect(meetup.id);
    }

    return (
      <a key={meetup.id} href="#/meetup" className="card" onClick={cardClickACB}>
        <div className="t2"><MeetupIconView icon={meetup.icon} /> {meetup.title} @ {meetup.place}</div>
        <div className="sub">
          {formatDayTime(meetup.startTime)} · cancelled by {meetup.host === props.me ? "you" : meetup.names[meetup.host]}
        </div>
        {props.unsentIds.includes(meetup.id) && <div className="sub">Not sent yet, keep the app open</div>}
      </a>
    );
  }

  return (
    <div className="col" role="status">
      <div className="label">Cancelled</div>
      {props.meetups.map(cancelledCardCB)}
    </div>
  );
}
