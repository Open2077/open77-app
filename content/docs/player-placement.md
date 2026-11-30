# Local player collision & RP smart placement

Client Lua APIs for disabling local player collision and fine-tuning a character's position and
orientation in place — sitting flush against a booth or desk, leaning on a railing, or lining up
a two-person RP pose without fighting PhysX push-back, falling through the floor, or cancelling
an active animation.

All mutating calls require a single client permission:

```lua
permissions { 'player.placement' }
```

Read-only queries (`Open77.players.isCollisionEnabled()`, `IsPlayerCollisionEnabled()`,
`Open77.placement.isActive()`, `Open77.placement.getState()`) do not require mutation permission.

---

## Local player collision

```lua
local ok, effectiveEnabled = Open77.players.setCollisionEnabled(enabled)
local ok, effectiveEnabled = SetPlayerCollisionEnabled(enabled) -- global alias

local enabled, reason = Open77.players.isCollisionEnabled()
local enabled, reason = IsPlayerCollisionEnabled() -- global alias
```

### Semantics

- **Cooperative claim registry.** `setCollisionEnabled(false)` adds a disable claim for the calling
  resource; `setCollisionEnabled(true)` drops only that resource's claim. Collision stays disabled
  while **any** resource holds a disable claim (or an active `Open77.placement` session has
  `collision = false`).
- **Second return value.** On success, `setCollisionEnabled` returns `true, effectiveEnabled` so
  a resource releasing its own claim knows whether another resource is still holding collision off.
- **Gravity is untouched.** A bare collision claim only removes push-back: the player still
  falls, jumps and lands normally, and RP animations are cancelled by movement as usual. Zero
  gravity and animation protection belong to an active `Open77.placement` session (its
  `zeroGravity` / `preserveAnimation` options), never to `setCollisionEnabled` alone.
- **Engine-safe toggling.** Only the push-back components on `PlayerPuppet` -- colliders,
  repellers and crowd bumpers -- that were originally enabled are toggled via
  `entIComponent::Toggle`. Trigger activators (zones, elevators, kill volumes), the simple collider
  used by NPC aim and nameplate traces, and the body destruction trigger are left live. The native
  `moveComponent` on `PlayerPuppet` is never toggled. A 60-frame heartbeat re-applies disables if
  REDengine re-enables a collider during a state transition, and restore re-enables only the
  components Open77 disabled.

---

## `Open77.placement` API reference

Only one resource may own an active placement session at a time. Another resource attempting to
start or modify an active session receives `false, 'placement_owned_by_another_resource'`. The
owning resource may re-call `begin`, `setOptions`, `setTransform`, `nudge`, `resetOrigin`,
`stop`, or `cancel` freely.

### Lifecycle

| Function | Signature | Returns | Notes |
|---|---|---|---|
| `begin` | `Open77.placement.begin(options?)` | `true, state` or `false, reason` | Captures the current standing pose (position and body facing) as `origin` and starts placement. Calling it again on your own live session keeps that origin. |
| `stop` | `Open77.placement.stop(options?)` | `true` or `false, reason` | Ends placement. `options = { restoreOrigin = bool }` (default `false`). Without `restoreOrigin`, the final position is validated (see below); an invalid one returns the player to `origin`. |
| `end` | `Open77.placement['end'](options?)` | `true` or `false, reason` | Alias of `stop` (`end` is a Lua keyword; prefer `stop`). |
| `cancel` | `Open77.placement.cancel()` | `true` or `false, reason` | Convenience alias for `stop({ restoreOrigin = true })`. |
| `isActive` | `Open77.placement.isActive()` | `boolean` | Read-only. No permission required. |
| `getState` | `Open77.placement.getState()` | `state \| nil` | Read-only. Returns `nil` when inactive. No permission required. |

**Where a placement may end.** Collision is off during placement and the distance clamp is per
session, so `stop` without `restoreOrigin` only keeps the final position when a body could have
reached it: no static geometry (walls, doors, floors, terrain) between `origin` and the final
position at knee and chest height, and ground within 2.5 m below it. Otherwise the player is put
back at `origin`. A resource stopped or reloaded mid-placement also returns the player to
`origin`. This is what stops chained `begin` / `nudge` / `stop` calls from walking a player
through a wall or a floor.

### Positioning & options

| Function | Signature | Returns | Notes |
|---|---|---|---|
| `setTransform` | `Open77.placement.setTransform(transform)` | `true, state, clamped` or `false, reason` | Table keys: `x?`, `y?`, `z?`, `position? = {x,y,z}`, `yaw?`, `pitch?`, `roll?`, `clamp?` (default `true`). |
| `setPosition` | `Open77.placement.setPosition(x, y, z, clamp?)` | `true, state, clamped` or `false, reason` | Moves to `(x, y, z)`. With `clamp = false`, out-of-tether moves return `false, 'out_of_placement_bounds'`. |
| `setRotation` | `Open77.placement.setRotation(yaw, pitch?, roll?)` | `true, state` or `false, reason` | Normalizes `yaw` to `[-180, 180]`, clamps `pitch` to `[-89, 89]` and `roll` to `[-180, 180]`. |
| `nudge` | `Open77.placement.nudge(dx, dy, dz, dyaw?, dpitch?, droll?, space?)` | `true, state, clamped` or `false, reason` | Positional form. `space` is `'local'` (default), `'camera'`, or `'world'`. |
| `nudge` (table) | `Open77.placement.nudge({ dx?, dy?, dz?, dyaw?, dpitch?, droll?, space?, clamp? })` | `true, state, clamped` or `false, reason` | Ergonomic table form for RP placement tools. |
| `setOptions` | `Open77.placement.setOptions(options)` | `true, state` or `false, reason` | Updates session options live; re-clamps pose if tether shrinks. |
| `resetOrigin` | `Open77.placement.resetOrigin()` | `true, state` or `false, reason` | Snaps `current` back to the session's `origin` pose without ending placement. |

### Options table

| Field | Type | Default | Description |
|---|---|---|---|
| `collision` | `boolean` | `false` | `false` disables player collision during placement; `true` keeps collision active. |
| `freezePosition` | `boolean` | `true` | Holds movement via cooperative `FreezePosition` + `GameplayRestriction.NoMovement`. |
| `freezeRotation` | `boolean` | `false` | `false` leaves camera orbit/look free while positioning; `true` locks camera rotation too. |
| `zeroGravity` | `boolean` | `true` | Holds zero gravity + cancels air velocity so the player never sinks or bobs. |
| `preserveAnimation` | `boolean` | `true` | Prevents `SelfView::PrepareRoleplay` from cancelling emotes/workspots on movement or ungrounded reads. |
| `visualOnly` | `boolean` | `false` | `false` pins `PlayerPuppet` (replicating to other players) AND smoothly positions any active emote stand-in; `true` moves only the stand-in/workspot preview without teleporting `PlayerPuppet`. |
| `maxDistance` | `number` | `3.0` | Clamped to `[0.25, 10.0]` m 3D tether radius from `origin`. |
| `maxVerticalOffset` | `number` | `2.0` | Clamped to `[0.25, 5.0]` m vertical tether (`|z - origin.z|`) from `origin`. |

`begin(options)` also accepts optional initial pose fields: `x`, `y`, `z`, `position = { x, y, z }`,
`yaw`, `pitch`, `roll`.

### Nudge spaces

- **`'local'`** (default): REDengine character frame using `current.yaw` (`+y` forward, `+x` right,
  `+z` up — matching `Open77.character.frame()`).
- **`'camera'`**: Horizontal active camera forward/right projected onto the XY plane (`+y` away
  from camera, `+x` camera right, `+z` world up). Ideal for intuitive arrow-key/WASD placement while
  orbiting the camera.
- **`'world'`**: Direct world `(dx, dy, dz)`.

### State table returned by queries & mutators

```lua
{
  active = true,
  collisionEnabled = false,
  freezePosition = true,
  freezeRotation = false,
  zeroGravity = true,
  preserveAnimation = true,
  visualOnly = false,
  origin = { x = 0.0, y = 0.0, z = 0.0, yaw = 0.0 },
  current = { x = 0.0, y = 0.0, z = 0.0, yaw = 0.0, pitch = 0.0, roll = 0.0 },
  offset = { x = 0.0, y = 0.0, z = 0.0 },
  distance = 0.0,
  maxDistance = 3.0,
  maxVerticalOffset = 2.0,
}
```

### Error tokens

| Reason | Meaning |
|---|---|
| `permission_denied:player.placement` | Manifest does not declare `'player.placement'`. |
| `resource_not_running` | Mutator called during top-level script load or after stop. |
| `expected_boolean` | Non-boolean argument passed to `setCollisionEnabled`. |
| `unexpected_arguments` | Extra arguments passed to a zero-argument function. |
| `invalid_options` | Unknown key, wrong type, or non-finite number in options. |
| `invalid_transform` | Wrong type, unknown key, NaN/Inf, or invalid `space` string. |
| `out_of_placement_bounds` | `clamp = false` transform exceeded `maxDistance` or `maxVerticalOffset`. |
| `placement_not_active` | Mutator called with no active placement session. |
| `placement_owned_by_another_resource` | Another resource currently owns the active placement session. |
| `player_dead` | Local player is dead / downed. |
| `player_in_vehicle` | Local player is mounted in a vehicle. |
| `player_not_ready` | Local player body or world session is not attached yet. |

---

## Automatic cleanup guarantees

Nothing can leave a player ghosted, frozen, or floating:

- **Resource stop / reload / crash**: Both placement ownership and standalone collision claims for
  that resource are immediately released.
- **Disconnect / world exit**: `PlayerPlacement::Reset()` restores every disabled component, lifts
  zero-gravity, and drops placement freeze claims.
- **Death, vehicle mount, or player body swap**: Detected on tick and immediately reset.
- **2-second fail-open watchdog**: `Open77PlacementZeroGravityActive()` automatically expires if
  the native tick stops refreshing it.

---

## RP Smart Placement example (chair + table + emote)

```lua
-- open77.lua:
-- permissions { 'player.placement', 'input.read' }

local placing = false
local STEP = 0.04      -- 4 cm per nudge
local YAW_STEP = 3.0   -- 3 degrees per rotate

local function startSitPlacement()
  local ok, stateOrErr = Open77.placement.begin({
    collision = false,
    freezePosition = true,
    freezeRotation = false, -- player can orbit camera freely while positioning
    zeroGravity = true,
    preserveAnimation = true,
    visualOnly = false,     -- pins PlayerPuppet so everyone sees the adjusted pose
    maxDistance = 2.5,
    maxVerticalOffset = 1.0,
  })
  if not ok then
    Open77.log.warn('Placement refused: ' .. tostring(stateOrErr))
    return
  end
  placing = true
  -- Trigger your sit/lean animation here (e.g. via server event to RpAnimationService).
end

local function finishPlacement(restore)
  if not placing then return end
  placing = false
  if restore then
    Open77.placement.cancel()
  else
    Open77.placement.stop({ restoreOrigin = false })
  end
end

-- Example per-frame nudge loop while positioning:
CreateThread(function()
  while true do
    Wait(0)
    if placing and Open77.placement.isActive() then
      local dx, dy, dz, dyaw = 0, 0, 0, 0
      if Open77.input.isKeyDown('W') then dy = dy + STEP end
      if Open77.input.isKeyDown('S') then dy = dy - STEP end
      if Open77.input.isKeyDown('D') then dx = dx + STEP end
      if Open77.input.isKeyDown('A') then dx = dx - STEP end
      if Open77.input.isKeyDown('E') then dz = dz + STEP end
      if Open77.input.isKeyDown('Q') then dz = dz - STEP end
      if Open77.input.isKeyDown('Left') then dyaw = dyaw + YAW_STEP end
      if Open77.input.isKeyDown('Right') then dyaw = dyaw - YAW_STEP end

      if dx ~= 0 or dy ~= 0 or dz ~= 0 or dyaw ~= 0 then
        Open77.placement.nudge({
          dx = dx, dy = dy, dz = dz, dyaw = dyaw,
          space = 'camera', -- moves intuitively relative to where the player is looking
        })
      end

      if Open77.input.wasKeyJustPressed('Return') then
        finishPlacement(false) -- confirm pose
      elseif Open77.input.wasKeyJustPressed('Escape') then
        finishPlacement(true)  -- cancel and return to origin
      end
    end
  end
end)
```

> **Note on `RpAnimationService` 0.5 m move watchdog vs `visualOnly` / `playAt`:**
> Server-driven unanchored animations in `RpAnimationService` monitor player displacement and may
> auto-stop an unanchored emote if the player's authoritative position moves more than `0.5 m` from
> where the emote started. For large adjustments (> 0.5 m) while previewing an emote, either:
> 1. Run the interactive preview with `visualOnly = true` (which smoothly moves only the local
>    stand-in + workspot device without moving `PlayerPuppet`), then on confirm send the final
>    `state.current` pose to the server to commit an anchored `playAt` animation; **or**
> 2. Position the player first with `Open77.placement`, then start an anchored `playAt` animation at
>    the confirmed coordinates.
