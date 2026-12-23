# Messages between a site and its apps

## Where it's up to

**Matthew’s choices before a build** · Whether to trial one app first, whether to allow forwarding between apps, and whether the first version needs more than named single values. Suggested order is A, then B only if needed.

**Agreed** · Plan this separately from [page events](events-plan.md). Calculations and records belong in the apps. No messaging release is approved.

**Suggested** · Keep the page responsible for routing. A resort selection is useful to several apps without giving the page a copy of their data. Everything below is a proposal.

Today's App Builder Embed object can exchange named values with a widget inside an app. Site Builder hosts the App Builder player, a different direction. Neither the editor's project commands nor the embedded widget API supplies a site-facing player contract. Keep Edit and Replace independent.

## A · One app and its page

Start with an opt-in **Website messages** section in App Builder. The author declares public names, directions and types. Private variables stay private. Save declarations with the app. An imported app with no declarations works unchanged. Site Builder reads the checked declarations when importing or replacing an app. Bind to a particular placement, even when two copies share the same app file.

| App Builder · Resort map | Site Builder · Behaviour |
|---|---|
| **Sends** resortSelected · Text | **When** Resort map sends resortSelected |
| **Listens for** resetMap · No value | **Then** Add .selected to #resort-details |
| When a marker is chosen → Send resortSelected with its name | **When** Reset is pressed → Send resetMap to Resort map |

Both sides pick from lists. Include a test message and a visible result such as “Resort map sent Perisher”. Keep test values out of saved projects. Require an explicit route. An unconnected app works by itself.

## B · Two or more apps on one page

| When | First action | Second action |
|---|---|---|
| Resort map sends resortSelected · Text | Send **received value** to Stay calculator → chooseResort | Send **received value** to Gear calculator → chooseResort |

Offer only compatible inputs. Explain disabled choices. Dispatch in row order without promising which app finishes first. A missing receiver must not suppress another valid route. The value exists for this event only. Forwarding needs no page variable. No broadcast, shared database, stored replay or cross-page synchronisation. Let each app calculate its own results. Consider shared data separately only if passing a selection proves insufficient.

## Contract and failure cases for A and B

- Use a versioned site channel separate from editor commands. Each message identifies the connection, event id, name and optional single value. Start with no value, boolean, finite number or plain text up to 1,000 characters. Restrict names to a letter followed by letters, digits or underscores. Require unique names per direction. Validate declarations and messages on both sides. No objects, expressions, automatic conversions or executable content.
- Register only builder-managed app placements. Check the actual sending window and expected origin where meaningful. Use exact target origins when possible. Preview's sandbox and local files can have opaque origins. Never trust “null” as identity. Establish a fresh private channel per frame load with a readiness handshake and a transferred MessagePort. No user values during discovery. Close on navigation, replacement or teardown. Keep Preview's app frame scripts-only and page frame scripts-off. Do not relax sandboxing. See [MDN messaging guidance](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage).
- Treat exported same-origin frames as trusted site content. They share a security boundary. Before shipping, prove the handshake works from a folder and hosted, and assess export isolation against app storage and media. If a peer cannot be verified, disable that route, explain why and leave the app usable. Do not solve this by accepting arbitrary windows.
- Both sides confirm protocol version and matching declarations before Ready. Disable send-only controls until ready. For early incoming events, show “Calculator isn't ready. Choose the resort again.” No silent queued replay. Handle unsupported players, timeouts, reloads and stale packets without blocking the page. Recheck names and types after Replace. Keep broken routes for repair and never connect by display name alone.
- For the first relay release, reject cycles between placements at authoring time, including self-routing. Allow explicit user-initiated reset. Never turn a received message into another page trigger automatically. Limit message rates, reject repeated event ids per connection and pause a noisy route with a diagnosis. Avoid logging payloads outside an explicit local test.
- **Fallback.** Give every app a title and a short purpose or alternative in the page. If communication fails, keep manual inputs available. If scripting fails, show the alternative. Shared links still exclude apps. Test editable ZIP, Preview, hosted and local export. Link support would need a separate decision about packaging and trust.

**Proof before release.** A: one real app sends a named choice and receives Reset once. B: two different recipients and two copies of one app receive exactly the intended value. Test wrong window, stale connection, unexpected type, malformed payload, renamed port, slow load, reload, deleted receiver, replacement, cycle and flood. Verify the other app keeps working. Match Preview and exported outcomes without exposing editor commands. No new communication permission for typed frames or external widgets.

**Starting points** · Compare App Builder’s `src/core/embed-bridge.js` with `src/app-player.js` and the player. Check Site Builder’s `src/core/apps.js`, app-field, Preview and export. Verify both builders and event-core together. No implementation or tests yet.
