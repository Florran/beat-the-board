import { CalendarDays, Check, Copy, MapPin } from "lucide-react";
import { MeetupRulesView } from "./MeetupRulesView";
import { formatDay, formatTime, leaveText, toDateInput } from "../utilities";

export function MeetupPlannedView(props) {
  const { meetup } = props;
  const day = toDateInput(meetup.startTime) === toDateInput(props.now) ? "Today" : formatDay(meetup.startTime);

  return (
    <div className="col meetupHeader">
      <a href="#/" className="sub backLink">← Home</a>
      <div className="col meetupInfo">
        <header className="meetupDetails">
          <div>
            <div className="between meetupTitle">
              <h1 className="pageTitle">{meetup.title}</h1>
              <span className="row"><CalendarDays size={16} /> {day} · {formatTime(meetup.startTime)}</span>
            </div>
            <div className="row meetupPlace"><MapPin size={16} /> {meetup.place}</div>
          </div>
          <div className="between meetupHost">
            <span className="sub">Hosted by {meetup.names[meetup.host]}</span>
            <button className="row joinCode" onClick={props.onCopy} aria-label={"Copy join code " + meetup.id}>
              <span aria-live="polite">{props.copied ? "Copied" : "Join code"}</span>
              <strong>{meetup.id}</strong>
              {props.copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </header>
        {props.copied === false && <p className="sub error" role="alert">Couldn't copy. Select the code to copy it manually.</p>}
      </div>

      {props.trip && (
        <section className="hero" aria-label="Your trip">
          <div className="t1">Your trip</div>
          <div className="panel">
            <div className="between cap">
              <span>{leaveText(props.trip.departure, props.now).label}</span>
              <span>Arrive</span>
            </div>
            <div className="between">
              <span className="num">{leaveText(props.trip.departure, props.now).value}</span>
              <span className="num2">{formatTime(props.trip.arrival)}</span>
            </div>
          </div>
          <a className="btn light routeLink" href="#/route">See route →</a>
        </section>
      )}
      <MeetupRulesView meetup={meetup} />
    </div>
  );
}
