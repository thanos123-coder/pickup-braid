# Pickup Braid

Test which combinations of siblings’ after-school activities allow the household’s available adults to make every pickup.

Mina is testing two after-school clubs. The first ends at minute 960 and the second closes at 975. The trip takes 20 minutes, so one adult starting with the first club misses by five. A later session may preserve both activities.

## Check the latest departure

A backward pass now calculates departure margins that preserve every later pickup on the selected route. Mina can leave home at minute 945, fifteen minutes later than planned, and leave Hall by 970 for Later.

When no complete pickup plan is found, the most complete route visited by the search identifies covered activities and missing pickups.

![Pickup Braid offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `departureLimits` in Results. Read latestDepart for each leg of the selected pickup route. The boundary and source columns show which closing time or adult availability sets the limit. Delay allowances can overlap.

Check partialCoverage for visited set to false, then inspect obstacles for missing journeys or timing constraints. The search column signals a capped search.

The order, travel times and chosen adults remain fixed. A truncated search only describes the complete route it found, if any. A partial route is one example. A capped search may still have missed a complete route, and a different partial route can leave different activities out.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The direct road reopens** — Cut Hall to Studio travel to 14 minutes. Mina reaches Early at minute 974, one minute before closing, and finishes 11 minutes earlier.

Choose **Compare examples** to load the second case and inspect `route`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Obstacles describe rejected routes. Check the chosen pickups for minutes before closing, especially when a delay could remove the only workable connection.

## Input reference

- **`sessions`** · Give each option a unique session, activity code identifying child and club, place, opens and closes in whole minutes from midnight, and service minutes spent collecting. Choose one session per activity for one day.
  
  Headers — `session`, `activity`, `place`, `opens`, `closes`, `service`
- **`adults`** · Enter unique adult, starting place, first available minute ready and final available minute until.
  
  Headers — `adult`, `place`, `ready`, `until`
- **`journeys`** · Use from and to place codes and nonnegative whole minutes per directed trip. Identical places take zero. Missing trips are unavailable.
  
  Headers — `from`, `to`, `minutes`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 1 sample rows
- `route` · 2 sample rows
- `obstacles` · 3 sample rows
- `departureLimits` · 2 sample rows
- `partialCoverage` · 0 sample rows

First row of `departureLimits` from the included example

```json
{
  "adult": "Mina",
  "from": "Home",
  "session": "Piano",
  "plannedDepart": 930,
  "latestDepart": 945,
  "latestPickup": 960,
  "delayMinutes": 15,
  "boundary": "Pickup closes",
  "source": "Piano",
  "search": "Complete plan"
}
```

Check proposed collections and journeys in route, then use obstacles to inspect failed transitions if no full plan emerged. Confirm the assumptions with each adult before testing a later session.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv departureLimits
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace sessions=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `pickup-braid --demo`. Remove it with `npm uninstall --global pickup-braid`.

## Method and limits

Explore orders, session options and adult assignments for up to seven activities and 100,000 search states. Travel from each adult’s last location, wait until opening and begin by closing. Finish by the adult’s limit. Minimize total travel, then latest finish. Record failed transitions with the preceding stop and reason. Disclose any search cutoff.

No return journey or unexpected delay is assumed. The household must confirm every pickup arrangement. A truncated search cannot prove impossibility.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
