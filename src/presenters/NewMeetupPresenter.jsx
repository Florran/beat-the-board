import { observer } from "mobx-react-lite";
import { NewMeetupView } from "../views/NewMeetupView";
import { isValidMeetupDraft, toDateInput, addDays } from "../utilities";

const NewMeetup = observer(
  function NewMeetupRender(props) {
    if (!props.model.profile) return null;

    function titleChangeACB(title) {
      props.model.setNewMeetupTitle(title);
    }
    function placeChangeACB(place) {
      props.model.setNewMeetupPlace(place);
    }
    function placeSelectACB(place) {
      props.model.chooseNewMeetupPlace(place);
    }
    function coordSelectACB(coord) {
      props.model.setNewMeetupCoord(coord);
    }
    function dateChangeACB(date) {
      props.model.setNewMeetupDate(date);
    }
    function timeChangeACB(time) {
      props.model.setNewMeetupTime(time);
    }

    function repToggleACB(repOn) {
      props.model.setNewMeetupRepOn(repOn);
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
    const now = Date.now();

    return (
      <NewMeetupView
        title={draft.title}
        place={draft.place}
        places={props.model.placeSearchPromiseState.data}
        coord={draft.coord}
        date={draft.date}
        today={toDateInput(now)}
        tomorrow={toDateInput(addDays(now, 1))}
        time={draft.time}
        repOn={draft.repOn}
        invited={draft.invited}
        friends={props.model.friends}
        canCreate={isValidMeetupDraft(draft, now)}
        onTitleChange={titleChangeACB}
        onPlaceChange={placeChangeACB}
        onPlaceSelect={placeSelectACB}
        onCoordSelect={coordSelectACB}
        onDateChange={dateChangeACB}
        onTimeChange={timeChangeACB}
        onRepToggle={repToggleACB}
        onInviteToggle={inviteToggleACB}
        onCreate={createACB}
        onCancel={cancelACB}
      />
    );
  }
);

export { NewMeetup };
