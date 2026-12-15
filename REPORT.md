# Pickup Braid

Household logistics · Product report · Version 0.2.0 · 15 December 2026

**Test which combinations of siblings’ after-school activities allow the household’s available adults to make every pickup.**

## Who would open it

Mina is testing two after-school clubs. The first ends at minute 960 and the second closes at 975. The trip takes 20 minutes, so one adult starting with the first club misses by five. A later session may preserve both activities.

## Check the latest departure

A pickup row shows zero minutes before closing, yet the adult arrives 15 minutes early and could leave home later. Conversely, a long opening at the first club may hide a tight second pickup. Pickup Braid shows local waits and closing margins without telling an adult how late each departure can be while preserving the whole route.

A backward pass now calculates departure margins that preserve every later pickup on the selected route.

Select `departureLimits` in **Results**. Read latestDepart for each leg of the selected pickup route. The boundary and source columns show which closing time or adult availability sets the limit. Delay allowances can overlap.

**Worked example** — Mina can leave home at minute 945, fifteen minutes later than planned, and leave Hall by 970 for Later.

## Research and comparison

* [Google OR-Tools routing with time windows](https://developers.google.com/optimization/routing/vrptw) — The example distinguishes a location’s permitted time window from the narrower feasible interval on the selected route. A useful pickup margin must incorporate the stops that follow.

* [Google Maps Route Optimization time windows](https://developers.google.com/maps/documentation/route-optimization/concepts/time-windows) — A visit window constrains the start of service. The visit may run past it but still has to fit operating hours. The application likewise distinguishes the pickup cutoff from the adult’s final availability.

* [Holmes Middle School after-school program](https://holmesms.fcps.edu/activities/after-school-program/after-school-program-expectations) — This program describes sign-out and prompt collection at the end of activities. The act of collecting can take time beyond the drive to the school.

A routing engine can expose feasible arrival windows. Working backward from the selected stops would give Pickup Braid users an actionable departure time for each leg.

## Design and verification for version 0.2

Give each adult the latest departure and pickup, the available delay and the constraint setting the limit for each leg.

Walk each adult’s chosen stops in reverse. The latest pickup is the earlier of closing and the latest permitted finish minus service time. Subtract the incoming drive to obtain the previous departure limit and propagate it backward. Keep the chosen order, adult and session fixed. This is linear in route length after grouping.

**Check this case** — Mina may leave home at 945 for Piano at 960, fifteen minutes later than planned. The next drive takes 20 minutes, so leaving Hall by 970 still reaches Later at 990. If Mina must finish by 990 and collection takes five minutes, the Hall departure limit tightens to 965.

Delay margins share the same spare time. They cannot be added across a route. An incomplete search describes only the feasible route found, if any.

**Implementation limits** — The order, travel times and chosen adults remain fixed. A truncated search only describes the complete route it found, if any.

## Follow-up review

When no complete pickup plan is found, the most complete route visited by the search identifies covered activities and missing pickups.

Check partialCoverage for visited set to false, then inspect obstacles for missing journeys or timing constraints. The search column signals a capped search.

**Regression case** — Six reachable activities and one unreachable activity hit the search limit. The seventh stays unvisited and the complete route and departure limits stay empty.

A partial route is one example. A capped search may still have missed a complete route, and a different partial route can leave different activities out.

## Alternate example · The direct road reopens

Cut Hall to Studio travel to 14 minutes. Mina reaches Early at minute 974, one minute before closing, and finishes 11 minutes earlier.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `route` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Obstacles describe rejected routes. Check the chosen pickups for minutes before closing, especially when a delay could remove the only workable connection.

## Why build a separate tool

Compare alternate activity sessions with person-specific starting points, pickup windows and entered travel times to show a feasible assignment or the conflicting pair.

Try that task with [AsavaAsava/SchoolPool](https://github.com/AsavaAsava/SchoolPool) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`school pickup carpool stars:>=1000`](https://github.com/search?type=repositories&q=school+pickup+carpool+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`school pickup carpool in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=school+pickup+carpool+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 2 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`sessions`** — Give each option a unique session, activity code identifying child and club, place, opens and closes in whole minutes from midnight, and service minutes spent collecting. Choose one session per activity for one day.

* **`adults`** — Enter unique adult, starting place, first available minute ready and final available minute until.

* **`journeys`** — Use from and to place codes and nonnegative whole minutes per directed trip. Identical places take zero. Missing trips are unavailable.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Explore orders, session options and adult assignments for up to seven activities and 100,000 search states. Travel from each adult’s last location, wait until opening and begin by closing. Finish by the adult’s limit. Minimize total travel, then latest finish. Record failed transitions with the preceding stop and reason. Disclose any search cutoff.

## What to do with the result

Check proposed collections and journeys in route, then use obstacles to inspect failed transitions if no full plan emerged. Confirm the assumptions with each adult before testing a later session.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`sessions`** — `session` (string), `activity` (string), `place` (string), `opens` (number), `closes` (number), `service` (number)

* **`adults`** — `adult` (string), `place` (string), `ready` (number), `until` (number)

* **`journeys`** — `from` (string), `to` (string), `minutes` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 1 → 1 rows. `status`, `truncated`, `attempts`, `activities`, `travel`, `latest`.

* **`route`** · 2 → 2 rows. `adult`, `activity`, `session`, `from`, `place`, `depart`, `drive`, `arrival`, `wait`, `pickup`, `minutesBeforeClose`, `end`.

* **`obstacles`** · 3 → 2 rows. `adult`, `status`, `previous`, `from`, `session`, `place`, `reason`, `late`.

* **`departureLimits`** · 2 → 2 rows. `adult`, `from`, `session`, `plannedDepart`, `latestDepart`, `latestPickup`, `delayMinutes`, `boundary`, `source`, `search`.

* **`partialCoverage`** · 0 → 0 rows. Empty in both examples.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

No return journey or unexpected delay is assumed. The household must confirm every pickup arrangement. A truncated search cannot prove impossibility.

## Acceptance cases

With zero service time, 960 plus 20 misses 975 by five. A close of 980 allows arrival exactly on time. A reverse trip alone is insufficient.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* A later class avoids the five-minute conflict
* Exactly reaching the end of a pickup window succeeds
* The reverse route cannot substitute for a missing journey
* A second adult can rescue the earlier session
* A feasible plan records pickup slack separately from rejected transitions
* Waiting at Piano permits a later home departure despite zero closing margin
* Collection duration and a later pickup constrain the preceding leg
* The derived home limit agrees with independently delaying the adult
* A session named Start preserves separate failures even at the initial place
* A capped search shows all unvisited activities without claiming a complete route

## Pilot before broader release

Replay a known club day and compare proposed arrivals with actual times. Count unworkable combinations caught before registration.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
