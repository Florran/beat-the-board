import { observer } from "mobx-react-lite";
import { NewMeetupView } from "../views/NewMeetupView";
import { isValidMeetupDraft, toDateInput } from "../utilities";

const NewMeetup = observer(
  function NewMeetupRender(props) {
    if (!props.model.profile) return null;

    function titleChangeACB(title) {
      props.model.setNewMeetupTitle(title);
    }
    function placeChangeACB(place) {
      props.model.setNewMeetupPlace(place);
    }
    function dateChangeACB(date) {
      props.model.setNewMeetupDate(date);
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
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    return (
      <NewMeetupView
        title={draft.title}
        place={draft.place}
        date={draft.date}
        today={toDateInput(Date.now())}
        tomorrow={toDateInput(tomorrow.getTime())}
        time={draft.time}
        invited={draft.invited}
        friends={props.model.friends}
        canCreate={isValidMeetupDraft(draft, Date.now())}
        onTitleChange={titleChangeACB}
        onPlaceChange={placeChangeACB}
        onDateChange={dateChangeACB}
        onTimeChange={timeChangeACB}
        onInviteToggle={inviteToggleACB}
        onCreate={createACB}
        onCancel={cancelACB}
      />
    );
  }
);

export { NewMeetup };
