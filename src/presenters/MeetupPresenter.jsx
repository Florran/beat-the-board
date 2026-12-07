import { observer } from "mobx-react-lite";
import { MeetupResultsView } from "../views/MeetupResultsView";

const Meetup = observer(
  function MeetupRenderer(props) {
    function isCurrentMeetupCB(meetup) {
      return meetup.id === props.model.currentMeetupId;
    }

    function reportLateACB(username) {
      props.model.reportLate(props.model.currentMeetupId, username);
    }

    const meetup = props.model.meetups.find(isCurrentMeetupCB);

    if (!meetup) return <a href="#/">No meetup chosen. Back to Home</a>;

    const me = props.model.profile.username;

    function isMyReportCB(report) {
      return report.from === me;
    }
    function reportedNameCB(report) {
      return report.about;
    }

    const reported = meetup.reports.filter(isMyReportCB).map(reportedNameCB);

    return <MeetupResultsView meetup={meetup} me={me} reported={reported} onReportLate={reportLateACB} />;
  }
);

export { Meetup };
