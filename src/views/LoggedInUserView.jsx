export function LoggedInUserView(props) {
  function logoutACB() {
    props.onLogout();
  }

  return (
    <div className="col">
      <button className="btn light" onClick={logoutACB}>Sign out</button>
      <div className="sub">Signed in as {props.email}</div>
      {props.error && <p role="alert">Could not log out safely. Please try again.</p>}
    </div>
  );
}
