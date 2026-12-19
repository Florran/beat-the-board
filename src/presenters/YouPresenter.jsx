import { observer } from "mobx-react-lite";
import { FriendCodeView } from "../views/FriendCodeView";
import { DarkModeView } from "../views/DarkModeView";
import { TripStart } from "./TripStartPresenter";
import { Friends } from "./FriendsPresenter";
import { GoogleAuth } from "./GoogleAuthPresenter";

const You = observer(
    function YouRenderer(props) {
        if (!props.model.profile) return null;

        function copyFriendCodeACB() {
            if (!navigator.clipboard) return;
            navigator.clipboard.writeText(props.model.profile.friendCode).then(copiedACB);
        }

        function copiedACB() {
            props.model.setFriendCodeCopied(true);
        }

        function toggleDarkModeACB() {
            props.model.toggleDarkMode();
        }

        return (
            <>
                <FriendCodeView
                    code={props.model.profile.friendCode}
                    copied={props.model.friendCodeCopied}
                    onCopy={copyFriendCodeACB}
                />
                <TripStart model={props.model} />
                <Friends model={props.model} />
                <DarkModeView
                    darkMode={props.model.darkMode}
                    onToggle={toggleDarkModeACB}
                />
                <GoogleAuth model={props.model} />
            </>
        );
    }
);

export { You };
