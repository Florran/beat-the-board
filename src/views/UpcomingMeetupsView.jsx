import { formatDayTime } from "../utilities";
import { MeetupIconView } from "./MeetupIconView";

// How many upcoming meetups are shown before the list is expanded
const VISIBLE_COUNT = 3;

export function UpcomingMeetupsView(props) {
  function toggleClickACB() {
    props.onToggleExpanded();
  }

  function meetupCardCB(meetup) {
    function cardClickACB() {
      props.onMeetupSelect(meetup.id);
      window.location.hash = "#/meetup";
    }

    return (
      <div key={meetup.id} className="card" onClick={cardClickACB}>
        <div className="t2"><MeetupIconView icon={meetup.icon} /> {meetup.title} @ {meetup.place}</div>
        <div className="sub">{formatDayTime(meetup.startTime)}</div>
      </div>
    );
  }

  const shown = props.expanded ? props.meetups : props.meetups.slice(0, VISIBLE_COUNT);

  return (
    <div className="col">
      <div className="label">Upcoming</div>
      {shown.map(meetupCardCB)}
      {props.meetups.length > VISIBLE_COUNT && (
        <button className="pill showMore" onClick={toggleClickACB}>
          {props.expanded ? "Show less" : "Show all (" + props.meetups.length + ")"}
        </button>
      )}
    </div>
  );
}
