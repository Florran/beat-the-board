import { ChevronDown } from "lucide-react";
import { formatTime } from "../utilities";

export function RouteOptionsView(props) {
  const selected = props.options[props.chosenIndex];
  if (props.options.length === 1) {
    return <div className="card routeOption">{tripInfo(selected)}</div>;
  }

  function closePicker(details) {
    details.open = false;
    details.querySelector("summary").focus();
  }

  function keyDownACB(event) {
    if (event.key === "Escape") closePicker(event.currentTarget);
  }

  return (
    <details className="card routeOptions" onKeyDown={keyDownACB}>
      <summary className="routeOption">
        {tripInfo(selected)}
        <ChevronDown size={18} />
      </summary>
      <div className="between sub routeColumns">
        <span>Other routes</span>
        <span>Meetup {formatTime(props.startTime)}</span>
      </div>
      {props.options.map(optionCB)}
    </details>
  );

  function optionCB(option) {
    if (option === selected) return null;

    function chooseACB(event) {
      closePicker(event.currentTarget.closest("details"));
      props.onChoose(option.index);
    }

    return (
      <button key={option.index} className="routeOption" onClick={chooseACB}>
        {tripInfo(option)}
      </button>
    );
  }
}

function tripInfo(option) {
  const offset = option.minutesFromStart;
  const margin = offset === 0 ? "At meetup time" : Math.abs(offset) + (offset < 0 ? " min before meetup time" : " min after meetup time");

  return (
    <>
      <span>
        <strong>{formatTime(option.departure)} → {formatTime(option.arrival)}</strong>
        <span className="sub">{option.detail}</span>
      </span>
      <span className="routeArrival">
        <span className={offset > 0 ? "error" : ""}>{margin}</span>
        {option.label && <span className="sub">{option.label}</span>}
      </span>
    </>
  );
}
