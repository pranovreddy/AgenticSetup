/**
 * SVG-renderer-safe Lottie for MappingScene.
 * Avoids gradients, trim paths, and other features that break lottie-web SVG.
 */
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const W = 1000;
const H = 560;
const FR = 60;
const OP = 180;

const AI = [0.145, 0.388, 0.922]; // #2563EB
const LOB = [
  [0.118, 0.227, 0.541],
  [0.145, 0.388, 0.922],
  [0.376, 0.647, 0.98],
];
const WHITE = [1, 1, 1];
const MUTED = [0.9, 0.91, 0.93];
const BG = [0.953, 0.961, 0.98];
const BORDER = [0.88, 0.89, 0.91];

function fl(c, o = 100) {
  return { ty: "fl", nm: "Fill", c: { a: 0, k: c }, o: { a: 0, k: o }, r: 1 };
}

function st(c, w = 1.5, o = 100, dash) {
  const s = {
    ty: "st",
    nm: "Stroke",
    c: { a: 0, k: c },
    o: { a: 0, k: o },
    w: { a: 0, k: w },
    lc: 2,
    lj: 2,
    ml: 4,
    bm: 0,
  };
  if (dash) {
    s.d = [
      { n: "d", nm: "dash", v: { a: 0, k: dash.d } },
      { n: "g", nm: "gap", v: { a: 0, k: dash.g } },
      {
        n: "o",
        nm: "offset",
        v: {
          a: 1,
          k: [
            {
              t: 0,
              s: [0],
              e: [-120],
              i: { x: [1], y: [1] },
              o: { x: [0], y: [0] },
            },
            { t: OP },
          ],
        },
      },
    ];
  }
  return s;
}

function rc(w, h, r = 0) {
  return {
    ty: "rc",
    d: 1,
    s: { a: 0, k: [w, h] },
    p: { a: 0, k: [0, 0] },
    r: { a: 0, k: r },
  };
}

function el(w, h) {
  return {
    ty: "el",
    d: 1,
    s: { a: 0, k: [w, h] },
    p: { a: 0, k: [0, 0] },
  };
}

function tr(p = [0, 0], extra = {}) {
  return {
    ty: "tr",
    p: { a: 0, k: p },
    a: { a: 0, k: extra.a ?? [0, 0] },
    s: extra.s ?? { a: 0, k: [100, 100] },
    r: extra.r ?? { a: 0, k: 0 },
    o: { a: 0, k: extra.o ?? 100 },
    sk: { a: 0, k: 0 },
    sa: { a: 0, k: 0 },
  };
}

function gr(name, items, p = [0, 0], extra = {}) {
  return { ty: "gr", nm: name, it: [...items, tr(p, extra)] };
}

function shapeLayer(name, shapes, pos, opts = {}) {
  return {
    ddd: 0,
    ind: opts.ind ?? 1,
    ty: 4,
    nm: name,
    sr: 1,
    ks: {
      o: opts.o ?? { a: 0, k: 100 },
      r: opts.r ?? { a: 0, k: 0 },
      p: opts.p ?? { a: 0, k: [...pos, 0] },
      a: { a: 0, k: [0, 0, 0] },
      s: opts.s ?? { a: 0, k: [100, 100, 100] },
    },
    ao: 0,
    shapes,
    ip: 0,
    op: OP,
    st: 0,
    bm: 0,
  };
}

function loopOp(lo, hi, period = 90, delay = 0) {
  const mid = delay + period / 2;
  const end = delay + period;
  return {
    a: 1,
    k: [
      {
        t: delay,
        s: [lo],
        e: [hi],
        i: { x: [0.667], y: [1] },
        o: { x: [0.333], y: [0] },
      },
      {
        t: mid,
        s: [hi],
        e: [lo],
        i: { x: [0.667], y: [1] },
        o: { x: [0.333], y: [0] },
      },
      { t: end, s: [lo] },
    ],
  };
}

function loopScale(lo, hi, period = 96, delay = 0) {
  const mid = delay + period / 2;
  const end = delay + period;
  return {
    a: 1,
    k: [
      {
        t: delay,
        s: [lo, 100],
        e: [hi, 100],
        i: { x: [0.667], y: [1] },
        o: { x: [0.333], y: [0] },
      },
      {
        t: mid,
        s: [hi, 100],
        e: [lo, 100],
        i: { x: [0.667], y: [1] },
        o: { x: [0.333], y: [0] },
      },
      { t: end, s: [lo, 100] },
    ],
  };
}

function spin(to = 360) {
  return {
    a: 1,
    k: [
      {
        t: 0,
        s: [0],
        e: [to],
        i: { x: [1], y: [1] },
        o: { x: [0], y: [0] },
      },
      { t: OP, s: [to] },
    ],
  };
}

function pathLine(points) {
  // open polyline with zero tangents (SVG-safe)
  return {
    ty: "sh",
    nm: "Path",
    d: 1,
    ks: {
      a: 0,
      k: {
        i: points.map(() => [0, 0]),
        o: points.map(() => [0, 0]),
        v: points,
        c: false,
      },
    },
  };
}

function particle(name, waypoints, color, delay, size, ind) {
  const dur = 70;
  const keys = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const t0 = delay + Math.round((i / (waypoints.length - 1)) * dur);
    const t1 = delay + Math.round(((i + 1) / (waypoints.length - 1)) * dur);
    keys.push({
      t: t0,
      s: [...waypoints[i], 0],
      e: [...waypoints[i + 1], 0],
      i: { x: 0.667, y: 1 },
      o: { x: 0.333, y: 0 },
    });
    if (i === waypoints.length - 2) {
      keys.push({ t: t1, s: [...waypoints[i + 1], 0] });
    }
  }
  // second cycle for seamless loop within OP
  const delay2 = delay + 90;
  if (delay2 + dur < OP) {
    for (let i = 0; i < waypoints.length - 1; i++) {
      const t0 = delay2 + Math.round((i / (waypoints.length - 1)) * dur);
      const t1 = delay2 + Math.round(((i + 1) / (waypoints.length - 1)) * dur);
      keys.push({
        t: t0,
        s: [...waypoints[i], 0],
        e: [...waypoints[i + 1], 0],
        i: { x: 0.667, y: 1 },
        o: { x: 0.333, y: 0 },
      });
      if (i === waypoints.length - 2) {
        keys.push({ t: t1, s: [...waypoints[i + 1], 0] });
      }
    }
  }

  return shapeLayer(
    name,
    [gr("Dot", [el(size, size), fl(color)])],
    waypoints[0],
    {
      ind,
      p: { a: 1, k: keys },
      o: {
        a: 1,
        k: [
          { t: 0, s: [0] },
          {
            t: delay,
            s: [0],
            e: [100],
            i: { x: [1], y: [1] },
            o: { x: [0], y: [0] },
          },
          {
            t: delay + 4,
            s: [100],
            e: [100],
            i: { x: [1], y: [1] },
            o: { x: [0], y: [0] },
          },
          {
            t: delay + dur - 6,
            s: [100],
            e: [0],
            i: { x: [1], y: [1] },
            o: { x: [0], y: [0] },
          },
          { t: delay + dur, s: [0] },
          {
            t: delay2,
            s: [0],
            e: [100],
            i: { x: [1], y: [1] },
            o: { x: [0], y: [0] },
          },
          {
            t: delay2 + 4,
            s: [100],
            e: [100],
            i: { x: [1], y: [1] },
            o: { x: [0], y: [0] },
          },
          {
            t: delay2 + dur - 6,
            s: [100],
            e: [0],
            i: { x: [1], y: [1] },
            o: { x: [0], y: [0] },
          },
          { t: delay2 + dur, s: [0] },
        ],
      },
    },
  );
}

const layers = [];

// Background
layers.push(
  shapeLayer("Background", [gr("Bg", [rc(W, H, 0), fl(BG)])], [W / 2, H / 2]),
);

// Soft center halo (solid, low opacity — no gradient)
layers.push(
  shapeLayer(
    "Halo",
    [gr("H", [el(340, 340), fl(AI, 10)])],
    [500, 250],
    { o: loopOp(40, 80, 120) },
  ),
);

// Dot grid
{
  const dots = [];
  for (let y = 40; y < H; y += 48) {
    for (let x = 40; x < W; x += 48) {
      dots.push(gr("d", [el(2, 2), fl(AI, 14)], [x - W / 2, y - H / 2]));
    }
  }
  layers.push(shapeLayer("Grid", dots, [W / 2, H / 2]));
}

// Inbound paths (polyline approx of curves)
const inYs = [130, 185, 235, 290];
inYs.forEach((y, i) => {
  const pts = [
    [210 - 500, y - 250],
    [320 - 500, y - 250],
    [410 - 500, 210 + (y - 210) * 0.4 - 250],
    [0, 210 - 250],
  ];
  layers.push(
    shapeLayer(
      `InPath${i}`,
      [gr("P", [pathLine(pts), st(AI, 1.5, 40, { d: 5, g: 7 })])],
      [500, 250],
    ),
  );
});

const outYs = [95, 210, 325];
outYs.forEach((y, i) => {
  const pts = [
    [0, 210 - 250],
    [600 - 500, 210 + (y - 210) * 0.3 - 250],
    [700 - 500, y - 250],
    [790 - 500, y - 250],
  ];
  layers.push(
    shapeLayer(
      `OutPath${i}`,
      [gr("P", [pathLine(pts), st(LOB[i], 1.5, 50, { d: 5, g: 7 })])],
      [500, 250],
    ),
  );
});

// Particles
inYs.forEach((y, i) => {
  const pts = [
    [210, y],
    [320, y],
    [410, 210 + (y - 210) * 0.4],
    [500, 210],
  ];
  layers.push(particle(`InA${i}`, pts, AI, i * 10, 7, 1));
  layers.push(particle(`InB${i}`, pts, AI, 45 + i * 10, 4, 1));
});
outYs.forEach((y, i) => {
  const pts = [
    [500, 210],
    [600, 210 + (y - 210) * 0.3],
    [700, y],
    [790, y],
  ];
  layers.push(particle(`OutA${i}`, pts, LOB[i], 8 + i * 12, 8, 1));
  layers.push(particle(`OutB${i}`, pts, LOB[i], 50 + i * 12, 5, 1));
});

// Source card
{
  const bars = [];
  for (let i = 0; i < 4; i++) {
    const y = -24 + i * 22;
    bars.push(gr(`track${i}`, [rc(160, 10, 5), fl(MUTED)], [0, y]));
    bars.push(
      gr(`bar${i}`, [rc(160, 10, 5), fl(AI, 75)], [-80, y], {
        a: [-80, 0],
        s: loopScale(45, 100, 96, i * 8),
      }),
    );
  }
  layers.push(
    shapeLayer(
      "Source",
      [
        gr("Card", [rc(208, 220, 16), fl(WHITE), st(BORDER, 1)], [0, 0]),
        gr("IconBg", [rc(40, 40, 12), fl(AI, 16)], [-64, -78]),
        gr("Icon", [el(16, 16), fl(AI)], [-64, -78]),
        ...bars,
        gr("SweepTrack", [rc(160, 4, 2), fl(MUTED)], [0, 72]),
      ],
      [140, 250],
    ),
  );
  layers.push(
    shapeLayer("Sweep", [gr("S", [rc(48, 4, 2), fl(AI, 85)])], [80, 322], {
      p: {
        a: 1,
        k: [
          {
            t: 0,
            s: [80, 322, 0],
            e: [200, 322, 0],
            i: { x: 1, y: 1 },
            o: { x: 0, y: 0 },
          },
          {
            t: 84,
            s: [200, 322, 0],
            e: [80, 322, 0],
            i: { x: 1, y: 1 },
            o: { x: 0, y: 0 },
          },
          { t: 85, s: [80, 322, 0] },
        ],
      },
    }),
  );
}

// Engine rings + core
layers.push(
  shapeLayer(
    "RingOuter",
    [
      gr("Ring", [el(280, 280), st(AI, 1.25, 22)]),
      gr("Tick", [el(6, 6), fl(AI, 60)], [0, -140]),
    ],
    [500, 230],
    { r: spin(360) },
  ),
);
layers.push(
  shapeLayer(
    "RingInner",
    [gr("Ring", [el(200, 200), st(AI, 1.4, 30, { d: 6, g: 8 })])],
    [500, 230],
    { r: spin(-360) },
  ),
);
layers.push(
  shapeLayer(
    "Pulse",
    [gr("P", [el(130, 130), fl(AI, 18)])],
    [500, 230],
    {
      s: {
        a: 1,
        k: [
          {
            t: 0,
            s: [100, 100, 100],
            e: [112, 112, 100],
            i: { x: [0.667], y: [1] },
            o: { x: [0.333], y: [0] },
          },
          {
            t: 72,
            s: [112, 112, 100],
            e: [100, 100, 100],
            i: { x: [0.667], y: [1] },
            o: { x: [0.333], y: [0] },
          },
          { t: 144, s: [100, 100, 100] },
        ],
      },
      o: loopOp(50, 100, 144),
    },
  ),
);
layers.push(
  shapeLayer(
    "Core",
    [
      gr("Disc", [el(112, 112), fl(WHITE), st(AI, 1.5, 45)]),
      ...[0, 60, 120, 180, 240, 300].map((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        return gr(
          `Petal${i}`,
          [el(16, 26), fl(AI, 88 - i * 5)],
          [Math.sin(rad) * 22, -Math.cos(rad) * 22],
          { r: { a: 0, k: deg } },
        );
      }),
    ],
    [500, 230],
    { r: spin(360) },
  ),
);

// Scan band (solid rect, no gradient)
layers.push(
  shapeLayer(
    "Scan",
    [gr("Band", [rc(100, 28, 0), fl(AI, 22)])],
    [500, 200],
    {
      p: {
        a: 1,
        k: [
          {
            t: 0,
            s: [500, 190, 0],
            e: [500, 270, 0],
            i: { x: 0.667, y: 1 },
            o: { x: 0.333, y: 0 },
          },
          {
            t: 60,
            s: [500, 270, 0],
            e: [500, 190, 0],
            i: { x: 0.667, y: 1 },
            o: { x: 0.333, y: 0 },
          },
          { t: 120, s: [500, 190, 0] },
        ],
      },
    },
  ),
);

// LOB cards
outYs.forEach((y, i) => {
  layers.push(
    shapeLayer(
      `LOB${i}`,
      [
        gr("Card", [rc(224, 72, 12), fl(WHITE), st(BORDER, 1)]),
        gr("IconBg", [rc(36, 36, 8), fl(LOB[i], 18)], [-78, -4]),
        gr("Icon", [rc(14, 14, 3), fl(LOB[i])], [-78, -4]),
        gr("Track", [rc(176, 6, 3), fl(MUTED)], [8, 22]),
        gr("Bar", [rc(176, 6, 3), fl(LOB[i])], [8 - 88, 22], {
          a: [-88, 0],
          s: loopScale(40, 100, 108, i * 12),
        }),
      ],
      [860, y],
      { o: loopOp(60, 100, 120, i * 10) },
    ),
  );
});

// Progress
layers.push(
  shapeLayer(
    "ProgressTrack",
    [gr("T", [rc(900, 6, 3), fl(MUTED)])],
    [500, 520],
  ),
);
layers.push(
  shapeLayer(
    "ProgressFill",
    [gr("F", [rc(900, 6, 3), fl(AI)])],
    [50, 520],
    {
      // scale from left: position at left edge, anchor left
      p: { a: 0, k: [50, 520, 0] },
      s: {
        a: 1,
        k: [
          {
            t: 0,
            s: [2, 100, 100],
            e: [100, 100, 100],
            i: { x: [0.4], y: [1] },
            o: { x: [0.2], y: [0] },
          },
          { t: OP - 1, s: [100, 100, 100] },
        ],
      },
    },
  ),
);
// Fix progress fill anchor via shape-level transform instead
layers[layers.length - 1] = shapeLayer(
  "ProgressFill",
  [
    gr("F", [rc(900, 6, 3), fl(AI)], [-450, 0], {
      a: [-450, 0],
      s: {
        a: 1,
        k: [
          {
            t: 0,
            s: [2, 100],
            e: [100, 100],
            i: { x: [0.4], y: [1] },
            o: { x: [0.2], y: [0] },
          },
          { t: OP - 1, s: [100, 100] },
        ],
      },
    }),
  ],
  [500, 520],
);

// Status ping
layers.push(
  shapeLayer(
    "Ping",
    [gr("P", [el(8, 8), fl(AI)])],
    [48, 36],
    {
      s: {
        a: 1,
        k: [
          {
            t: 0,
            s: [100, 100, 100],
            e: [150, 150, 100],
            i: { x: [0.667], y: [1] },
            o: { x: [0.333], y: [0] },
          },
          {
            t: 45,
            s: [150, 150, 100],
            e: [100, 100, 100],
            i: { x: [0.667], y: [1] },
            o: { x: [0.333], y: [0] },
          },
          { t: 90, s: [100, 100, 100] },
        ],
      },
      o: loopOp(55, 100, 90),
    },
  ),
);

// Re-index: first layer = topmost
const ordered = layers.reverse().map((l, i) => ({ ...l, ind: i + 1 }));

const lottie = {
  v: "5.5.7",
  fr: FR,
  ip: 0,
  op: OP,
  w: W,
  h: H,
  nm: "Mapping Scene SVG",
  ddd: 0,
  assets: [],
  layers: ordered,
};

const out = join(__dirname, "..", "exports", "mapping-scene.lottie.json");
writeFileSync(out, JSON.stringify(lottie));
console.log(`Wrote ${out}`);
console.log(
  `${ordered.length} layers · ${W}x${H} · ${OP / FR}s · ${(JSON.stringify(lottie).length / 1024).toFixed(1)} KB`,
);
