import { Meetup } from "./MeetupPresenter";
import { MeetupFeed } from "./MeetupFeedPresenter";
import { PageLayoutView } from "../views/PageLayoutView";
import { observer } from "mobx-react-lite";
import { Nav } from "./NavPresenter";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { Home } from "./HomePresenter";
import { You } from "./YouPresenter";
import { NewMeetup } from "./NewMeetupPresenter";
import { FriendProfile } from "./FriendProfilePresenter";
import { Route } from "./RoutePresenter";
import { GoogleAuth } from "./GoogleAuthPresenter";
import { SuspenseView } from "../views/SuspenseView";
import { ShellView } from "../views/ShellView";

function createRouter(model) {
  return createHashRouter([
    { path: "/", element: <Home model={model} /> },
    {
      path: "/meetup",
      element: (
        <PageLayoutView>
          <Meetup model={model} />
          <MeetupFeed model={model} />
        </PageLayoutView>
      ),
    },
    { path: "/new", element: <NewMeetup model={model} /> },
    { path: "/you", element: <You model={model} /> },
    { path: "/friend", element: <FriendProfile model={model} /> },
    { path: "/route", element: <Route model={model} /> },
  ]);
}

const ReactRoot = observer(
  function ReactRoot(props) {
    // login page, loading, or the app, depending on auth and if the data is read
    function appCB() {
      if (props.model.user === undefined) return <SuspenseView promise="loading" />;
      if (!props.model.user) return <GoogleAuth model={props.model} />;
      if (!props.model.ready) return <SuspenseView promise="loading" error={props.model.authError} />;
      return <RouterProvider router={createRouter(props.model)} />;
    }

    return (
      <ShellView nav={props.model.ready && <Nav model={props.model} />}>
        {appCB()}
      </ShellView>
    );
  }
)

export { ReactRoot }
