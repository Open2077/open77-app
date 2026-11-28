# RTTI calls, objects, structs, properties and hooks

`Open77.rtti` lets a client resource call reflected native and scripted game
functions, instantiate `IScriptable` objects and value structs, read and write
reflected properties, and hook reflected calls without a bespoke C++ binding per
engine API. RTTI is the engine's runtime type information. The bridge uses it to
discover signatures and layouts at runtime, converting Lua values to REDengine's
native types on the way in and back on the way out.

## Requirements

Use a client build that exposes `Open77.rtti`; these functions run in the client
resource runtime. Feature detection is available with `type(Open77.rtti) == "table"`.

Permission: `rtti.native`. This is a privileged client API: a permitted resource
can invoke engine behavior directly. The dedicated server has no REDengine backend.
Runtime operations (`call`, `new`, `get`, `set`, `hook`, `gameInstance`) require a
running resource; top-level candidate loading and stop handlers return
`resource_not_active`. Pure reflection (`resolve`, `fields`) is also allowed during
candidate loading.

## Manifest

```lua
resource "my_resource"
version "1.0.0"
client_script "client.lua"
permissions { "rtti.native" }
```

## Function reference

| Function | Result |
| --- | --- |
| `Open77.rtti.resolve(class, fn)` | `{ name, static, returnType, params = { { name, type, out, optional }... } }`, or `nil, reason` |
| `Open77.rtti.fields(class)` | `{ name, parent, abstract, scriptable, fields = { { name, type, owner }... } }`, or `nil, reason` |
| `Open77.rtti.gameInstance()` | an opaque reference to the current `GameInstance`, or `nil, reason` |
| `Open77.rtti.new(class[, initFields])` | a pinned object ref (`IScriptable` class) or a populated Lua struct table (value struct), or `nil, reason` |
| `Open77.rtti.get(instance, fieldName)` | the property's Lua value (may be `nil` for a null/expired handle), or `nil, reason` |
| `Open77.rtti.set(instance, fieldName, value)` | `true`, or `nil, reason` |
| `Open77.rtti.call(class, fn, instance, ...)` | `returnValue[, out1, out2, ...]` (`nil` primary return for void), or `nil, reason` |
| `Open77.rtti.hook(class, fn, handler)` | a hook id, or `nil, reason` |
| `Open77.rtti.unhook(id)` | `true` if this resource removed the hook |
| `Open77.rtti.release(ref)` | `true`; releases an object or `GameInstance` reference |

`class` is `nil` (or `""`) for a global function, looked up by its decorated
name. `fn` is the function name; when a class has overloads, pass the decorated
name the `resolve` result reports. `instance` is a ref for a method and `nil`
for a static function. Ambiguous short method names return `ambiguous_function`.
Signatures above 15 parameters are refused before entering the engine.

## Calling functions

Run calls inside a resource callback or thread. A successful void or null-handle
return (with no `out` parameters) is `nil` without a reason; check the second
result to distinguish failure.

```lua
AddEventHandler("example:rtti:inspect", function()
    local signature, reason = Open77.rtti.resolve(nil, "AbsF")
    if not signature then
        print(reason)
        return
    end
    print(signature.name, signature.returnType) -- AbsF, Float

    local value, callError = Open77.rtti.call(nil, "AbsF", nil, -3.5)
    if callError then
        print(callError)
        return
    end
    print(value) -- 3.5
end)
```

For globals, use the full name exposed by RTTI. Scripted globals may include the
class and parameter suffix, such as `MathHelper::EulerNumber;`. Class methods
accept a full decorated name or an unambiguous short name. Classes accept native
RTTI names and REDscript aliases (for example `ScriptGameInstance` / `GameInstance`).
Resolving metadata succeeds even for signatures the bridge cannot marshal; it does
not guarantee that a call or hook can be installed.

## Structs (value types)

REDengine value structs (any non-`IScriptable` `CClass`, up to 8 nesting levels,
128 fields, and 4096 bytes) are marshalled directly to and from Lua tables in
`call`, `hook`, `new`, `get`, and `set`. Native construction and destruction run
via RAII with full type alignment (including 16-byte SIMD structs).

- **Ergonomic field aliases**: tables passed into REDengine accept exact RTTI
  property names, lowercase/uppercase first-character camelCase aliases, and
  common math/color/item shorthands. Omitted fields keep their native default
  values (for example `Quaternion{}` defaults to identity `{ i = 0, j = 0, k = 0, r = 1 }`).
  Unknown or duplicate fields are rejected loudly (`unknown_field:<name>`, `duplicate_field:<name>`).
- **Returned struct tables**: carry canonical REDengine field names in `pairs()`
  (zero duplicate keys) plus a shared metatable so shorthand aliases like `.x`,
  `.roll`, `.w`, `.r`, or `.position` can be read and updated in place.
- **`Open77.vector` compatibility**: `vec2`, `vec3`, `vec4`, and `quat` tables
  marshal directly into `Vector2`, `Vector3`, `Vector4`, `WorldPosition`, and
  `Quaternion` slots.
- **`FixedPoint` / `WorldPosition`**: `FixedPoint` converts automatically to and
  from meters (`bits / 131072.0`). Writing also accepts `{ bits = <int32> }`.

| Struct | Canonical fields | Accepted aliases |
| --- | --- | --- |
| `Vector2` / `Vector3` / `Vector4` | `X`, `Y`[, `Z`[, `W`]] | `x`, `y`, `z`, `w` |
| `EulerAngles` | `Roll`, `Pitch`, `Yaw` | `roll`, `pitch`, `yaw` |
| `Quaternion` | `i`, `j`, `k`, `r` | `x`/`X`, `y`/`Y`, `z`/`Z`, `w`/`W`, `I`/`J`/`K`/`R` |
| `WorldPosition` | `x`, `y`, `z` (meters via `FixedPoint`) | `X`, `Y`, `Z` (each accepts meters or `{ bits = ... }`) |
| `WorldTransform` | `Position`, `Orientation` | `position`, `orientation` |
| `Transform` | `position`, `orientation` | `Position`, `Orientation` |
| `Box` | `Min`, `Max` | `min`, `max` |
| `Color` / `HDRColor` | `Red`, `Green`, `Blue`, `Alpha` | `r`/`red`, `g`/`green`, `b`/`blue`, `a`/`alpha` |
| `gameItemID` / `ItemID` | `id`, `rngSeed`, `uniqueCounter`, `structure`, `flags` | `tdbid` (int64 or TweakDB string) |
| Any other non-`IScriptable` `CClass` | Exact reflected RTTI property names | First-character camelCase / PascalCase toggle |

### Teleporting an entity with `Vector4` and `EulerAngles`

```lua
AddEventHandler("example:rtti:teleport", function()
    local r = Open77.rtti
    local game = assert(r.gameInstance())
    local player = assert(r.call(nil, "GetPlayer;GameInstance", nil, game))
    local tpSys = assert(r.call("GameInstance", "GetTeleportationFacility", nil, game))

    local pos = assert(r.call("entEntity", "GetWorldPosition", player))
    print(("Current position: %.2f, %.2f, %.2f"):format(pos.x, pos.y, pos.z))

    -- Move 2 meters up and face yaw 90 degrees
    pos.z = pos.z + 2.0
    local _, err = r.call("gameTeleportationFacility", "Teleport", tpSys, player, pos, { yaw = 90.0 })
    if err then print("Teleport failed:", err) end

    r.release(tpSys)
    r.release(player)
    r.release(game)
end)
```

## Creating objects and reading/writing properties

Use `Open77.rtti.new(className[, initFields])` to instantiate any non-abstract
`IScriptable` class (AI commands, events, anim features, scripted helpers) or to
construct a default-populated value struct table. Engine singletons and
world-managed hierarchies (`gameIGameSystem`, `worldIRuntimeSystem`,
`gameScriptableSystem`, `entEntity`, `gameIBlackboard`, `ScriptGameInstance`)
cannot be instantiated via `rtti.new` (`forbidden_class:<name>`).

If `initFields` is provided, every entry is applied via the same safe staged
setter as `rtti.set`. If any field fails validation, the newly allocated object
is destroyed immediately and no reference is leaked.

Use `Open77.rtti.get(ref, fieldName)` and `Open77.rtti.set(ref, fieldName, value)`
to inspect or mutate properties on any live `IScriptable` ref. Writes stage into
a temporary native slot before calling `IType::Assign`, so non-trivial types
(`CString`, `Handle`, `WeakHandle`, `DynArray`, structs) are always assigned
safely and live object memory is never left half-written. Use
`Open77.rtti.fields(className)` to inspect all reflected properties across a
class's inheritance chain.

### Issuing an `AIMoveToCommand`

```lua
AddEventHandler("example:rtti:ai_move", function(npcRef)
    local r = Open77.rtti
    local cmd, err = r.new("AIMoveToCommand", {
        movementTarget = {
            worldPosition = { x = -1420.5, y = 1135.2, z = 24.0 },
        },
        movementType = "Sprint", -- enums accept integer values or member names
        desiredDistanceFromTarget = 1.0,
        finishWhenDestinationReached = true,
    })
    if not cmd then print("new failed:", err) return end

    -- Mutate or read back fields individually
    assert(r.set(cmd, "ignoreNavigation", false))
    local dist = r.get(cmd, "desiredDistanceFromTarget")
    print("Desired distance:", dist)

    local aiComp = r.call("NPCPuppet", "GetAIControllerComponent", npcRef)
    if aiComp then
        r.call("AIHumanComponent", "SendCommand", aiComp, cmd)
        r.release(aiComp)
    end
    r.release(cmd)
end)
```

### Sending an `AIUseWorkspotCommand`

```lua
AddEventHandler("example:rtti:workspot", function(npcRef, workspotNodeRef)
    local r = Open77.rtti
    local cmd = assert(r.new("AIUseWorkspotCommand", {
        workspotNode = workspotNodeRef, -- accepts a NodeRef string "$/..." or 64-bit hash
        moveToWorkspot = true,
        jumpToEntry = false,
        workExcludedGestures = {},      -- empty table marshals as empty DynArray
    }))

    local aiComp = r.call("NPCPuppet", "GetAIControllerComponent", npcRef)
    if aiComp then
        r.call("AIHumanComponent", "SendCommand", aiComp, cmd)
        r.release(aiComp)
    end
    r.release(cmd)
end)
```

## Arrays, weak handles and `out` parameters

### Arrays (`DynArray`, `FixedArray`, `StaticArray`, `NativeArray`)

- Native arrays decode to sequential 1-based Lua tables (`1..N`, bounded to 1024
  elements).
- Sequential Lua tables (`1..N`) and empty tables (`{}`) encode into native
  arrays. Sparse tables (`sparse_array`) and mixed integer/string key tables
  (`mixed_table_keys`) are rejected.
- Any `Ref`s returned inside an array (or nested struct) are automatically
  tracked by the owning resource and released when the resource stops or reloads.

### Weak handles (`WeakHandle<T>`)

- Reading a `WeakHandle` locks it atomically: if the target object is still
  alive, you receive a strong releasable `Ref`; if null or expired, you receive
  `nil`.
- Writing a `WeakHandle` accepts a live `Ref` of a compatible class (storing a
  weak reference without leaking) or `nil` to clear it.

### `out` parameters

- `Open77.rtti.resolve` reports `out = true` on `out` parameters.
- In `Open77.rtti.call`, trailing `out` parameters may be omitted, passed as
  `nil` placeholders, or pre-populated with an initial value (for in-out
  semantics).
- On success, `Open77.rtti.call` returns the function's primary return value
  followed by every `out` parameter value in declared order:
  `local ret, out1, out2 = Open77.rtti.call(...)`.
- On failure, `Open77.rtti.call` still returns `nil, reason`.
- `Open77.rtti.hook` refuses functions with `out` parameters
  (`unsupported_out_parameter:<name>`) to protect engine callers from
  corrupted output slots.

```lua
AddEventHandler("example:rtti:out_params", function()
    local r = Open77.rtti
    local game = assert(r.gameInstance())
    local player = assert(r.call(nil, "GetPlayer;GameInstance", nil, game))
    local targeting = assert(r.call("GameInstance", "GetTargetingSystem", nil, game))

    -- Trailing out parameters can be omitted (or passed as nil)
    local ok, pos, forward = r.call(
        "gametargetingTargetingSystem",
        "GetCrosshairData",
        targeting,
        player
    )
    if ok then
        print(("Crosshair origin: %.2f, %.2f, %.2f"):format(pos.x, pos.y, pos.z))
    end

    r.release(targeting)
    r.release(player)
    r.release(game)
end)
```

## Accessing GameInstance and game systems

`gameInstance()` provides the native context needed by game-system getters.
Feature-detect this addition with `type(Open77.rtti.gameInstance) == "function"`.
It returns opaque userdata, not a Lua table, numeric address or `IScriptable`
object. Pass it as a **function argument**; the method-instance position remains
`nil` for static getters.

```lua
AddEventHandler("example:autodrive:inspect", function()
    local r = Open77.rtti
    local game, reason = r.gameInstance()
    if not game then print(reason) return end

    local container, containerError = r.call(
        "GameInstance", "GetScriptableSystemsContainer", nil, game)
    r.release(game)
    if not container then print(containerError or "container_unavailable") return end

    local system, systemError = r.call(
        "ScriptableSystemsContainer", "Get", container, "AutoDriveSystem")
    r.release(container)
    if not system then print(systemError or "system_unavailable") return end

    local enabled, callError = r.call(
        "NativeAutodriveSystem", "GetAutodriveEnabled", system)
    r.release(system)
    if callError then print(callError) else print("Autodrive enabled:", enabled) end
end)
```

Functions returning `GameInstance` (native name `ScriptGameInstance`) also return
opaque refs. For example, `GameObject.GetGame()` can round-trip into the same
static getters. The bridge retains the value wrapper, not ownership of the game
or world. Its native instance must still match the engine's current instance
when used; otherwise the call returns `game_instance_expired`. Acquire a fresh
reference after a session/world transition instead of caching it indefinitely.

Explicit `release`, resource stop/reload cleanup and temporary hook-reference
lifetimes are identical to other RTTI refs. A `GameInstance` ref cannot be used as
an object handle or method instance, and arbitrary numbers/tables cannot forge
one. The global player getter uses its full RTTI name:
`r.call(nil, "GetPlayer;GameInstance", nil, game)`. Release the returned player
ref when finished, just like the system and container refs above.

## Hooks

```lua
AddEventHandler("example:install", function()
    local id = assert(Open77.rtti.hook(nil, "AbsF", function(ctx, value)
        return ctx.callOriginal(value) + 10
    end))
    assert(Open77.rtti.call(nil, "AbsF", nil, -3) == 13)
    assert(Open77.rtti.unhook(id))
end)
```

The handler is called as `handler(ctx, ...args)`:

- `ctx.callOriginal()` continues the chain with the arguments the hook received.
  `ctx.callOriginal(...)` continues it with the arguments given instead.
- `ctx.instance` is the instance ref for a method, `nil` for a static function.
- `ctx.name` is the function's decorated name.
- Structs, arrays, weak handles, enums, and bitfields are marshalled into hook
  arguments and return values identically to `call`.
- The handler's return value is the call's result.
- Returning **nothing** passes through: the original runs (for a function with a
  result) and its result is used, or, after a `callOriginal`, that result stands.
  For a void function with no `callOriginal` the original is skipped.
- A Lua error is logged. Before the original, it falls back to the original;
  afterwards, it preserves the original's result without repeating side effects.
  Invalid return types receive the same native fallback.

Within one resource host, hooks on a function run in registration order. The
bootstrap host and downloaded-resource host keep separate subscriptions; stopping
a resource removes only its own hooks. A call made to
the same function from inside its own hook reaches the original directly, so a
hook that calls the function it hooks does not recurse.

`ctx.callOriginal` is valid only while its hook runs and at most once per handler.
Calling it later or twice raises an error. `nil` has the same pass-through meaning
as no return value, so it cannot override a non-null handle result with null.

Hooks cover SDK `CStack` calls through `ExecuteScripted` / `ExecuteNative` on the
game thread, including `Open77.rtti.call`. Other VM entry points, engine stack
layouts, direct native calls and worker-thread calls bypass them. Registering a
hook does **not** prove that every natural game call to that function is observed.
Callbacks are synchronous, cannot yield, and use the resource's Lua execution quota.

## Values

| Game type | Lua |
| --- | --- |
| `Bool` | boolean |
| `Int8`..`Int64`, `Uint8`..`Uint32` | integer; a value outside the declared width is rejected |
| `Uint64` | integer preserving all 64 bits; high-half values appear negative in Lua |
| `Enum` | integer (on write, also accepts enum member/alias string names) |
| `BitField` | unsigned integer bitmask matching the declared width |
| `Float`, `Double` | finite number within the type's range |
| `FixedPoint` | number in meters (`bits / 131072.0`; on write, also accepts `{ bits = int32 }`) |
| `CName`, `String`, `CString` | string |
| `TweakDBID` | integer (64-bit pattern; on write, also accepts TweakDB record name string) |
| `EntityID` / `entEntityID` | integer (64-bit pattern; on write, also accepts `{ hash = int64 }`) |
| `NodeRef` / `GlobalNodeRef` / `worldGlobalNodeRef` | integer (64-bit hash; on write, also accepts NodeRef path string `"$/..."`) |
| `CRUID`, `CRUIDRef`, `CDateTime` | integer (64-bit pattern) |
| `gameItemID` / `ItemID` | table `{ id, rngSeed, uniqueCounter, structure, flags }` |
| Value structs (non-`IScriptable` `CClass`) | table of reflected fields (recursive up to depth 8) |
| `Array`, `FixedArray`, `StaticArray`, `NativeArray` | sequential 1..N Lua table (up to 1024 elements) |
| Strong handles (`Handle<IScriptable>`) | ref (userdata), or `nil` for null |
| Weak handles (`WeakHandle<IScriptable>`) | locked strong ref (userdata), or `nil` if null/expired |
| `GameInstance` / `ScriptGameInstance` | opaque ref (userdata), or `nil` for a null return |

`Pointer`, `script_ref`, `Variant`, `DataBuffer`, curves, and opaque unreflected
native structs are not converted and return `nil, "unsupported_type:<name>"`.
Embedded NUL bytes in text are rejected. New `CName` strings are registered in
the engine's name pool. Resolution can describe unsupported signatures, but calls
and hook installation reject them before invoking the engine.

## Refs

A ref represents either a pinned game object or a retained `GameInstance` value.
Object refs hold a strong reference to the object. `GameInstance` refs retain the
context wrapper and check its current native instance when used; they do not
keep a world alive.

- Refs delivered to a hook (`ctx.instance`, object arguments, nested refs inside
  struct/array arguments, and results from `ctx.callOriginal`) last only as long
  as that hook dispatch. Using one after the dispatch returns fails with
  `ref_released`. Do not keep them in your own state.
- A ref returned by `call` (including `out` parameters and refs nested inside
  structs/arrays), `new`, `get`, or `gameInstance` is retained until you
  `release` it or the owning resource stops/reloads. Garbage collection alone
  does not release it. Releasing an expired ref is harmless. Method instances
  and handle arguments are checked against the function's declared class.

```lua
AddEventHandler("example:rtti:object", function()
    local ref, reason = Open77.rtti.call(nil, "CompareBuilder::Make;", nil)
    if reason then
        print(reason)
        return
    end
    local value, methodError = Open77.rtti.call("CompareBuilder", "Get;", ref)
    Open77.rtti.release(ref)
    if methodError then print(methodError) else print(value) end
end)
```

## Errors

Bridge validation and backend failures return `nil, reason`. Invalid Lua API
argument kinds checked by Lua itself can raise an error; use `pcall` when accepting
untrusted input. `unhook` returns `false` for an unknown hook or one owned by
another resource. Common reason codes:

- `permission_denied:rtti.native`
- `game_instance_unavailable` — the engine context or its RTTI type is not available yet
- `game_instance_expired` — the stored native context no longer matches the current instance
- `expected_game_instance` — a `GameInstance` argument was not an opaque ref
- `unsupported_layout:ScriptGameInstance` — the engine layout does not match the supported SDK wrapper
- `class_not_found`, `abstract_class:<name>`, `forbidden_class:<name>`, `class_not_instantiable:<name>`, `instantiation_failed:<name>`
- `field_not_found:<name>`, `ambiguous_field:<name>`, `unknown_field:<name>`, `duplicate_field:<name>`, `property_unavailable:<name>`
- `unknown_enum_value:<name>`
- `expected_table`, `expected_array`, `expected_ref`, `expected_integer`, `expected_number`, `expected_boolean`, `expected_text`
- `sparse_array`, `mixed_table_keys`, `invalid_array_index`, `array_too_large`, `array_resize_failed`, `unsupported_table_key:<type>`
- `max_depth_exceeded`, `too_many_struct_fields`, `tweakdb_name_too_long`
- `function_not_found`, `ambiguous_function`, `argument_count:<n>`, `too_many_parameters`
- `integer_out_of_range:<type>`, `number_out_of_range:<type>`, `unsupported_type:<name>`, `unsupported_layout`
- `instance_required`, `instance_type_mismatch`, `static_instance_must_be_nil`, `ref_released`, `ref_type_mismatch`
- `resource_not_active`, `game_thread_required`, `unsupported_out_parameter:<name>`, `embedded_nul`
- `not_resolved`, `rtti_unavailable`, `native_call_failed`

## Debugging in the game

Use [autonomous agent testing](agent-testing.md) to target the correct running
client. The read-only debug bridge command `rtti.state` reports pinned references,
function sites with hooks, host subscribers, active dispatches, call/dispatch
counts, fallbacks and whether the SDK detours are installed.

```powershell
pwsh -NoProfile -File scripts/debug-bridge.ps1 -ProcessId <game-pid> -Command 'rtti.state'
```

After a resource releases its refs and removes its hooks, the corresponding
counts should return to their baseline. Detours can remain installed with zero
sites until the plugin unloads.

The platform includes the opt-in `open77_rtti_test` resource for repeatable
engine probes. Copy it to the trusted bootstrap of an isolated test installation,
start the game, and send these commands through its debug bridge:

```text
resource.start open77_rtti_test
resource.emit rtti:test:run all
rtti.state
resource.stop open77_rtti_test
rtti.state
```

The resource logs `[rtti-test] PASS`, `FAIL` and a final `DONE` line in that
client's game log. Deliberate hook errors exercise fallback behavior; use the
final failure count and lifetime counters to assess the run.
The `game` stage (included in `all`) requires a fully loaded world and exercises
GameInstance arguments, return values, hooks and system access. Use `native` or
`scripted` separately for probes that do not require world entry.

In a multiplayer test session, resource mutations go through the server's
ACL-authorized debug laboratory. Replace the player ID with the target player's
server ID; it is different from the Windows process ID:

```text
client.exec 1 return Open77.debug.command('resource.emit rtti:test:run all')
net.commands 10
rtti.state
```

A queued command is not its completion result. Read the server response journal,
the matching client log and `rtti.state`. See [privileged debug runtime](debug-runtime.md)
for the laboratory permissions and [autonomous agent testing](agent-testing.md)
for connection and world-readiness checks.
