// Separate input/physics time from the cost of presenting a frame.
// Resolution changes only after sustained pressure, never on one late frame.
export function motionBudget(mobile, small) {
  const target = 1000 / 30;
  const budgets = small ? [310000, 230000, 165000] : [520000, 385000, 265000];
  let deadline = 0, last = -Infinity, level = 0, slow = 0, steady = 0;
  return {
    ready(now) {
      if (!mobile) return true;
      if (now < deadline - 1) return false;
      // Follow the screen clock at 60/90/120 Hz. Never replay missed frames.
      deadline = (now - deadline > target * .5 ? now : deadline) + target;
      return true;
    },
    pixels(now, high) {
      if (!mobile) return Infinity;
      const dt = now - last;
      last = now;
      if (dt <= 0 || dt > 250) {
        slow = steady = 0;
      } else if (dt > 43) {
        steady = 0;
        if (++slow >= 5) {
          level = Math.min(level + 1, budgets.length - 1);
          slow = 0;
        }
      } else {
        slow = Math.max(0, slow - .5);
        if (++steady >= 100) {
          level = Math.max(0, level - 1);
          steady = 0;
        }
      }
      return budgets[level] * (high ? 1.4 : 1);
    },
  };
}
