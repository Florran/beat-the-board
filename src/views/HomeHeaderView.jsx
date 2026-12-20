export function HomeHeaderView(props) {
  return (
    <div className="homeHeader">
      <div className="between homeBrand">
        <div className="brand"><span className="brandMark"></span>BEAT THE BOARD</div>
        <a href="#/you" className="avatar me" aria-label="You">{props.username.slice(0, 2).toUpperCase()}</a>
      </div>
      <h1>Hi, {props.username}</h1>
    </div>
  );
}
