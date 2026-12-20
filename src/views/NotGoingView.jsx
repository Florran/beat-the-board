export function NotGoingView(props) {
  function joinClickACB() {
    props.onJoin();
  }

  return (
    <div className="card between">
      <div className="t2">You're not going to this meetup</div>
      <button className="pill sm on" onClick={joinClickACB}>Join</button>
    </div>
  );
}
