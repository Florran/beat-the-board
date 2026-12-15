import { formatTime } from "../utilities";

export function RouteOptionsView(props) {
  return <div className="routeOptions">{props.options.map(optionCB)}</div>;

  function optionCB(option) {
    function chooseClickACB() {
      props.onChoose(option.index);
    }

    const chosen = option.index === props.chosenIndex ? " chosen" : "";

    return (
      <button key={option.index} className={"card routeOption" + chosen} onClick={chooseClickACB}>
        <div className="t1">{formatTime(option.arrival)}</div>
        <div className="t2">{option.label}</div>
        <div className="sub">{option.detail}</div>
      </button>
    );
  }
}
