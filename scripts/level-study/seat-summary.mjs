import assert from "node:assert/strict";

// Descriptive seat check. Remove the mean for the entrant's speed rank
// within each bootstrap resample. Keep all contests from a room together.
function seatCheck(details) {
  const seats = [0, 1, 2, 3, 4, 5];
  const rooms = Object.values(Object.groupBy(details, (r) => r.id[0])).map((rows) => {
    for (const row of rows)
      for (const i of seats) {
        assert.equal(row.seats[i].a.wpm, row.seats[i].b.wpm);
        assert.equal(row.seats[i].a.wpm, rows[0].seats[i].a.wpm);
      }
    const order = seats.toSorted((i, j) => rows[0].seats[i].a.wpm - rows[0].seats[j].a.wpm);
    return seats.map((i) => ({
      rank: order.indexOf(i),
      wpm: rows[0].seats[i].a.wpm,
      beats: rows.reduce((n, r) => n + r.seats[i].b.beats - r.seats[i].a.beats, 0) / rows.length,
      finish:
        rows.reduce(
          (n, r) => n + Number(r.seats[i].b.completed) - Number(r.seats[i].a.completed),
          0,
        ) / rows.length,
    }));
  });
  function estimate(list, field) {
    const total = seats.map(() => 0);
    for (const room of list) for (const seat of room) total[seat.rank] += seat[field] / list.length;
    return seats.map(
      (i) => list.reduce((n, room) => n + room[i][field] - total[room[i].rank], 0) / list.length,
    );
  }
  let seed = 0x3210dcba;
  const mean = (k, i) => rooms.reduce((n, x) => n + x[i][k], 0) / rooms.length;
  const stats = seats.map((i) => ({ wpm: mean("wpm", i), rank: mean("rank", i) + 1 }));
  for (const field of ["finish", "beats"]) {
    const values = estimate(rooms, field);
    const draws = Array.from({ length: 2500 }, () =>
      estimate(
        rooms.map(() => {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
          return rooms[Math.floor((seed / 2 ** 32) * rooms.length)];
        }),
        field,
      ),
    );
    for (const i of seats) {
      const dist = draws.map((v) => v[i]).sort((a, b) => a - b);
      stats[i][field] = [values[i], dist[62], dist[2437]];
    }
  }
  return stats;
}
export function seatSummary(challenge, standard) {
  const compare = (a, b) =>
    challenge.map((r, j) => ({
      id: r.id,
      seats: r.seats.map((s, i) => ({
        a: a(s, standard[j].seats[i]),
        b: b(s, standard[j].seats[i]),
      })),
    }));
  const zero = (s) => ({ wpm: s.a.wpm, beats: 0, completed: false });
  const gain = seatCheck(challenge),
    before = seatCheck(compare(zero, (s) => s.a)),
    after = seatCheck(compare(zero, (s) => s.b)),
    ordinary = seatCheck(compare(zero, (s, t) => t.b)),
    effect = seatCheck(
      compare(
        (s, t) => t.b,
        (s) => s.b,
      ),
    );
  return { gain, before, after, ordinary, effect };
}
