import { observer } from "mobx-react-lite";
import { NewMeetupView } from "../views/NewMeetupView";
import { isValidMeetupDraft } from "../utilities";

const NewMeetup = observer(
  function NewMeetupRender(props) {
    if (!props.model.profile) return null;

    function titleChangeACB(title) {
      props.model.setNewMeetupTitle(title);
    }
    function placeChangeACB(place) {
      props.model.setNewMeetupPlace(place);
    }
    function dayChangeACB(day) {
      props.model.setNewMeetupDay(day);
    }
    function timeChangeACB(time) {
      props.model.setNewMeetupTime(time);
    }
    function inviteToggleACB(username) {
      props.model.toggleNewMeetupInvite(username);
    }
    function createACB() {
      props.model.createMeetup();
    }
    function cancelACB() {
      props.model.resetNewMeetup();
    }

    const draft = props.model.newMeetup;

    return (
      <NewMeetupView
        title={draft.title}
        place={draft.place}
        day={draft.day}
        time={draft.time}
        invited={draft.invited}
        friends={props.model.friends}
        canCreate={isValidMeetupDraft(draft, Date.now())}
        onTitleChange={titleChangeACB}
        onPlaceChange={placeChangeACB}
        onDayChange={dayChangeACB}
        onTimeChange={timeChangeACB}
        onInviteToggle={inviteToggleACB}
        onCreate={createACB}
        onCancel={cancelACB}
      />
    );
  }
);

export { NewMeetup };
