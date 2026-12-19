import { observer } from "mobx-react-lite";
import { SuspenseView } from "../views/SuspenseView";
import { LoginWithView } from "../views/LoginWithView";
import { LoggedInUserView } from "../views/LoggedInUserView";

const GoogleAuth = observer(
  function GoogleAuthRenderer(props) {
    function loginACB() {
      props.model.signIn();
    }

    function logoutACB() {
      props.model.signOut();
    }

    // undefined = Firebase doesn't know yet if someone is logged in
    if (props.model.user === undefined) return <SuspenseView promise="loading" />;

    if (!props.model.user) {
      return <LoginWithView provider="Google" error={props.model.authError} onLogin={loginACB} />;
    }

    return (
      <LoggedInUserView
        email={props.model.user.email}
        signingOut={props.model.signingOut}
        failed={!!props.model.signOutError}
        onLogout={logoutACB}
      />
    );
  }
);

export { GoogleAuth };
