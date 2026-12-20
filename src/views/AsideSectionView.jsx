// A titled column in the desktop side panel
export function AsideSectionView(props) {
  return (
    <div className="col">
      <div className="label">
        {props.title}{props.count !== undefined && " (" + props.count + ")"}
      </div>
      {props.card ? <div className="card">{props.children}</div> : props.children}
    </div>
  );
}
