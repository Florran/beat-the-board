import { MeetupIconView } from "./MeetupIconView";
import { ErrorsView } from "./ErrorsView";
import { formatDayTime } from "../utilities";

export function MeetupCancelledView(props) {
  return (
    <div className="col">
      <a href="#/" className="sub">← Home</a>
      <div className="t2"><MeetupIconView icon={props.meetup.icon} /> {props.meetup.title} @ {props.meetup.place}</div>
      <div className="sub">{formatDayTime(props.meetup.startTime)}</div>
      <ErrorsView errors={props.errors} />
      <div className="card col" role="status">
        <div className="t2">This meetup is cancelled</div>
        <div className="sub">
          {props.isHost ? "You" : props.meetup.names[props.meetup.host]} called it off. Nobody's rep changes.
        </div>
        {props.unsent && <div className="sub">Not sent yet, the others still see the meetup. Keep the app open until you are online again.</div>}
      </div>
    </div>
  );
}
