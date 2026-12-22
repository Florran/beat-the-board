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
