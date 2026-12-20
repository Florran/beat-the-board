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
    }

    return (
      <a key={meetup.id} href="#/meetup" className="card" onClick={cardClickACB}>
        <div className="t2"><MeetupIconView icon={meetup.icon} /> {meetup.title} @ {meetup.place}</div>
        <div className="sub">{formatDayTime(meetup.startTime)}</div>
      </a>
    );
  }

  const shown = props.expanded ? props.meetups : props.meetups.slice(0, VISIBLE_COUNT);

  return (
    <div className="col">
      <div className="label">Upcoming</div>
      <div className="col meetupGrid">{shown.map(meetupCardCB)}</div>
      {props.meetups.length > VISIBLE_COUNT && (
        <button className="pill showMore" onClick={toggleClickACB}>
          {props.expanded ? "Show less" : "Show all (" + props.meetups.length + ")"}
        </button>
      )}
    </div>
  );
}
