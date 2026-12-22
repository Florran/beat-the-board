import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, Clock } from "lucide-react";

export function TimePickerView(props) {
  const dialog = useRef(null);
  const [announcement, setAnnouncement] = useState("");
  const [hour, minute] = props.time.split(":");

  function openACB() {
    setAnnouncement("");
    dialog.current.querySelector("form").reset();
    dialog.current.showModal();
  }

  function cancelACB() {
    dialog.current.close();
  }

  function saveACB(event) {
    event.preventDefault();
    const { hours, minutes } = event.currentTarget.elements;
    props.onTimeChange(hours.value.padStart(2, "0") + ":" + minutes.value.padStart(2, "0"));
    dialog.current.close();
  }

  function typingACB() {
    setAnnouncement("");
  }

  function selectACB(event) {
    event.currentTarget.select();
  }

  function timePart(name, value, limit, pattern) {
    function stepACB(event) {
      const button = event.currentTarget;
      const input = button.form.elements[name];
      const next = ((Number(input.value) || 0) + Number(button.value) + limit) % limit;
      input.value = String(next).padStart(2, "0");
      const { hours, minutes } = button.form.elements;
      setAnnouncement(hours.value.padStart(2, "0") + ":" + minutes.value.padStart(2, "0"));
    }

    return (
      <div className="timePart">
        <button type="button" aria-label={"Increase " + name} value="1" onClick={stepACB}><ChevronUp /></button>
        <input name={name} defaultValue={value} inputMode="numeric" pattern={pattern} required
          maxLength={2} aria-label={name} onChange={typingACB} onFocus={selectACB} onClick={selectACB} />
        <button type="button" aria-label={"Decrease " + name} value="-1" onClick={stepACB}><ChevronDown /></button>
      </div>
    );
  }

  return (
    <>
      <button type="button" className="input between meetupTime" aria-haspopup="dialog"
        aria-label={"Meetup time " + props.time} onClick={openACB}>
        {props.time}<Clock size={18} />
      </button>
      <dialog className="timePicker" ref={dialog} aria-label="Meetup time">
        <form onSubmit={saveACB}>
          <div className="between">
            <span className="t2">Meetup time</span>
            <span className="sub" role="status" aria-atomic="true">{announcement || "24-hour"}</span>
          </div>
          <div className="row">
            {timePart("hours", hour, 24, "[01]?[0-9]|2[0-3]")}
            <span className="separator" aria-hidden="true">:</span>
            {timePart("minutes", minute, 60, "[0-5]?[0-9]")}
          </div>
          <div className="row">
            <button type="button" className="btn cancelButton" onClick={cancelACB}>Cancel</button>
            <button type="submit" className="btn">Done</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
