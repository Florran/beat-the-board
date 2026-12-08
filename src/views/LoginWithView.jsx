export function LoginWithView(props) {
  function loginACB() {
    props.onLogin();
  }

  return (
    <div className="login">
      <div className="brand"><span className="brandMark"></span>BEAT THE BOARD</div>
      <div className="sub">Show up on time. Beat your friends.</div>
      <button className="btn" onClick={loginACB}>Sign in with {props.provider}</button>
      {props.error && <span className="sub">{props.error.toString()}</span>}
    </div>
  );
}
