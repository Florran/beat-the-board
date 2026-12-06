export function PastMeetupsView(props) {
  function meetupCardCB(meetup) {
    return (
      <div key={meetup.id} className="card col">
        <div className="t2">{meetup.emoji} {meetup.title} @ {meetup.place}</div>
      </div>
    );
  }

  return (
    <div className="col">
      <div className="label">Past</div>
      {props.meetups.map(meetupCardCB)}
    </div>
  );
}
