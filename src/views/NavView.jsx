import { House, UserRound, Star, Flame } from "lucide-react";
import { formatDayTime } from "../utilities";

// Tabs at the bottom on mobile. On desktop it is a sidebar that also shows who you are and your meetups
export function NavView(props) {

  function tabClass(path) {
    return props.currentPath === path ? "tab active" : "tab"
  }

  function meetupLinkCB(meetup) {
    function meetupClickACB() {
      props.onMeetupSelect(meetup.id);
    }
    const open = props.currentPath === "/meetup" && props.currentMeetupId === meetup.id;

    return (
      <a key={meetup.id} href="#/meetup" className={open ? "card navMeetup open" : "card navMeetup"} onClick={meetupClickACB}>
        <div className="t2">{meetup.title} @ {meetup.place}</div>
        <div className="sub">{formatDayTime(meetup.startTime)}</div>
      </a>
    );
  }

  return (
    <nav className="tabbar">
      <div className="brand navBrand"><span className="brandMark"></span>BEAT THE BOARD</div>
      <div className="row navProfile">
        <div className="avatar me">{props.username.slice(0, 2).toUpperCase()}</div>
        <div>
          <div className="t2">{props.username}</div>
          <div className="sub"><Star size={14} className="star" /> {props.rep} rep · <Flame size={14} className="flame" /> {props.streak}</div>
        </div>
      </div>
      <a className={tabClass("/")} href="#/"><span className="tabIcon"><House size={18} /></span>Home</a>
      <a className={tabClass("/new") + " newTab"} href="#/new">
        <div className="plus">+</div>
        <span className="newLabel">New meetup</span> {/* The new meetup text is hidden on mobile */}
      </a>
      <a className={tabClass("/you")} href="#/you"><span className="tabIcon"><UserRound size={18} /></span>You</a>
      {props.meetups.length > 0 && (
        <div className="col navMeetups">
          <div className="label">Your meetups</div>
          {props.meetups.map(meetupLinkCB)}
        </div>
      )}
    </nav>
  );
}
