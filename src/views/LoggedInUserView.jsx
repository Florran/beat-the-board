export function LoggedInUserView(props) {
  function logoutACB() {
    props.onLogout();
  }

  return (
    <div className="col">
      <button className="btn light" onClick={logoutACB}>Sign out</button>
      <div className="sub">Signed in as {props.email}</div>
    </div>
  );
}
