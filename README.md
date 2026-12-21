# Beat the Board

**Live app:** https://beat-the-board.web.app

We've all been there. You're at the café on time, and your friends show up fifteen minutes later saying "the bus was late". Beat the Board turns being on time into a small game between friends.

Plan a meetup in Stockholm, see when you need to leave with SL and check in when you get there. If the meetup counts for reputation ("rep"), you get +1 for being on time and -1 for being late. If the host allows it and an SL delay explains why you're late, you get 0.

This is our group project in DH2642 Interaction Programming and the Dynamic Web at KTH.

## Getting started

With Node.js and npm installed, run

```sh
npm install
npm run dev
```

Open the local URL and sign in with Google. The local app uses the same Firebase project as the live app.

Run `npm run lint` to check the code and `npm test -- --run` to run the tests once.

## What works right now

- Home shows your next trip, invites, upcoming meetups and past results.
- On the You page you can set your home stop, add friends by username or code and see how you rank among your friends.
- Pick a meeting spot on the map, set a time and invite friends. You can set a grace period or turn off rep for a casual meetup. Friends can also join with a code.
- Compare SL routes, see delays and follow step-by-step directions.
- During the meetup you can see who's coming, send messages, share your location if you want to and check in when you arrive.
- Afterwards you can see who arrived first and how everyone's rep changed.

We use Leaflet through React Leaflet to pick meeting spots and show routes and shared locations. The icons come from Lucide React.

## What's next

We want to test the app with more people from our target group and fix what they find confusing.

## How the code is organized

We use Model-View-Presenter with React and MobX. Presenters read from the model and pass data and callbacks to the views.

```text
src/
  index.jsx              starts the app
  BtbModel.js            shared state and actions
  mobxReactiveModel.js   makes the model reactive and connects it to Firebase and SL
  LiveMeetupModel.js     meetup phases and check-ins
  LiveArrivalsModel.js   arrival estimates
  MeetupFeedModel.js     meetup messages
  ReputationModel.js     results and rep
  firebaseConfig.js      Firebase configuration
  *Persistence.js        read, check and save Firestore data
  slService.js           SL stop searches and trips
  locationService.js     browser location
  resolvePromise.js      loading, data and errors
  utilities.js           shared helpers
  presenters/            page logic and routing in ReactRoot.jsx
  views/                 React components for each part of the screen
  style.css              mobile and desktop layouts
```

Tests live next to the files they cover.
