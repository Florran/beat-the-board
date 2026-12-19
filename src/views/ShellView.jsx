export function ShellView(props) {
  return (
    <div className="shell">
      <div className="shellMain">{props.children}</div>
      {props.nav}
    </div>
  );
}
