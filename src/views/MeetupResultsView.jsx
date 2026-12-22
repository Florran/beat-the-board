import { AttendeeView } from "./AttendeeView";
import { ErrorsView } from "./ErrorsView";
import { formatRepChange, formatTime } from "../utilities";

export function MeetupResultsView(props) {
  function submitACB(evt) {
    evt.preventDefault();
    props.onRequestExcuse(evt.currentTarget.elements.reason.value);
  }

  function excuseCB(person) {
    function approveACB() {
      props.onVote(person.uid, true);
    }
    function rejectACB() {
      props.onVote(person.uid, false);
    }

    const mine = person.uid === props.me;
    if (person.canRequest) {
      return (
        <details key={person.uid} className="meetupRules">
          <summary>Request an excuse</summary>
          <form className="col" onSubmit={submitACB}>
            <p className="sub">If more than half of the others who joined approve within 24 hours of the meetup ending, you get 0 rep.</p>
            <input className="input" name="reason" aria-label="Reason for being late" placeholder="Why were you late?" required maxLength={300} pattern=".*\S.*" />
            <button className="btn" type="submit">Send request</button>
          </form>
        </details>
      );
    }
    if (!person.request) return null;
    const vote = person.request.votes[props.me];
    return (
      <div key={person.uid} className="col feedItem">
        <strong className="t2">{mine ? "Your request" : person.username + " requested an excuse"}</strong>
        <p>{person.request.reason}</p>
        <span className="sub">{person.approved ? "Excused by the group" : person.voting ? "Voting open" : "Voting closed"} · {person.approvals} approved, {person.needed} required</span>
        {person.canVote && (
          <div className="row">
            <button className="pill sm" onClick={approveACB}>Approve</button>
            <button className="pill sm" onClick={rejectACB}>Reject</button>
          </div>
        )}
        {vote !== undefined && <span className="sub">{vote ? "You approved" : "You rejected"}</span>}
      </div>
    );
  }

  function attendeeRowCB(person) {
    function lateClickACB() {
      props.onReportLate(person.uid);
    }

    function lateVoteClickACB() {
      props.onLateVote(person.uid);
    }

    const showReport = !props.meetup.liveEnabled && person.uid !== props.me;
    return (
      <li key={person.uid} className="resultRow">
        {props.meetup.liveEnabled && <span className="rank t2">{person.place ?? "–"}</span>}
        <AttendeeView name={person.username} isMe={person.uid === props.me} isHost={person.uid === props.meetup.host}>
          {props.meetup.liveEnabled && (
            <div className="sub">
              {person.arrivedAt
                ? formatTime(person.arrivedAt) + " · " + timingText(person.arrivedAt - props.meetup.startTime)
                : "Didn't check in"}
              {person.withinGrace && " · Within grace period"}
              {person.endedEarly && " · Meetup ended before deadline"}
            </div>
          )}
          {person.votedLate
            ? <div className="sub">The group voted not in time</div>
            : person.lateVotes.count > 0 && (
              <div className="sub">{person.lateVotes.count} voted not in time, {person.lateVotes.needed} required</div>
            )}
          {person.approved && <div className="sub">Excused by the group</div>}
          {person.slExcused && <div className="sub">Excused by SL delay</div>}
          {person.canVoteLate && (
            <button className="pill sm voteButton" aria-label={(person.iVotedLate ? "Undo vote about " : "Not in time: ") + person.username} onClick={lateVoteClickACB}>
              {person.iVotedLate ? "Undo vote" : "Not in time"}
            </button>
          )}
        </AttendeeView>
        {showReport && (props.reported.includes(person.uid)
          ? <span className="sub">Reported</span>
          : <button className="pill sm" onClick={lateClickACB}>Late</button>)}
        {props.meetup.repOn !== false && <span className="pill sm repPill">{formatRepChange(person.rep)}</span>}
      </li>
    );
  }

  function canVoteLateCB(person) {
    return person.canVoteLate;
  }

  return (
    <section className="card col" aria-label="Results">
      <div className="t1">Results</div>
      <ErrorsView errors={props.errors} />
      <ol className="col resultList" aria-label={props.meetup.liveEnabled ? "Arrival order" : "Participants"}>
        {props.results.map(attendeeRowCB)}
      </ol>
      {props.results.some(canVoteLateCB) && (
        <p className="sub">Did someone check in without being there? Vote "Not in time" within 12 hours of the meetup ending. If more than half of the others who joined agree, they get −1 rep.</p>
      )}
      {props.results.map(excuseCB)}
    </section>
  );
}

function timingText(difference) {
  if (difference === 0) return "Right on time";
  const minutes = Math.floor(Math.abs(difference) / 60000);
  const duration = minutes === 0 ? "<1 min" : minutes + " min";
  return duration + (difference < 0 ? " early" : " after meetup time");
}
