export function DarkModeView(props) {
    function toggleACB() {
        props.onToggle();
    }

    return (
        <div className="col">
            <div className="label">Appearance</div>
            <div className="card between">
                <div>
                    <div className="t2">Dark mode</div>
                    <div className="sub">Easier on the eyes at night</div>
                </div>
                <button className={props.darkMode ? "pill sm on" : "pill sm"} onClick={toggleACB}>
                    {props.darkMode ? "On" : "Off"}
                </button>
            </div>
        </div>
    );
}
