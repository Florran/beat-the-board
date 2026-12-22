import { AttendeeView } from "./AttendeeView";
import { ErrorsView } from "./ErrorsView";
import { LateVoteView } from "./LateVoteView";
import { LateVoteHintView } from "./LateVoteHintView";
import { FinishMeetupView } from "./FinishMeetupView";

export function MeetupLiveView(props) {
  function checkInClickACB() {
    props.onCheckIn();
  }
  function undoClickACB() {
    props.onUndoCheckIn();
  }
  function finishClickACB() {
    props.onAskFinish();
  }
  function canVoteLateCB(person) {
    return person.lateVotes.canVote;
  }
  function isMissingCB(person) {
    return !person.key.startsWith("arrived");
  }

  function personRowCB(person) {
    return (
      <div className="between arrivalRow" key={person.uid}>
        <AttendeeView name={person.name} isMe={person.isMe} isHost={person.isHost}>
          {person.time && <div className="sub">{person.time}</div>}
          {person.gps && <div className="sub">{person.gps}</div>}
          {person.detail && <div className="sub">{person.detail}</div>}
          <LateVoteView person={person} onVote={props.onLateVote} />
        </AttendeeView>
        <span className={"pill sm statusPill " + person.tone}>
          <span className="dot" aria-hidden="true" />
          {person.label}
        </span>
      </div>
    );
  }

  return (
    <section className="col" aria-labelledby="whosComingTitle">
      <h2 className="label" id="whosComingTitle">Who's coming · {props.summary.text}</h2>
      <div className="card col">
        <p className="sub">{props.summary.caption} · Keep the app open to update your SL arrival time. Your arrival time is shared with the others. Your position is only shared if you turn it on.</p>
        {props.people.map(personRowCB)}
        {props.people.some(canVoteLateCB) && <LateVoteHintView />}
        {props.canCheckIn && <button className="btn" onClick={checkInClickACB}>I'm here</button>}
        {!props.canCheckIn && props.waitingToCheckIn && <p className="sub">Check-in opens 30 minutes before the meetup time.</p>}
        {props.canUndoCheckIn && (
          <div className="between">
            <span className="sub">Checked in by mistake?</span>
            <button className="pill sm cancelButton" onClick={undoClickACB}>I'm not here yet</button>
          </div>
        )}
        {props.canFinish && <button className="btn" onClick={finishClickACB}>Finish meetup · show results</button>}
        {props.askingToFinish && (
          <FinishMeetupView canFinish={props.canFinish} missing={props.people.filter(isMissingCB)} repOn={props.repOn} onFinish={props.onFinish} onClose={props.onStay} />
        )}
        {!props.canFinish && props.waitingToFinish && <p className="sub">You can finish when everyone is here or the grace period is over.</p>}
        <ErrorsView errors={props.errors} />
      </div>
    </section>
  );
}
