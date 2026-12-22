import { observer } from "mobx-react-lite";
import { JoinMeetupView } from "../views/JoinMeetupView";

// On Home on mobile and in the sidebar on desktop, the CSS hides the other one
export const JoinMeetup = observer(
  function JoinMeetupRenderer(props) {
    function textChangeACB(text) {
      props.model.setJoinCodeText(text);
    }
    function joinACB() {
      props.model.joinMeetup();
    }

    return (
      <JoinMeetupView
        inputId={props.inputId}
        text={props.model.joinCodeText}
        joining={!!props.model.joinCode}
        message={props.model.joinMessage || props.model.leaveMessage()}
        onTextChange={textChangeACB}
        onJoin={joinACB}
      />
    );
  }
);
