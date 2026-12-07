// This code was written by Anton during one of the lab assignments and copied here
export function SuspenseView(props) {
  return (<>
    {!props.promise && <span>no data</span> ||
      (props.promise && props.error) && <span>{props.error.toString()}</span> ||
      <img src="https://brfenergi.se/iprog/loading.gif"></img>
    }
  </>
  );
}
