import { formatDayTime } from "../utilities";
import { MeetupIconView } from "./MeetupIconView";

export function PastMeetupsView(props) {
  function meetupCardCB(meetup) {
    const sign = meetup.reputation > 0 ? "+" : "";

    function cardClickACB() {
      props.onMeetupSelect(meetup.id);
      window.location.hash = "#/meetup";
    }

    return (
      <div key={meetup.id} className="card between" onClick={cardClickACB}>
        <div>
          <div className="t2"><MeetupIconView icon={meetup.icon} /> {meetup.title} @ {meetup.place}</div>
          <div className="sub">{formatDayTime(meetup.startTime)}</div>
        </div>
        <span className="pill sm">{sign}{meetup.reputation} rep</span>
      </div>
    );
  }

  return (
    <div className="col">
      <div className="label">Past</div>
      {props.meetups.map(meetupCardCB)}
    </div>
  );
}
