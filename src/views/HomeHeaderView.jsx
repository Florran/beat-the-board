export function HomeHeaderView(props) {
  return (
    <div className="between">
      <div className="brand"><span className="brandMark"></span>BEAT THE BOARD</div>
      <a href="#/you" className="avatar me" aria-label="You">{props.username.slice(0, 2).toUpperCase()}</a>
    </div>
  );
}
