# AI use in Beat the Board

This draft covers Anton's work on the project.

## Tools and setup

I used Claude Code and OpenAI Codex. I used chat for explanations and asked the tools to edit the repository directly for some tasks.
Whenever Ai used tools to modify the code it was done in small parts so I could review and make sure a feature was done as I wanted. 

[Project instructions](AGENTS.md.txt) gave the path to my git repo for the lab done in this course so it could see how I did MVP etc, it also set conventions for comments and Git.

## What I used AI for and what I did myself

I asked Claude Code to explain how the presenter passes route data to the map and how Leaflet chooses the visible area. I also used AI to debug Firebase invitations, generate route page CSS, adjust desktop layouts and work on trip progress. Codex helped review pull requests and draft some documentation.

I replaced the emoji icons myself before asking for help with their styling. The whole skeleton, and scaffold for the project was setup by hand by me.
In the early stages I was very strict and wrote most code myself, made sure to understand the SL api etc. Once the core of the application was in place then I felt more confident in taking help from an ai.
This was so the ai could get a better foundation and context when helping me. One example of use was for the route page, when doing the map with polylines I asked claude for review because I was a bit less confident about it. 

## How I checked the output

By doing only small parts at a time with the help of ai it was easy to follow along in the code and review it. It also gave me the option to ask the ai question about why something was done in a certain way.
Many times it was correct but others I had to provide guidance. Any UI done with ai was always reviewed by me and tested so it behaved like intended. 
If the model was changed or was expected to have a certain output then I used myModel in the browser to view current state and such. 

## What I learned

I learned to specify when I wanted an explanation and when I wanted code. For example, when Claude wrote the map view during a walkthrough, I asked it to undo the edit so I could implement that step myself.

I also learned to check what new dependencies a suggestion would introduce. Claude added Photon for place search before our group had agreed to use another service. I asked to stick with the existing tools and added a rule to discuss new services first.

I also learned ai makes many mistakes when making UI so it can take a few iterations to achieve what one wants



# AI use in Beat the Board

This part covers Melvin's work on the project.

## Tools and setup

I used Claude Code and OpenAI Codex. I started by writing all my code myself to get a good grasp of the code and understand the logic and rules of our app. This gradually turned into more and more AI usage, since it was the superior and most efficient way of developing the application. Later on, the tools edited the repository directly, and I even tried committing with them to test it out. I described what I wanted in thorough detail, tried the result and asked for changes when needed. I always tried to be thorough by reading and understanding all code changes before committing.

[Project instructions](AGENTS.md.txt) told the tools to follow the grading criteria and our planning documents. They also said not to commit without my permission.

## What I used AI for and what I did myself

I started by writing the reputation system by hand and figuring out its logic. Early in the project I also reviewed my teammates pull requests by hand. Later I used AI agents to help with reviews.

In the early part of the project I worked on the first rep calculation, past meetups, the results page, SL delays, creating meetups and Google login.

Later in the project, AI wrote most of the code in my commits. This includes the rank and streak card, cancelling and leaving meetups, automatic location sharing, choosing a start location, late votes and the Firestore rules for them. It also helped with refactoring presenters.

I decided what to build and how it should work, based on our prototype, feedback from the group and my own testing.

## How I checked the output

I asked to see the code and diffs for several changes. I also had AI review changes and pull requests, and used reviews from the group to find problems. Some changes were large, so I relied on those reviews and on trying the app as well as reading the code.

- **Route stops** - AI said the stops were clickable, but when I tried them they still were not. I reported it and it was fixed.
- **Leaving meetups** - I noticed that only the host could cancel, so I asked for a way for guests to leave before the start.
- **Location** - I tested GPS on my phone with the deployed app.

## What I learned

I learned to work in a team and what it is like to be a developer, which I enjoyed a lot!

I also learned that passing checks and AI reviews do not prove that a feature works. I had to try it in the app myself.

During the course I also learned about MVP and JavaScript in general.



# AI use in Beat the Board

This draft covers Fredrik's work on the project.

## Tools and setup

I used Claude, connected to a project with notes about the course, our plan and our prototype. For some tasks it could also read and edit files in my local copy of the repository.
I had a strict rule that the AI was never allowed to make commits or edit in our codebase without permission and made all commits myself.

## What I used AI for and what I did myself

I used AI a bit, more as the project went on. For the friends part (requests, profiles, search and blocking) most of the code was handwritten with some help from Claude. From the GPS start and onwards Claude helped me with most of the code for my features: live location, the meetup chat, the SL delay card and so on, here only some code was handwritten
I decided what to build, based on our prototype and what the group needed, and chose based on our group discussions. I used claude to plan for some features, solve merge problems and review pull requests, both mine and the others.

## How I checked the output

I ran the app locally and tried all the features before I committed.
For some test I had separate AI agents review plans and code without seeing the earlier conversation. They found real problems, for example that sending a chat message offline would have locked the input field.
The reviews from my group were also important. On the delay card they found that it could say SL excused you even though you would lose rep.
I found some things by just using the app, like getting +1 rep for planning a meetup with only myself.

## What I learned

I learned that code from AI can look finished and still be wrong. The first versions of the chat and the delay card both had bugs that only showed up in review, so one check was not enough.

I also learned more about working in a project group with a git, creating issues doing and reviewing pullrequests, aswell as organizing workloads.

