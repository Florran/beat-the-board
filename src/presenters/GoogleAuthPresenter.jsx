import { observer } from "mobx-react-lite";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { auth, logout } from "../firestoreModel";
import { SuspenseView } from "../views/SuspenseView";
import { LoginWithView } from "../views/LoginWithView";
import { LoggedInUserView } from "../views/LoggedInUserView";

const GoogleAuth = observer(
  function GoogleAuthRenderer(props) {
    function loginACB() {
      props.model.setAuthError(null);
      signInWithPopup(auth, new GoogleAuthProvider()).catch(loginErrorACB);
    }

    function loginErrorACB(error) {
      props.model.setAuthError(error);
    }

    function logoutACB() {
      logout().catch(loginErrorACB);
    }

    // undefined = Firebase doesn't know yet if someone is logged in
    if (props.model.user === undefined) return <SuspenseView promise="loading" />;

    if (!props.model.user) {
      return <LoginWithView provider="Google" error={props.model.authError} onLogin={loginACB} />;
    }

    return <LoggedInUserView email={props.model.user.email} onLogout={logoutACB} error={props.model.authError} />;
  }
);

export { GoogleAuth };
