import { ChevronDown, ChevronRight } from "lucide-react";

export function SectionView(props) {
    function toggleACB() {
        props.onToggle(props.name);
    }

    return (
        <div className="card col">
            <div className="between sectionHeader" onClick={toggleACB}>
                <div className="label">{props.title} ({props.count})</div>
                <span className="sub">{props.open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</span>
            </div>
            {props.controls}
            {props.open ? props.children : props.preview}
        </div>
    );
}
