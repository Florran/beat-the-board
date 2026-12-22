import { formatTime } from "../utilities";

export function MeetupTripView(props) {
  const { status } = props;
  if (!props.trip) return <a className="btn routeLink" href="#/meetup/route">See route &rarr;</a>;

  return (
    <section className="hero" aria-label="Your trip">
      <div className="t1">Your trip</div>
      <div className="panel">
        <div className="between cap">
          <span>{status.label}</span>
          <span>{status.arrival}</span>
        </div>
        <div className="between">
          <span className="num">{status.value}</span>
          <span className="num2">{formatTime(props.trip.arrival)}</span>
        </div>
      </div>
      <a className="btn light routeLink" href="#/meetup/route">See route →</a>
    </section>
  );
}
