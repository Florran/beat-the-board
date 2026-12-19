// The frame around every page, with the navigation next to it
export function ShellView(props) {
  return (
    <div className="shell">
      <div className="shellMain">{props.children}</div>
      {props.nav}
    </div>
  );
}
