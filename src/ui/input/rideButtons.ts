// Coalesce multiple physical sources before finding edges. Between two
// simulation samples retain at most one release and one new press.
export function rideButton() {
  let held = false,
    sent = false,
    press = false,
    release = false;
  return {
    change(down: boolean) {
      if (down === held) return;
      held = down;
      if (down) press = true;
      else if (sent) release = true;
    },
    sample() {
      if (sent && release) {
        release = false;
        sent = false;
        return false;
      }
      sent = held || press;
      press = false;
      return sent;
    },
    clear() {
      held = sent = press = release = false;
    },
  };
}
