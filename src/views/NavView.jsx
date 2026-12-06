export function NavView(props) {
  return (
    <nav className="tabbar">
      <a className={props.currentPath === "/" ? "tab active" : "tab"} href="#/"><span className="tabIcon">🏠</span>Home</a>
      <a className={props.currentPath === "/new" ? "tab active" : "tab"} href="#/new"><div className="plus">+</div></a>
      <a className={props.currentPath === "/you" ? "tab active" : "tab"} href="#/you"><span className="tabIcon">👤</span>You</a>
    </nav>
  )
}
