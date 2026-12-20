import { observer } from "mobx-react-lite";
import { Reputation } from "./ReputationPresenter";
import { FriendCodeView } from "../views/FriendCodeView";
import { DarkModeView } from "../views/DarkModeView";
import { PageLayoutView } from "../views/PageLayoutView";
import { TripStart } from "./TripStartPresenter";
import { Friends } from "./FriendsPresenter";
import { GoogleAuth } from "./GoogleAuthPresenter";

const You = observer(
    function YouRenderer(props) {
        if (!props.model.profile) return null;

        function copyFriendCodeACB() {
            props.model.copyCode(props.model.profile.friendCode);
        }

        function toggleDarkModeACB() {
            props.model.toggleDarkMode();
        }

        const settings = (
            <>
                <TripStart model={props.model} />
                <DarkModeView
                    darkMode={props.model.darkMode}
                    onToggle={toggleDarkModeACB}
                />
                <GoogleAuth model={props.model} />
            </>
        );

        return (
            <PageLayoutView title="You" asideTitle="Settings" aside={settings} stackOnMobile>
                <Reputation model={props.model} />
                <FriendCodeView
                    code={props.model.profile.friendCode}
                    copied={props.model.copyAttempt?.copied}
                    onCopy={copyFriendCodeACB}
                />
                <Friends model={props.model} />
            </PageLayoutView>
        );
    }
);

export { You };
