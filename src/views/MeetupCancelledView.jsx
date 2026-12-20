import { ErrorsView } from "./ErrorsView";

export function MeetupCancelledView(props) {
  return (
    <div className="col">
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
