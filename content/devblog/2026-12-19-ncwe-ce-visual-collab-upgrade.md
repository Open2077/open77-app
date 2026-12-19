---
title: "NCWE-CE just got a huge visual and collab upgrade"
date: "2026-12-19"
description: "NCWE-CE adds game-faithful rendering, safer cloud collaboration, and smarter world editing for Cyberpunk 2077 multiplayer creators."
tags: ["cyberpunk 2077 multiplayer", "cp2077 multiplayer", "night city online", "world editor", "rp server"]
---
NCWE-CE had a very strong update cycle this week, with improvements that matter directly to anyone building content for OPEN//77. The focus was clear: make the editor look more like the real game, make cloud collaboration safer, and give creators better control over how Night City spaces are shaped for a Cyberpunk 2077 multiplayer world.

## A more game-faithful preview for Night City builds

The biggest upgrade is visual. NCWE-CE now has a preview that draws scenes much closer to the way Cyberpunk 2077 2.5 draws them in the live game.

That includes game-style environment lighting by hour and weather, sun shadows, sky occlusion, ambient occlusion, global illumination with lamp bounce, reflections, fog volumes, and fog lights. In practical terms, this means creators can judge a street, interior, alley, club, or plaza with much more confidence before sending it into a server build.

For a Cyberpunk 2077 multiplayer mod, that matters a lot. A space that feels dramatic at sunset, readable at night, or properly moody in bad weather needs reliable preview lighting. Fewer surprises between editor view and in-game result means faster iteration and better environments for players.

This visual pass also fixed hologram rendering so holograms pick up their color and glow more correctly inside the editor preview. That is a small detail on paper, but in a neon-heavy city full of signs, projected surfaces, and stylized materials, those details do a lot of work.

## Better cloud collaboration and safer live editing

NCWE-CE also improved the day-to-day experience for teams working together.

Studio users can now choose a trusted cloud server, which gives creators more control over where collaborative work happens. The editor also warns before replacing newer cloud edits, helping prevent accidental overwrite situations when multiple people are involved.

Live editing got clearer failure handling too. If a live editing session disconnects, users now get a warning instead of being left guessing what happened.

The most important stability improvement is under the hood but very user-visible: when edits from different collaborators overlap, NCWE-CE now resolves those situations more safely so the project still ends up in a saveable state. That is the kind of improvement server teams and world builders may never celebrate loudly, but everyone appreciates it the moment a complex shared project avoids corruption.

For anyone planning a Cyberpunk 2077 RP server or custom Night City online experience, this is a meaningful step toward smoother team workflows.

## New tools for cleaner custom spaces

Environment control also got better.

A new Plant Clearing element lets creators define a box where the game’s default plants, litter, and debris are left out during export. This is very useful for custom interiors, courtyards, market spaces, event zones, landing pads, rooftops, and polished roleplay scenes where default world clutter would break the look.

The tool is simple in concept but powerful in practice: mark the area, keep the underlying world from spilling unwanted foliage and debris into it, and preserve a cleaner result in game.

On top of that, deleted game objects can now be restored through Studio automation. That adds a valuable recovery path when creators need to undo destructive world edits without rebuilding everything by hand.

## Better light control for creators

Lighting export also got more flexible.

NCWE-CE now gives creators better control over how lights leave the editor, including units, spot capsule behavior, channels, GI scale, and distant rendering behavior. Earlier defaults could be too blunt for serious scene work. With these controls, custom spaces can be tuned more intentionally instead of relying on one-size-fits-all output.

This is especially relevant for Cyberpunk 2077 co-op and Cyberpunk 2077 dedicated server projects that want memorable environments: club interiors, moody industrial spaces, street scenes, hideouts, and events all depend heavily on good light behavior.

## Smarter foliage handling and legacy sector support

Foliage work also saw improvements. Terrain foliage scans are now limited to edited cells instead of searching more broadly than necessary, which should make the workflow more efficient in larger projects.

At the same time, plants are now retained correctly in legacy sectors, reducing the chance of unwanted vegetation loss in older content.

These changes are not flashy on a screenshot, but they make the editor more dependable for long-running projects and mixed-era content.

## Why this update matters

This was a strong editor-focused update for OPEN//77 creators. NCWE-CE is moving closer to a workflow where what builders see is much closer to what players get, while also reducing the risk of collaboration mistakes and giving teams stronger tools for shaping custom spaces.

For the broader Cyberpunk 2077 online vision, that is exciting. Better creation tools lead to better custom districts, event spaces, interiors, RP locations, and server-specific world changes. And better worldbuilding tools ultimately mean more believable places for players to explore when OPEN//77 goes live.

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
