import { Meetup } from "./MeetupPresenter";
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
import { PageErrorView } from "../views/PageErrorView";

function createRouter(model) {
  return createHashRouter([{ errorElement: <PageErrorView />, children: [
    { path: "/", element: <Home model={model} /> },
    { path: "/meetup", element: <Meetup model={model} /> },
    { path: "/new", element: <NewMeetup model={model} /> },
    { path: "/you", element: <You model={model} /> },
    { path: "/friend", element: <FriendProfile model={model} /> },
    { path: "/meetup/route", element: <Route model={model} selectedMeetup /> },
    { path: "/route", element: <Route model={model} /> },
    { path: "*", element: <PageErrorView /> },
  ] }]);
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
