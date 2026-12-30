const SPEED = 0.22;
const BURST_SPEED = 0.46;
const LINKS = 4;
const LINK_GAP = 19;
const LANE_GAP = 10;
const RING_GAP = 9;
const EDGE = 10;
const PAD_RADIUS = 1.8;
const VIA_RADIUS = 3.4;

function lanes(reach) {
  return Array.from({ length: reach * 2 + 1 }, (unused, index) => index - reach);
}

function trace(side, points, { hasPad = true, hasVia = false } = {}) {
  const lengths = [0];
  points.slice(1).forEach(([x, y], index) => {
    const [fromX, fromY] = points[index];
    lengths.push(lengths[index] + Math.hypot(x - fromX, y - fromY));
  });
  return { side, points, lengths, total: lengths[lengths.length - 1], hasPad, hasVia };
}

function sideTraces({ width, core }, ring) {
  return [-1, 1].flatMap(sign =>
    lanes(4).map(lane => {
      const depth = Math.abs(lane);
      const y = core.y + lane * LANE_GAP;
      const turn = core.x + sign * (ring.radius + 9 + depth * 4);
      const step = depth && (depth - 0.4) * 17;
      const outerY = y + Math.sign(lane) * step;
      return trace(sign < 0 ? "left" : "right", [
        [sign < 0 ? -EDGE : width + EDGE, outerY],
        [turn + sign * step, outerY],
        [turn, y],
        [core.x + sign * ring.reach(lane), y]
      ]);
    })
  );
}

function topTraces({ core }, ring) {
  return lanes(3).map(lane => {
    const depth = Math.abs(lane);
    const x = core.x + lane * LANE_GAP;
    const turn = core.y - ring.radius - 6 - depth * 4;
    const step = depth && (depth - 0.3) * 24;
    const outerX = x + Math.sign(lane) * step;
    return trace("top", [
      [outerX, -EDGE],
      [outerX, turn - step],
      [x, turn],
      [x, core.y - ring.reach(lane)]
    ]);
  });
}

function bottomTraces({ height, viewport, core }, ring) {
  const fan = Math.max(core.y + 330, viewport - 240);
  const spread = Math.min(29, Math.max(8, (viewport - fan - 106) / 4.6));
  return lanes(5).map(lane => {
    const depth = Math.abs(lane);
    const sign = Math.sign(lane);
    const x = core.x + lane * LANE_GAP;
    const turn = fan + (5 - depth) * 12;
    const step = depth && (depth - 0.4) * spread;
    const outerX = x + sign * step;
    const knee = turn + step;
    const bend = Math.max(knee + 20, viewport + 26 + (4 - depth) * 22);
    const shift = sign * (depth === 2 ? 26 : -26);
    const start =
      depth % 2
        ? [[outerX, Math.max(knee + 8, viewport - 78 - depth * 5)]]
        : [
            [outerX + shift, Math.max(bend + 60, height - 96 + depth * 9)],
            [outerX + shift, bend + Math.abs(shift)],
            [outerX, bend]
          ];
    const end = [
      [outerX, knee],
      [x, turn],
      [x, core.y + ring.reach(lane)]
    ];
    return trace("bottom", [...start, ...end], { hasVia: true });
  });
}

function marginTraces({ width, viewport }) {
  return [-1, 1].flatMap(sign =>
    [0, 1, 2].map(row => {
      const y = viewport + 36 + row * 58;
      const edge = sign < 0 ? -EDGE : width + EDGE;
      const inner = edge - sign * (34 + (row % 2) * 14);
      const points = [
        [inner - sign * 12, y + 12],
        [inner, y],
        [edge, y]
      ];
      return trace("", points, { hasPad: false, hasVia: true });
    })
  );
}

function buildTraces(area) {
  const radius = area.core.radius + RING_GAP;
  const ring = { radius, reach: lane => Math.sqrt(radius ** 2 - (lane * LANE_GAP) ** 2) };
  return [
    ...sideTraces(area, ring),
    ...topTraces(area, ring),
    ...bottomTraces(area, ring),
    ...marginTraces(area)
  ];
}

function round(value) {
  return Math.round(value * 10) / 10;
}

function circle(x, y, radius) {
  return `M${round(x - radius)} ${round(y)}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0`;
}

function wire({ points }) {
  return `M${points.map(point => point.map(round).join(" ")).join("L")}`;
}

function pad({ points }) {
  return circle(...points[points.length - 1], PAD_RADIUS);
}

function via({ points: [[x, y], [nextX, nextY]] }) {
  const reach = VIA_RADIUS / Math.hypot(x - nextX, y - nextY);
  return circle(x + (x - nextX) * reach, y + (y - nextY) * reach, VIA_RADIUS);
}

function describe(traces) {
  return {
    wires: traces.map(wire).join(""),
    pads: traces.filter(trace => trace.hasPad).map(pad).join(""),
    vias: traces.filter(trace => trace.hasVia).map(via).join("")
  };
}

function position([x, y], angle) {
  return `translate(${x / 10}rem, ${y / 10}rem) rotate(${angle}rad)`;
}

function travelFrames({ points, lengths }, start, speed) {
  const last = points.length - 1;
  const frame = (index, angle, isVisible) => ({
    time: start + lengths[index] / speed,
    transform: position(points[index], angle),
    isVisible
  });
  return points.slice(1).flatMap((to, index) => {
    const from = points[index];
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]).toFixed(4);
    return [
      ...(index === 0 ? [frame(0, angle, false)] : []),
      frame(index, angle, true),
      frame(index + 1, angle, true),
      ...(index + 1 === last ? [frame(last, angle, false)] : [])
    ];
  });
}

function planRoute(traces, { speed = SPEED, wait = 0, rest = () => 0 } = {}) {
  const tail = (LINKS * LINK_GAP) / speed;
  let duration = wait;
  const frames = traces.flatMap(trace => {
    const start = duration;
    duration += trace.total / speed + tail + rest();
    return travelFrames(trace, start, speed);
  });
  return { frames, speed, duration };
}

function linkFrames({ frames, speed, duration }, link) {
  const opacity = (1 - link / LINKS) ** 1.4;
  const lag = (link * LINK_GAP) / speed;
  return {
    offset: frames.map(({ time }) => (time + lag) / duration),
    opacity: frames.map(({ isVisible }) => (isVisible ? opacity : 0)),
    transform: frames.map(({ transform }) => transform)
  };
}

export default { BURST_SPEED, LINKS, buildTraces, describe, planRoute, linkFrames };
