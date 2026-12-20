import { useEffect } from "react";
import { CalendarDays, Check, Copy, MapPin } from "lucide-react";
import { formatDay, formatTime, toDateInput } from "../utilities";

export function MeetupHeaderView(props) {
  const { meetup } = props;
  const day = toDateInput(meetup.startTime) === toDateInput(props.now) ? "Today" : formatDay(meetup.startTime);
  const over = props.phase === "finished" || props.phase === "cancelled";

  useEffect(function showHeaderACB() {
    window.scrollTo(0, 0);
  }, [over]);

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
            {over ? (
              <span className="pill">{props.phase === "finished" ? "Finished" : "Cancelled"}</span>
            ) : (
              <button className="row joinCode" onClick={props.onCopy} aria-label={"Copy join code " + meetup.id}>
                <span aria-live="polite">{props.copied ? "Copied" : "Join code"}</span>
                <strong>{meetup.id}</strong>
                {props.copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            )}
          </div>
        </header>
        {!over && props.copied === false && <p className="sub error" role="alert">Couldn't copy. Select the code to copy it manually.</p>}
      </div>

      {props.children}
    </div>
  );
}
