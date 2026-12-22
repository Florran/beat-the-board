export function RouteHeaderView(props) {
  function backClickACB() {
    props.onMeetupSelect(props.meetup.id);
  }

  return (
    <div className="between routeHeader">
      <div>
        <a href="#/meetup" className="sub backLink" onClick={backClickACB}>← {props.meetup.title} @ {props.meetup.place}</a>
        <div className="t1">Your route</div>
      </div>
      {props.status && <span className="pill">{props.status.pill}</span>}
    </div>
  );
}
