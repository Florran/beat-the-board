export function HomeHeaderView(props) {
  return (
    <div className="homeHeader">
      <div className="between">
        <div className="brand"><span className="brandMark"></span>BEAT THE BOARD</div>
        <a href="#/you" className="avatar me">{props.username.slice(0, 2).toUpperCase()}</a>
      </div>
      <div className="row">
        <span className="pill">🔥 <b>{props.streak}</b></span>
        <span className="pill">⭐ {props.rep} rep</span>
      </div>
    </div>
  );
}
