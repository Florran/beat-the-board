import { observer } from "mobx-react-lite";
import { MeetupResultsView } from "../views/MeetupResultsView";
import { MeetupPlannedView } from "../views/MeetupPlannedView";
import { nextMeetup } from "../utilities";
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

    // a meetup that hasn't started yet shows the plan, not the results
    if (meetup.startTime > props.model.now) {
      // only the next meetup has a trip from SL
      const next = nextMeetup(props.model.meetups, props.model.now);
      const tripData = props.model.nextTripPromiseState.data;
      const trip = next && next.id === meetup.id && tripData ? tripData[0] : null;

      return <MeetupPlannedView meetup={meetup} me={me} trip={trip} now={props.model.now} />;
    }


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
