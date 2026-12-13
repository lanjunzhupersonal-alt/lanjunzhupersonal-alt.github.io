// Model coordinates: x runs south on Fifth Avenue, y east to Madison.
// The odometer measures forward travel, independently of compass direction.
const block = 90,
  madison = 156,
  radius = 14;
export const metresPerUnit = 0.68;
const streetName = (x) => 'E ' + (90 - Math.round(x / block)) + ' St';
const point = (x, y, heading = 0, road = '5th Ave') => ({ x, y, heading, road });
export function createDrive() {
  const state = {};
  function reset() {
    Object.assign(state, {
      pose: point(-40, 0),
      odometer: 0,
      remaining: 0,
      steps: [],
      stop: null,
      arrived: false,
    });
  }
  reset();
  function plan(target) {
    const steps = [];
    let cursor = state.pose;
    function append(next, extra = {}) {
      const length = Math.hypot(next.x - cursor.x, next.y - cursor.y);
      if (length > 1e-7) steps.push({ from: cursor, to: next, length, ...extra });
      cursor = next;
    }
    // When re-routing on the loop, finish the current approach to Fifth Avenue.
    if (cursor.y !== 0 || cursor.heading !== 0) {
      for (const step of state.steps) {
        append(step.to, { turn: step.turn, onto: step.onto });
        if (step.to.y === 0 && step.to.heading === 0) break;
      }
    }
    if (target.x < cursor.x) {
      const next = block * Math.ceil((cursor.x + radius + 3) / block);
      const previous = block * Math.floor((target.x - radius - 3) / block);
      const corners = [
        [next, 0, streetName(next)],
        [next, madison, 'Madison Ave'],
        [previous, madison, streetName(previous)],
        [previous, 0, '5th Ave'],
      ];
      corners.forEach(([x, y, onto], i) => {
        const a = (i * Math.PI) / 2;
        const start = point(
          x - Math.round(Math.cos(a)) * radius,
          y - Math.round(Math.sin(a)) * radius,
          a,
          cursor.road,
        );
        append(start);
        // Sample the quarter circle by arc length for continuous steering.
        const cx = start.x - Math.sin(a) * radius,
          cy = start.y + Math.cos(a) * radius;
        for (let j = 1; j <= 18; j++) {
          const angle = a + (j * Math.PI) / 36;
          const end = point(
            cx + radius * Math.sin(angle),
            cy - radius * Math.cos(angle),
            angle,
            j < 9 ? start.road : onto,
          );
          if (j === 18) {
            end.x = Math.round(end.x);
            end.y = Math.round(end.y);
            end.heading %= Math.PI * 2;
          }
          append(end, { turn: true, onto });
        }
      });
    }
    append(point(target.x, 0));
    state.steps = steps;
    state.stop = target;
    state.remaining = steps.reduce((n, s) => n + s.length, 0);
    state.arrived = steps.length === 0;
  }
  function advance(distance) {
    if (!state.stop) {
      state.odometer += distance;
      state.pose.x += distance;
      if (state.pose.x >= 500) state.pose.x -= 540;
      return;
    }
    let delta = Math.min(state.remaining, distance);
    state.odometer += delta;
    state.remaining -= delta;
    while (state.steps.length && delta > 0) {
      const step = state.steps[0];
      if (delta >= step.length - 1e-7) {
        delta -= step.length;
        state.pose = step.to;
        state.steps.shift();
      } else {
        const a = state.pose,
          b = step.to,
          k = delta / step.length;
        const angle = b.heading < a.heading ? b.heading + 2 * Math.PI : b.heading;
        state.pose = point(
          a.x + (b.x - a.x) * k,
          a.y + (b.y - a.y) * k,
          a.heading + (angle - a.heading) * k,
          a.road,
        );
        step.length -= delta;
        break;
      }
    }
    if (!state.steps.length) {
      state.arrived = true;
      state.remaining = 0;
    }
  }
  return Object.assign(state, { advance, plan, reset });
}
