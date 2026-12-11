---
title: "Smoother sync, quieter overhead, cleaner launcher install"
date: "2026-12-11"
description: "OPEN//77 improved Cyberpunk 2077 multiplayer performance, fixed sync issues, and shipped launcher 0.2.30 with a cleaner installer."
tags: ["cyberpunk-2077-multiplayer", "cp2077-multiplayer", "cyberpunk-2077-online", "launcher", "dedicated-server"]
---
OPEN//77 got a quality-focused update today: better performance in busy sessions, several visible sync fixes, and a cleaner launcher install flow. For players waiting on **Cyberpunk 2077 multiplayer**, this is the kind of work that makes a **Cyberpunk 2077 online** session feel less rough around the edges.

## Lower overhead in the background

A big part of multiplayer stability is not just raw speed, but avoiding waste. Today’s changes cut down idle polling for cyberware and hacking systems, which means the game and server spend less time repeatedly checking things that usually are not changing.

On the PvP side, deathmatch state updates are now limited to players who are actually participating in active PvP. That sounds small, but it matters: when a server sends fewer irrelevant updates, it frees up time and bandwidth for the things players do care about.

There was also a server-side fix for a nasty cyberware-related load pattern that could snowball badly under stress. The result should be more predictable performance when many systems are active at once, which is especially important for any future **Cyberpunk 2077 dedicated server** hosting larger communities.

## Better sync for bodies, vehicles, and world events

Several player-facing fixes landed in the game build today.

Vehicle attachment and unfreeze behavior was corrected, which should help interactions feel more reliable instead of leaving players stuck in odd states. Character presentation also got attention: first-person and third-person body and wardrobe sync were fixed so what players wear and how they appear lines up more consistently.

WebUI microphone permission handling was also corrected. Voice-related UI friction is the kind of thing that instantly feels bad when it breaks, so this is a good cleanup for anyone using browser-based interface elements inside the mod.

Another nice win is world destruction behavior. Destruction events now act like proper one-shot updates instead of repeatedly resyncing. That means less visual weirdness and less unnecessary chatter between client and server.

## Smarter networking for Night City online

One of the more practical network improvements today is how world destruction is shared. Instead of broadcasting those updates everywhere, the server now limits them to players within roughly 200 meters.

That is exactly the sort of optimization a **Cyberpunk 2077 multiplayer mod** needs as it grows. If something explodes or breaks across town, players on the other side of Night City do not need to hear about it. Keeping local events local reduces network spam and helps preserve performance where it counts.

This kind of distance-based update logic is not flashy, but it is essential groundwork for making **Night City online** feel scalable rather than chaotic.

## Launcher 0.2.30 is out

Outside the game build, the launcher also received a small but useful update. Launcher version 0.2.30 is now live, and the Windows installer experience is cleaner.

The installer now defaults to English while still auto-detecting all eight supported launcher languages. That should reduce confusion during install without removing localization support for everyone else. It is not a glamorous feature, but it makes the first step into OPEN//77 a little smoother for new players.

## Why this day matters

This was not a headline-grabbing feature day. It was a polish day, and polish days matter.

Multiplayer projects live or die on consistency: fewer wasted updates, cleaner sync, more reliable vehicle behavior, and installers that do not create unnecessary friction. For players waiting for **Cyberpunk 2077 co-op**, roleplay, or full **CP2077 multiplayer** servers, this is the work that turns a cool prototype into something that can hold up under real play.

OPEN//77 is still stacking those foundations — and today added several good ones.

---

## About OPEN//77

[OPEN//77](https://open2077.net) is a free, in-development **multiplayer mod for
Cyberpunk 2077**: play online with other players in Night City on
community-hosted **dedicated servers**, with synced combat, vehicles and world
state, an account-backed launcher, and Lua-scriptable servers for co-op,
freeroam and RP. Browse [servers](https://open2077.net/servers), read the
[docs](https://open2077.net/docs) to host your own, or join the
[Discord](https://discord.open2077.net) to follow development. This devblog is
published daily, straight from the work the team shipped that day.
