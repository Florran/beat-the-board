export function LoggedInUserView(props) {
  function logoutACB() {
    window.location.hash = "#/";
    props.onLogout();
  }

  return (
    <div className="card between">
      <div>
        <div className="sub">Signed in as</div>
        <div className="t2">{props.email}</div>
      </div>
      <button className="pill sm" onClick={logoutACB}>Log out</button>
    </div>
  );
}
