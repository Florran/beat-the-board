// On mobile, only stack the aside if its controls aren't available on another page.
export function PageLayoutView(props) {
  if (!props.aside) return <div className="col">{props.children}</div>;

  return (
    <div className="page col">
      <div className="col">
        {props.title && <h1 className="pageTitle">{props.title}</h1>}
        {props.children}
      </div>
      <aside className={props.stackOnMobile ? "pageAside col" : "pageAside col desktopOnly"}>
        {props.asideTitle && <h2 className="pageTitle">{props.asideTitle}</h2>}
        {props.aside}
      </aside>
    </div>
  );
}
