export function LoggedInUserView(props) {
  function logoutACB() {
    props.onLogout();
  }

  return (
    <div className="col">
      <button className="btn light" disabled={props.signingOut} onClick={logoutACB}>
        {props.signingOut ? "Signing out…" : "Sign out"}
      </button>
      <div className="sub">Signed in as {props.email}</div>
      {props.failed && <p className="sub error" role="alert">Could not sign out. Please try again.</p>}
    </div>
  );
}
