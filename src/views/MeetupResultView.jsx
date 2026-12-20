import { formatTime, formatRepChange } from "../utilities";

export function MeetupResultView(props) {
  const { meetup, result } = props;

  return (
    <section className="hero meetupResult" aria-label="Your result">
      <div className="between">
        <div>
          <div className="cap">Your result</div>
          <div className="num">{meetup.repOn === false ? "No rep" : formatRepChange(result.rep)}</div>
        </div>
        {meetup.liveEnabled && (
          <div>
            <div className="cap">Check-in</div>
            <div className="num2">{result.arrivedAt ? formatTime(result.arrivedAt) : "None"}</div>
          </div>
        )}
      </div>
    </section>
  );
}
