# Beat the Board

**Live app:** https://beat-the-board.web.app

We've all been there: you're at the café on time, and your friends show up fifteen minutes later saying "the bus was late". Beat the Board turns being on time into a small game between friends.

You plan a meetup, the app checks SL and tells you when you need to leave, and after the meetup everyone gets reputation ("rep"). Show up on time and you get +1. If a friend reports you as late, you lose one. And if you really were late because SL was delayed, the app knows that and you're excused.

It's made for students and young people in Stockholm who take SL and meet up with friends in the city.

This is our group project in DH2642 Interaction Programming and the Dynamic Web at KTH.

## Getting started

```
npm install
npm run dev
```

You can also run the tests with `npm test` and check the code with `npm run lint`.

## What works right now

- The home page shows your next meetup with the SL trip (when to leave, when you'll arrive and which lines to take, in SL's line colors), invites you haven't answered yet, your upcoming meetups and your past meetups with the rep you got from each.
- SL's Journey Planner gives us the trips, including real delays. While we wait for it, the app shows a loading animation.
- You can create a new meetup from the + page, with a title, place and date.
- Rep is calculated from your meetups. The rules are covered by unit tests.
- On a past meetup you can see who was there and report anyone who was late.
- The You page has your profile, your friend code, a ranking of your friends, and incoming and sent friend requests. You can add friends by username or code.
- Each friend has a profile page where you can remove or block them. Blocked users can be unblocked from the You page.
- The layout is mobile first. On desktop the tab bar becomes a sidebar.

We started with a clickable prototype and tested it with someone from our target group. What we learned became issues, for example replacing the emojis with real icons (#2) and making the home page less cluttered (#3).

## What's next

The big one is Firebase: logging in and saving data, so every user has their own meetups and nothing disappears when you reload. Right now everything comes from `src/mockData.js`.

After that we want to add:

- a route page with a map and step-by-step directions
- the meetup page before and during a meetup, with who's coming and when they'll arrive
- choosing your own home stop and the meetup's stop, instead of the hardcoded ones
- a desktop layout with side panels, like our desktop mockups
- a second user test, and fixing what comes up in it

## How the code is organized

We use Model-View-Presenter with MobX. All the state lives in the model, the views only draw what they get as props, and the presenters connect the two.

```
src/
├── index.jsx               starts the app
├── BtbModel.js             the model: all the app's state and the methods that change it
├── mobxReactiveModel.js    makes the model reactive and loads the mock data
├── mockData.js             fake users, meetups and friends until we have Firebase
├── slService.js            talks to SL's Journey Planner
├── resolvePromise.js       keeps track of a promise and its result (from the labs)
├── reputation.js           calculates rep from meetups
├── reputation.test.js      tests for the rep rules
├── utilities.js            small helpers, like finding the next meetup, formatting times or line colors
├── style.css               all the styling, mobile first with a desktop section at the end
├── presenters/
│   ├── ReactRoot.jsx              the app shell and the pages (/, /meetup, /new, /you, /friend)
│   ├── NavPresenter.jsx           the tab bar (sidebar on desktop)
│   ├── HomePresenter.jsx          the home page
│   ├── MeetupPresenter.jsx        results for one meetup
│   ├── NewMeetupPresenter.jsx     the new meetup form
│   ├── YouPresenter.jsx           profile, friends and friend requests
│   └── FriendProfilePresenter.jsx one friend's profile
└── views/
    ├── NavView.jsx              tab bar / sidebar
    ├── HomeHeaderView.jsx       logo, streak and rep at the top
    ├── NextMeetupView.jsx       the next meetup and its trip
    ├── InvitesView.jsx          invites with Join / Maybe / Can't
    ├── UpcomingMeetupsView.jsx  upcoming meetups, expandable after 3
    ├── PastMeetupsView.jsx      past meetups and their rep
    ├── MeetupResultsView.jsx    who was at a meetup, with "Late" buttons
    ├── NewMeetupView.jsx        form for creating a meetup
    ├── FriendCodeView.jsx       your own friend code
    ├── AddFriendView.jsx        add a friend by username or code
    ├── FriendRequestsView.jsx   incoming friend requests
    ├── SentRequestsView.jsx     requests you've sent
    ├── FriendRankingView.jsx    friends sorted by rep
    ├── FriendProfileView.jsx    a friend's profile, with remove and block
    ├── BlockedUsersView.jsx     blocked users, with unblock
    └── SuspenseView.jsx         shown while we wait for data
```
