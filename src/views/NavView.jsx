import { House, UserRound } from "lucide-react";

export function NavView(props) {

  function tabClass(path) {
    return props.currentPath === path ? "tab active" : "tab"
  }

  return (
    <nav className="tabbar">
      <a className={tabClass("/")} href="#/"><span className="tabIcon"><House size={18} /></span>Home</a>
      <a className={tabClass("/new") + " newTab"} href="#/new">
        <div className="plus">+</div>
        <span className="newLabel">New meetup</span> {/* The new meetup text is hidden on mobile */}
      </a>
      <a className={tabClass("/you")} href="#/you"><span className="tabIcon"><UserRound size={18} /></span>You</a>
    </nav>
  );
}
