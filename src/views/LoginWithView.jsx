export function LoginWithView(props) {
  function loginACB() {
    props.onLogin();
  }

  return (
    <div className="login">
      <div className="brand"><span className="brandMark"></span>BEAT THE BOARD</div>
      <div className="col">
        <div className="hero">
          <div className="loginTitle">Be on time.<br />Beat the board.</div>
          <div className="sub">Meet friends, see everyone's live ETA, and earn rep for showing up when you said you would.</div>
          <button className="btn light" onClick={loginACB}>Continue with {props.provider}</button>
        </div>
        {props.error && <div className="error">{props.error.message}</div>}
      </div>
    </div>
  );
}
