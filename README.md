# Beat the Board

[Open the live app](https://beat-the-board.web.app)

We've all been there. You're at the café on time, and your friends show up fifteen minutes later saying "the bus was late". Beat the Board turns being on time into a small game between friends in Stockholm.

Plan a meetup, see when you need to leave with SL and check in when you arrive. Afterwards, you can see who got there first and how everyone's reputation ("rep") changed.

This is our group project in DH2642 Interaction Programming and the Dynamic Web at KTH.

## Getting started

With Node.js and npm installed, run

```sh
npm install
npm run dev
```

Open the local URL printed by Vite and sign in with Google. The local app uses the same Firebase project as the live app, so friends can see invitations you send while testing.

Run `npm run lint` to check the code and `npm run build` to build the app. Use `npm run serve` to preview the build.

## How it works

- **Home** shows your next trip, invitations, upcoming meetups and past results.
- On the **You** page, set your home stop, add friends by username or code and see how you rank.
- **Create a meetup** by picking a time and a meeting spot. Search for a stop or address, or tap the map. Invite friends directly or give them the meetup code.
- **Plan your trip** to your next meetup. On the route page, each person can use their current location, pick their home stop or search for a different stop or address. Compare SL trips and follow the route on the map.
- **Meet up** with your friends. See who's coming, send messages and check in when you arrive. The app shares your planned SL arrival time with the group, and from two hours before the meetup it also follows SL's delays while the app is open. Sharing your position on the map is optional.

## How rep works

The host chooses whether a meetup counts for rep and how much time you have to check in after it starts. For meetups that count, checking in on time earns **+1**. A late or missed check-in normally gives you **−1**. If nobody checks in or you're the only one going, everyone gets **0**.

If the host allows SL excuses, a delay that covers how late you are gives you **0** instead of **−1**. You can also ask the group to excuse a penalty. More than half of the other people who joined need to approve. In the same way, the group can vote that someone who checked in was not there in time, which gives them **−1**. That vote is open from the check-in until 30 minutes after the grace period, or 30 minutes after a later check-in.

## How the code is organized

We use Model-View-Presenter with React and MobX. Presenters read from the model and pass data and callbacks to the views.

```text
src/
  index.jsx               starts the app
  BtbModel.js             shared state and actions
  mobxReactiveModel.js    makes the model reactive and connects it to Firebase and SL
  LiveMeetupModel.js      meetup phases, check-ins and SL delays
  LiveArrivalsModel.js    arrival estimates and status for each participant
  MeetupFeedModel.js      meetup messages
  ReputationModel.js      results, rep and group votes
  firebaseConfig.js       Firebase project settings
  *Persistence.js         read, validate and save Firestore data
  slService.js            place searches and SL trip planning
  locationService.js      browser location
  LocationTabsService.js  coordinates location sharing across browser tabs
  resolvePromise.js       loading, data and errors
  utilities.js            shared helpers and form validation
  presenters/             page logic and routing in ReactRoot.jsx
  views/                  React components for each part of the screen
  style.css               mobile and desktop layouts
```

We use Leaflet through React Leaflet for the meeting spot picker, route maps and shared positions. The icons come from Lucide React. Firestore access rules live in `firestore.rules` at the project root.
