import { useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { toDateInput } from "../utilities";

const weekdays = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function monthStart(date) {
  return new Date(date.slice(0, 7) + "-01T00:00:00");
}

export function DatePickerView(props) {
  const dialog = useRef(null);
  // Only Done applies the calendar's temporary selection to the meetup.
  const [selected, setSelected] = useState(props.date);
  const [month, setMonth] = useState(monthStart(props.date));
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (month.getDay() + 6) % 7;
  const count = new Date(year, index + 1, 0).getDate();

  function openACB() {
    const date = props.date < props.today ? props.today : props.date;
    setSelected(date);
    setMonth(monthStart(date));
    dialog.current.showModal();
  }
  function cancelACB() {
    dialog.current.close();
  }
  function saveACB(event) {
    event.preventDefault();
    props.onDateChange(selected);
    dialog.current.close();
  }
  function previousACB() {
    setMonth(new Date(year, index - 1, 1));
  }
  function nextACB() {
    setMonth(new Date(year, index + 1, 1));
  }
  function selectACB(event) {
    setSelected(event.target.value);
  }
  function weekdayCB(day) {
    return <span key={day} className="sub">{day}</span>;
  }
  function dayCB(_, i) {
    const date = toDateInput(new Date(year, index, i + 1));
    return (
      <label key={date} style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}>
        <input type="radio" name="date" value={date} aria-label={date}
          aria-current={date === props.today ? "date" : undefined}
          checked={selected === date} disabled={date < props.today} onChange={selectACB} />
        {i + 1}
      </label>
    );
  }

  return (
    <>
      <button type="button" className="input between meetupDate" aria-haspopup="dialog"
        aria-label={"Meetup date " + props.date} onClick={openACB}>
        {props.date}<CalendarDays size={18} />
      </button>
      <dialog className="datePicker" ref={dialog} aria-label="Meetup date">
        <form onSubmit={saveACB}>
          <div className="between">
            <span className="t2">Meetup date</span>
            <span className="sub" aria-live="polite">{selected}</span>
          </div>
          <div className="between monthNav">
            <button type="button" aria-label="Previous month" onClick={previousACB}
              disabled={month <= monthStart(props.today)}><ChevronLeft size={20} /></button>
            <span className="t2" aria-live="polite">
              {month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </span>
            <button type="button" aria-label="Next month" onClick={nextACB}><ChevronRight size={20} /></button>
          </div>
          <div className="calendarGrid" role="radiogroup" aria-label="Day">
            {weekdays.map(weekdayCB)}
            {Array.from({ length: count }, dayCB)}
          </div>
          <div className="row">
            <button type="button" className="btn cancelButton" onClick={cancelACB}>Cancel</button>
            <button type="submit" className="btn" disabled={selected < props.today}>Done</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
