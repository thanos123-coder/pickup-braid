function groupBy(input, select) {
  const groups = new Map();
  for (const row of input) {
    const k = select(row);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(row);
  }
  return groups;
}
function key(...fields) {
  return JSON.stringify(fields);
}
function whole(value, field, low = 0, high = 1000000) {
  ensure(
    Number.isSafeInteger(value) && value >= low && value <= high,
    field + " must be a whole number from " + low + " to " + high,
  );
  return value;
}
function indexBy(table, field, maximum = 500, minimum = 1) {
  rows(table, field, maximum, minimum);
  const map = new Map();
  for (const row of table) {
    const code = label(row[field], field);
    ensure(!map.has(code), "Duplicate " + field + " " + code);
    map.set(code, row);
  }
  return map;
}
function label(value, field) {
  ensure(
    typeof value === "string" && value.trim().length > 0 && value === value.trim() && value.length <= 150,
    field + " must be a nonblank code up to 150 characters without surrounding spaces",
  );
  return value;
}
function rows(table, name, maximum = 500, minimum = 1) {
  ensure(
    Array.isArray(table) && table.length >= minimum && table.length <= maximum,
    name + " needs " + minimum + " to " + maximum + " rows",
  );
}
function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
export const example = {
  sessions: [
    { session: "Piano", activity: "Ivo music", place: "Hall", opens: 960, closes: 960, service: 0 },
    { session: "Early", activity: "Bo art", place: "Studio", opens: 970, closes: 975, service: 0 },
    { session: "Later", activity: "Bo art", place: "Studio", opens: 980, closes: 990, service: 5 },
  ],
  adults: [{ adult: "Mina", place: "Home", ready: 930, until: 1010 }],
  journeys: [
    { from: "Home", to: "Hall", minutes: 15 },
    { from: "Home", to: "Studio", minutes: 10 },
    { from: "Hall", to: "Studio", minutes: 20 },
    { from: "Studio", to: "Hall", minutes: 15 },
  ],
};
export function analyze({ sessions, adults, journeys }) {
  indexBy(sessions, "session", 40);
  indexBy(adults, "adult", 12);
  rows(journeys, "journeys", 1000, 0);
  const activities = groupBy(sessions, (s) => label(s.activity, "activity"));
  ensure(activities.size <= 7, "Try up to seven activities at once");
  const travel = new Map();
  for (const j of journeys) {
    const pair = key(label(j.from, "from"), label(j.to, "to"));
    ensure(!travel.has(pair), "Duplicate journey " + j.from + " to " + j.to);
    whole(j.minutes, "minutes", 0, 1440);
    ensure(j.from !== j.to || j.minutes === 0, "Identical places take zero minutes");
    travel.set(pair, j.minutes);
  }
  for (const s of sessions) {
    label(s.place, "place");
    whole(s.opens, "opens", 0, 1440);
    whole(s.closes, "closes", s.opens, 1440);
    whole(s.service, "service", 0, 1440);
  }
  const current = adults.map((a) => {
    label(a.place, "place");
    whole(a.ready, "ready", 0, 1440);
    whole(a.until, "until", a.ready, 1440);
    return { place: a.place, time: a.ready, previous: "Start", initial: true };
  });
  const done = new Set(),
    path = [],
    failures = new Map();
  const startIsSession = sessions.some((s) => s.session === "Start");
  let partial = [];
  let attempts = 0,
    truncated = false,
    best;
  function search(total, finish) {
    if (!best && path.length > partial.length) partial = [...path];
    if (best && (total > best.total || (total === best.total && finish >= best.finish))) return;
    if (done.size === activities.size) {
      best = { total, finish, route: [...path] };
      return;
    }
    for (const [activity, options] of activities) {
      if (done.has(activity)) continue;
      for (const s of options)
        for (const [i, a] of adults.entries()) {
          if (attempts >= 100000) {
            truncated = true;
            return;
          }
          attempts++;
          const p = current[i],
            drive = p.place === s.place ? 0 : travel.get(key(p.place, s.place));
          const arrival = p.time + (drive ?? 0),
            pickup = Math.max(arrival, s.opens),
            end = pickup + s.service;
          const reason =
            drive === undefined
              ? "Missing directed journey"
              : pickup > s.closes
                ? "Window missed"
                : end > a.until
                  ? "Adult unavailable at finish"
                  : "";
          if (reason) {
            const id = key(a.adult, p.initial, p.place, p.previous, s.session, reason);
            const late =
              drive === undefined
                ? "Unknown"
                : reason === "Window missed"
                  ? pickup - s.closes
                  : end - a.until;
            if (!failures.has(id) || late < failures.get(id).late)
              failures.set(id, {
                adult: a.adult,
                status: "Rejected transition",
                previous: p.previous,
                ...(startIsSession ? { initial: p.initial } : {}),
                from: p.place,
                session: s.session,
                place: s.place,
                reason,
                late,
              });
            continue;
          }
          current[i] = { place: s.place, time: end, previous: s.session, initial: false };
          path.push({
            adult: a.adult,
            activity,
            session: s.session,
            from: p.place,
            place: s.place,
            depart: p.time,
            drive,
            arrival,
            wait: pickup - arrival,
            pickup,
            minutesBeforeClose: s.closes - pickup,
            end,
          });
          done.add(activity);
          search(total + drive, Math.max(finish, end));
          done.delete(activity);
          path.pop();
          current[i] = p;
          if (truncated) return;
        }
    }
  }
  search(0, 0);
  const status = best
    ? truncated
      ? "Feasible plan, search incomplete"
      : "Complete plan"
    : truncated
      ? "Search limit reached without a complete plan"
      : "No complete plan";
  const route = best ? [...best.route].sort((a, b) => a.depart - b.depart) : [];
  const bySession = new Map(sessions.map((s) => [s.session, s]));
  const limits = new Map(
    adults.map((a) => [a.adult, { finish: a.until, boundary: "Adult availability", source: a.adult }]),
  );
  // Each leg inherits the next departure limit for its own adult.
  const departureLimits = route.map(() => null);
  for (let i = route.length - 1; i >= 0; i--) {
    const leg = route[i],
      s = bySession.get(leg.session),
      bound = limits.get(leg.adult);
    const local = s.closes <= bound.finish - s.service;
    const latestPickup = Math.min(s.closes, bound.finish - s.service),
      latestDepart = latestPickup - leg.drive;
    const boundary = local ? "Pickup closes" : bound.boundary,
      source = local ? s.session : bound.source;
    departureLimits[i] = {
      adult: leg.adult,
      from: leg.from,
      session: s.session,
      plannedDepart: leg.depart,
      latestDepart,
      latestPickup,
      delayMinutes: latestDepart - leg.depart,
      boundary,
      source,
      search: status,
    };
    limits.set(leg.adult, { finish: latestDepart, boundary, source });
  }
  const partialCoverage = best
    ? []
    : [...activities.keys()].map((activity) => {
        const leg = partial.find((r) => r.activity === activity);
        return {
          activity,
          visited: Boolean(leg),
          adult: leg?.adult ?? "",
          session: leg?.session ?? "",
          pickup: leg?.pickup ?? "",
          search: status,
        };
      });
  return {
    summary: [
      {
        status,
        truncated,
        attempts,
        activities: activities.size,
        travel: best?.total ?? "Unknown",
        latest: best?.finish ?? "Unknown",
      },
    ],
    route,
    obstacles: [...failures.values()],
    departureLimits,
    partialCoverage,
  };
}
