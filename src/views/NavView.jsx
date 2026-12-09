export function NavView(props) {

  function tabClass(path) {
    return props.currentPath === path ? "tab active" : "tab"
  }

  return (
    <nav className="tabbar">
      <a className={ tabClass("/")} href="#/"><span className="tabIcon">🏠</span>Home</a>
      <a className={tabClass("/new") + " newTab"} href="#/new">
        <div className="plus">+</div>
        <span className="newLabel">New meetup</span> {/* The new meetup text is hidden on mobile */}
      </a>
      <a className={ tabClass("/you") } href="#/you"><span className="tabIcon">👤</span>You</a>
    </nav>
  )
}
