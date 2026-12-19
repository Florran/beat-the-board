import { Flame, Star } from "lucide-react";

export function HomeHeaderView(props) {
  return (
    <div className="homeHeader">
      <div className="between">
        <div className="brand"><span className="brandMark"></span>BEAT THE BOARD</div>
        <a href="#/you" className="avatar me">{props.username.slice(0, 2).toUpperCase()}</a>
      </div>
      <div className="row">
        <span className="pill" title="Meetups in a row on time"><Flame size={16} className="flame" /><b>{props.streak}</b></span>
        <span className="pill"><Star size={16} className="star" />{props.rep} rep</span>
      </div>
    </div>
  );
}
