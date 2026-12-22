import { observer } from "mobx-react-lite";
import { NewMeetupView } from "../views/NewMeetupView";
import { meetupDraftProblems, isValidMeetupDraft, isValidGrace, meetupStartTime, toDateInput, addDays, placeSearch } from "../utilities";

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
    function startChangeACB(text) {
      props.model.setNewMeetupStart(text);
    }
    function startSelectACB(place) {
      props.model.chooseNewMeetupStart(place);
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

    function graceChangeACB(value) {
      props.model.setNewMeetupGraceMinutes(value);
    }
    function slExcuseToggleACB(enabled) {
      props.model.setNewMeetupSlExcuse(enabled);
    }
    function repToggleACB(repOn) {
      props.model.setNewMeetupRepOn(repOn);
    }

    function inviteToggleACB(uid) {
      props.model.toggleNewMeetupInvite(uid);
    }
    function createACB() {
      if (props.model.createMeetup()) window.location.hash = "#/";
    }
    function problemsCloseACB() {
      props.model.closeMeetupProblems();
    }
    function cancelACB() {
      props.model.resetNewMeetup();
    }

    const draft = props.model.newMeetup;
    const now = props.model.now;
    // the form opens with the current time, so the hint waits until the time is what is missing
    const askForTime = draft.timeChosen || (draft.title.trim() !== "" && draft.place.trim() !== "");

    return (
      <NewMeetupView
        title={draft.title}
        place={draft.place}
        placeSearch={placeSearch(props.model.placeSearchPromiseState)}
        coord={draft.coord}
        start={draft.startText}
        startSearch={placeSearch(props.model.startSearchPromiseState)}
        startChosen={!!draft.start}
        date={draft.date}
        today={toDateInput(now)}
        tomorrow={toDateInput(addDays(now, 1))}
        time={draft.time}
        graceMinutes={draft.graceMinutes}
        graceValid={isValidGrace(draft.graceMinutes)}
        slExcuse={draft.slExcuse}
        repOn={draft.repOn}
        invited={draft.invited}
        friends={props.model.friends}
        needsLaterStart={askForTime && !(meetupStartTime(draft.date, draft.time) > now)}
        canCreate={isValidMeetupDraft(draft, now)}
        problems={draft.showProblems ? meetupDraftProblems(draft, now) : {}}
        problemsOpen={draft.problemsOpen}
        onProblemsClose={problemsCloseACB}
        onTitleChange={titleChangeACB}
        onPlaceChange={placeChangeACB}
        onPlaceSelect={placeSelectACB}
        onStartChange={startChangeACB}
        onStartSelect={startSelectACB}
        onCoordSelect={coordSelectACB}
        onDateChange={dateChangeACB}
        onTimeChange={timeChangeACB}
        onGraceChange={graceChangeACB}
        onSlExcuseToggle={slExcuseToggleACB}
        onRepToggle={repToggleACB}
        onInviteToggle={inviteToggleACB}
        onCreate={createACB}
        onCancel={cancelACB}
      />
    );
  }
);

export { NewMeetup };
