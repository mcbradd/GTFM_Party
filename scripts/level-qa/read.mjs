// The player only reads their displayed string and their own command history.
// No coordinates or hidden simulator state enter this controller.
export function reader({ at, other = false, cross = false, top = false, seat = 0, extra = [] }) {
  const q = seat ? qa.guest : qa;
  let hold = 0,
    direction = 0,
    word,
    due = 0,
    lastJump = -100,
    lastAction = -100,
    climbs = 0,
    inClimb = false;
  let pulse = 0,
    switching,
    chosenSide,
    descending = false;
  const send = (mask = 0, word) => ({ mask, word });
  q.reader = {
    at,
    decide(goal, t) {
      if (goal.startsWith("You finished")) return send();
      if (word) {
        if (t < due) return send(256);
        const result = send(0, word);
        word = undefined;
        lastAction = t;
        return result;
      }
      if (/Finish typing|Checking word/.test(goal)) return send();
      const n = goal.match(/([←→]) (\d+)/);
      const arrow = n?.[1] === "←" ? 1 : n ? 2 : 0;
      const distance = n ? +n[2] : 0;
      if (goal.includes("Climbing")) {
        if (hold && !inClimb) climbs++;
        inClimb = true;
        return send(hold);
      }
      inClimb = false;
      if (goal.includes("Landing")) return send(hold);
      if (goal.includes("pier")) {
        const first = !chosenSide && arrow && climbs === 0;
        if (first) chosenSide = arrow;
        if ((first && other) || (cross && climbs === 1 && !switching))
          switching = { target: chosenSide === 1 ? 2 : 1 };
        if (switching && !switching.done) {
          if (arrow === switching.target && !goal.includes("Hold")) switching.seen = true;
          if (!switching.seen || distance > 25) return send(switching.target);
          switching.done = true;
          direction = 0;
          lastAction = t;
          return send();
        }
        if (goal.includes("Stop at mark")) {
          if (t < pulse) return send(direction);
          if (t - lastAction < 12) return send();
          if (!direction && distance < 26) {
            direction = arrow;
            pulse = t + Math.max(1, Math.round(distance / 2.33));
            return send(direction);
          }
          if (direction && distance <= 25) {
            direction = 0;
            lastAction = t;
            return send();
          }
          direction = arrow;
          return send(direction);
        }
        if (goal.includes("Stop")) {
          direction = 0;
          return send();
        }
        if (goal.includes("Release")) {
          hold = 0;
          return send();
        }
        if (goal.includes("Hold ↑ Chalk")) {
          hold = 4;
          return send(4);
        }
        return send();
      }
      hold = direction = 0;
      const trying = goal.match(/Try (equip [^·]+)/);
      if (trying) {
        if (top && !descending) {
          // A deliberate upper route demonstrates the return path for someone
          // who continued climbing before seeking their third credit.
          if (t - lastJump >= 75) {
            lastJump = t;
            return send(4);
          }
          if (climbs && t >= top) descending = true;
          return send();
        }
        word = extra.shift() ?? trying[1].trim();
        due = t + Math.round(14.4 * word.length);
        return send(256);
      }
      if (goal.includes("Tap ↓")) return send(8);
      if (goal.includes("Release") || goal.includes("Stop")) return send();
      if (goal.includes("Walk with")) return send(goal.includes("←") ? 1 : 2);
      if (goal.includes("↑ Jump")) {
        if (t - lastJump > 16) {
          lastJump = t;
          return send(4);
        }
        return send();
      }
      if (n && distance > 23) return send(arrow);
      return send();
    },
  };
}
