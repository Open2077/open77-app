---
title: "Smoother traffic, snappier hits, faster joins"
date: "2026-11-28"
description: "OPEN//77 improved Cyberpunk 2077 multiplayer with smoother vehicle sync, better PvP hit registration, faster joins, and richer prop tools."
tags: ["cyberpunk-2077-multiplayer", "cp2077-multiplayer", "cyberpunk-2077-online", "cyberpunk-2077-dedicated-server"]
---
Today’s work focused on the feel of moment-to-moment play in OPEN//77. The latest update improves vehicle and NPC sync, tightens PvP hit registration, speeds up joining servers with hosted mods, and adds better prop rotation tools for server builders. For anyone following Cyberpunk 2077 multiplayer, this is one of those days where the game should simply feel better when you get your hands on it.

## Smoother movement for vehicles and NPCs

A big chunk of today’s progress went into the way moving things are replicated between players. Cars, traffic, and NPCs now benefit from a new round of smoothing and prediction improvements designed to reduce visible snapping and make motion feel more fluid.

The short version: movement should hold together better when the network is busy, and it should look less jerky when frame rate is uneven. That matters a lot in a game like Night City online, where even small motion errors stand out when a car changes lanes, an NPC crosses a street, or a crowd fills a busy area.

The server and client were both updated here. That is important because smooth multiplayer movement is not just one fix in one place. The server decides what matters most and when updates should be sent, while the client decides how to present those updates without ugly jumps. This pass improves both sides, which is why the result should be more noticeable than a tiny one-off tweak.

## Vehicle sync is getting tougher under real-world conditions

Today also included a more targeted hardening pass for vehicle sync. The goal was not just to make cars look good in ideal conditions, but to keep them stable when the game hits the kinds of problems real players actually experience: FPS drops, hitches, and bursts of network traffic.

That kind of resilience matters for any Cyberpunk 2077 co-op or large-session multiplayer experience. If one crowded moment causes cars to freeze, pop, or suddenly correct themselves, the illusion breaks fast. This update improves how vehicle motion updates are prioritized and handled so that important movement data holds up better when the client or server is under pressure.

For players, the visible result should be more confidence in what you are seeing on the road. For future server owners, it is another step toward making a Cyberpunk 2077 dedicated server feel dependable even in busier scenes.

## PvP hit registration now lines up better with what players see

Combat got one of the most important practical upgrades of the day: more reliable PvP hit registration.

The team adjusted shot handling so the server can better validate hits without drifting too far away from what the shooter actually saw. Shot visuals and aiming were also synchronized more carefully, which helps reduce the classic multiplayer frustration of landing a shot on your screen and getting a different answer from the game.

There were also follow-up fixes on the server side to better handle timing edge cases around shots. That should make combat outcomes more stable in live conditions, especially in fast exchanges where small delays can otherwise create confusing results.

For a Cyberpunk 2077 RP server or action-heavy server, this matters beyond pure PvP balance. Better hit registration improves trust. Players are much more willing to engage with combat systems when the game behaves consistently and clearly.

## Better-looking remote players and fewer animation oddities

Another player-facing fix cleaned up some awkward issues with remote player presentation. The team resolved a bug that could cause strange leg placement, floating, or odd crouched-looking poses on other players in certain situations.

This is the kind of issue that sounds minor on paper but stands out immediately in a multiplayer build. Human animation errors are hard to ignore, especially in crowded spaces. Fixing them helps other players look grounded and believable, which does a lot for immersion in a Cyberpunk 2077 online world.

## More freedom for server builders with prop pitch and roll

On the creation side, props can now be rotated with pitch and roll, not just basic flat placement. That gives builders much more control over how custom environments are assembled.

In practical terms, this means angled signs, tilted clutter, sloped decorations, leaning objects, and more natural scene composition. It is a small feature with a big creative impact, especially for server owners building interiors, event spaces, RP locations, or custom districts.

There were also related fixes for raycasts and collision-disabled props, which should make scripted interactions more trustworthy. If a builder places something decorative or intentionally disables collision, scripts and interaction checks should behave more predictably around it.

## Faster server joins when hosted mods have not changed

The launcher also got a quality-of-life win. Joining a server with hosted mods should now be faster when those files are unchanged, because the launcher avoids repeating some heavy file work it no longer needs to redo.

That means less wasted waiting on repeat joins and restarts. It is not a flashy feature, but it directly improves the day-to-day experience of getting into a server. For a Cyberpunk 2077 multiplayer mod, that kind of friction reduction matters a lot.

## Small polish that adds up

A few additional fixes rounded out the day, including cleaner server-side session handling and better UI cursor behavior for NativeUI. Those are not headline features on their own, but they help the platform feel more stable and more polished as the pieces come together.

Overall, this was a strong systems-focused update: smoother roads, fairer firefights, quicker joins, and better tools for building custom spaces in OPEN//77. That is exactly the kind of work that turns a prototype into a real CP2077 multiplayer experience.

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
