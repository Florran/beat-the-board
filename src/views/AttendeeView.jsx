// Avatar and name of someone going to a meetup, children are shown below the name
export function AttendeeView(props) {
  return (
    <div className="row">
      <div className={props.isMe ? "avatar me" : "avatar"}>{props.name.slice(0, 2).toUpperCase()}</div>
      <div>
        <div className="t2">
          {props.isMe ? "You" : props.name}
          {props.isHost && <span className="sub"> host</span>}
        </div>
        {props.children}
      </div>
    </div>
  );
}
