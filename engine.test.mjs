import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("A later class avoids the five-minute conflict", () => {
  const data = structuredClone(example);
  const r = analyze(data);
  assert.equal(r.summary[0].travel, 35);
  assert.equal(r.route[1].session, "Later");
  assert.equal(r.route[1].pickup, 980);
  assert.equal(r.obstacles.find((o) => o.previous === "Piano" && o.session === "Early").late, 5);
});
test("Exactly reaching the end of a pickup window succeeds", () => {
  const data = structuredClone(example);
  data.sessions.pop();
  assert.equal(analyze(data).route.length, 0);
  data.sessions[1].closes = 980;
  assert.equal(analyze(data).route[1].pickup, 980);
});
test("The reverse route cannot substitute for a missing journey", () => {
  const data = structuredClone(example);
  data.journeys.splice(2, 1);
  const r = analyze(data);
  assert.equal(r.route.length, 0);
  assert.ok(r.obstacles.some((o) => o.reason.includes("Missing")));
});
test("A second adult can rescue the earlier session", () => {
  const data = structuredClone(example);
  data.sessions.pop();
  data.adults.push({ adult: "Paz", place: "Studio", ready: 970, until: 980 });
  const r = analyze(data);
  assert.equal(r.summary[0].travel, 15);
  assert.equal(r.route[1].adult, "Paz");
});

test("A feasible plan records pickup slack separately from rejected transitions", () => {
  const x = structuredClone(example);
  x.journeys[2].minutes = 14;
  const r = analyze(x);
  assert.deepEqual(
    r.route.map((v) => v.minutesBeforeClose),
    [0, 1],
  );
  assert.ok(r.obstacles.length && r.obstacles.every((v) => v.status === "Rejected transition"));
});

test("Waiting at Piano permits a later home departure despite zero closing margin", () => {
  assert.deepEqual(
    analyze(example).departureLimits.map((v) => [v.session, v.latestDepart, v.latestPickup, v.delayMinutes]),
    [
      ["Piano", 945, 960, 15],
      ["Later", 970, 990, 10],
    ],
  );
});
test("Collection duration and a later pickup constrain the preceding leg", () => {
  const d = structuredClone(example);
  d.adults[0].until = 990;
  d.sessions[0].closes = 980;
  const r = analyze(d).departureLimits;
  assert.deepEqual(
    r.map((v) => [v.latestDepart, v.source]),
    [
      [950, "Mina"],
      [965, "Mina"],
    ],
  );
  d.adults[0].until = 984;
  assert.deepEqual(analyze(d).departureLimits, []);
});
test("The derived home limit agrees with independently delaying the adult", () => {
  const d = structuredClone(example);
  d.sessions.splice(1, 1);
  const first = analyze(d).departureLimits[0];
  for (let t = first.latestDepart - 1; t <= first.latestDepart + 1; t++) {
    d.adults[0].ready = t;
    assert.equal(analyze(d).route.length > 0, t <= first.latestDepart);
  }
});

test("A session named Start preserves separate failures even at the initial place", () => {
  const x = structuredClone(example);
  x.sessions[0].session = "Start";
  x.sessions.pop();
  x.journeys = [x.journeys[0]];
  for (const location of ["Hall", "Home"]) {
    x.sessions[0].place = location;
    const r = analyze(x);
    assert.deepEqual(
      r.obstacles.map((t) => [t.from, t.initial]),
      [
        [location, false],
        ["Home", true],
      ],
    );
    assert.deepEqual(
      r.partialCoverage.map((r) => r.visited),
      [true, false],
    );
  }
});
test("A capped search shows all unvisited activities without claiming a complete route", () => {
  const sessions = Array.from({ length: 7 }, (_, i) => ({
    session: "S" + i,
    activity: "A" + i,
    place: i === 6 ? "Away" : "Hall",
    opens: 0,
    closes: 500,
    service: 1,
  }));
  const adults = ["P", "Q"].map((adult) => ({ adult, place: "Hall", ready: 0, until: 500 }));
  const r = analyze({ sessions, adults, journeys: [] });
  assert.ok(r.summary[0].truncated);
  assert.deepEqual(
    r.partialCoverage.filter((t) => !t.visited).map((t) => t.activity),
    ["A6"],
  );
  assert.ok(r.partialCoverage.every((t) => t.search.includes("limit")));
  assert.deepEqual(r.route, []);
  assert.deepEqual(r.departureLimits, []);
});
