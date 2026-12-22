// The votes that someone who checked in was not there in time, and the button to vote
export function LateVoteView(props) {
  const { lateVotes, name } = props.person;
  function voteClickACB() {
    props.onVote(props.person.uid);
  }

  return (
    <>
      {lateVotes.count > 0 && (
        <div className="sub">
          {lateVotes.decided ? "The group voted not in time" : lateVotes.count + " voted not in time, " + lateVotes.needed + " required"}
        </div>
      )}
      {lateVotes.canVote && (
        <button className="pill sm voteButton" aria-label={(lateVotes.mine ? "Undo vote about " : "Not in time: ") + name} onClick={voteClickACB}>
          {lateVotes.mine ? "Undo vote" : "Not in time"}
        </button>
      )}
    </>
  );
}
