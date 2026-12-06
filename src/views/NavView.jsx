export function NavView() {
  return (
    <nav className="tabbar">
      <a className="tab" href="#/home"><span className="tabIcon">🏠</span>Home</a>
      <a className="tab" href="#/new"><div className="plus">+</div></a>
      <a className="tab" href="#/you"><span className="tabIcon">👤</span>You</a>
    </nav>
  )
}
