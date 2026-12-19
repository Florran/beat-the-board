// Shown when a page is opened without anything to show, e.g. after a reload
export function NothingChosenView(props) {
  if (props.page === "friend") return <a href="#/you">No friend chosen. Back to You</a>;
  if (props.page === "route") return <a href="#/">No upcoming meetup. Back to Home</a>;
  return <a href="#/">No meetup chosen. Back to Home</a>;
}
