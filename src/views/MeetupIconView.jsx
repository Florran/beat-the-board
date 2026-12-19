import { BookOpen, Bowling, CalendarDays, Clapperboard, Coffee, Pizza } from "lucide-react";

// Meetups store a Lucide icon name, unknown names fall back to the calendar
const icons = {
    "book-open": BookOpen,
    "bowling": Bowling,
    "calendar-days": CalendarDays,
    "clapperboard": Clapperboard,
    "coffee": Coffee,
    "pizza": Pizza,
};

export function MeetupIconView(props) {
    const Icon = Object.hasOwn(icons, props.icon) ? icons[props.icon] : CalendarDays;
    return <Icon size={props.size || 16} />;
}
