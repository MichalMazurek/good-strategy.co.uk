(function () {
  "use strict";

  var canvas = document.getElementById("architecture-canvas");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var phaseLabelEl = document.getElementById("arch-phase-label");
  var phaseDotEl = document.getElementById("arch-phase-dot");
  var inspectorEl = document.getElementById("arch-inspector");
  var metricsEl = document.getElementById("arch-metrics");
  var playToggleBtn = document.getElementById("arch-play-toggle");
  var modeButtons = Array.prototype.slice.call(
    document.querySelectorAll("[data-arch-mode]")
  );

  var DEFAULT_HINT =
    "Hover or focus a node to trace routes \u00b7 Click to untangle or pulse";

  var COLORS = {
    bg: "#FFFFFF",
    grid: "#E2E1DA",
    regMark: "#C7C9C8",
    paper: "#F6F3EB",
    frameFill: "#E8EFF2",
    ink: "#0F1E29",
    inkMuted: "#465661",
    inkSubtle: "#7F8E98",
    rule: "#D6D4CC",
    primary: "#064F6E",
    primaryDark: "#12354E",
    legacy: "#A64B38",
  };

  var LAYERS = [
    { id: 0, code: "01", title: "INGEST", shortTitle: "INGEST" },
    { id: 1, code: "02", title: "CORE DOMAIN", shortTitle: "CORE" },
    { id: 2, code: "03", title: "SERVICES", shortTitle: "SERVICES" },
    { id: 3, code: "04", title: "DATA", shortTitle: "DATA" },
  ];

  // 16 system nodes organized into 4 architectural layers.
  // kx, ky define deterministic off-center positions inside the entangled knot.
  var NODES = [
    // Col 0: Ingest (3)
    { id: 0, name: "API Gateway", layer: 0, row: 0, shape: "square", kx: -0.46, ky: -0.34, phase: 0.4 },
    { id: 1, name: "Webhook Ingress", layer: 0, row: 1, shape: "circle", kx: 0.28, ky: 0.44, phase: 1.7 },
    { id: 2, name: "Auth Guard", layer: 0, row: 2, shape: "core", kx: -0.18, ky: 0.56, phase: 2.9 },

    // Col 1: Core Domain (5)
    { id: 3, name: "Order Engine", layer: 1, row: 0, shape: "core", kx: 0.34, ky: -0.48, phase: 0.9 },
    { id: 4, name: "Policy Rules", layer: 1, row: 1, shape: "square", kx: -0.58, ky: 0.16, phase: 2.1 },
    { id: 5, name: "Ledger Core", layer: 1, row: 2, shape: "core", kx: 0.05, ky: -0.06, phase: 3.6 },
    { id: 6, name: "State Machine", layer: 1, row: 3, shape: "square", kx: 0.52, ky: 0.18, phase: 4.3 },
    { id: 7, name: "Event Bus", layer: 1, row: 4, shape: "circle", kx: -0.26, ky: -0.58, phase: 5.1 },

    // Col 2: Services (4)
    { id: 8, name: "Billing Worker", layer: 2, row: 0, shape: "square", kx: -0.08, ky: 0.31, phase: 1.2 },
    { id: 9, name: "Sync Service", layer: 2, row: 1, shape: "circle", kx: 0.62, ky: -0.18, phase: 2.6 },
    { id: 10, name: "Audit Trail", layer: 2, row: 2, shape: "square", kx: -0.38, ky: -0.12, phase: 3.9 },
    { id: 11, name: "Search Index", layer: 2, row: 3, shape: "circle", kx: 0.16, ky: 0.62, phase: 5.4 },

    // Col 3: Data (4)
    { id: 12, name: "Primary Store", layer: 3, row: 0, shape: "core", kx: 0.44, ky: 0.48, phase: 0.6 },
    { id: 13, name: "Read Replica", layer: 3, row: 1, shape: "circle", kx: -0.54, ky: -0.42, phase: 2.3 },
    { id: 14, name: "Event Log", layer: 3, row: 2, shape: "square", kx: -0.06, ky: -0.36, phase: 4.1 },
    { id: 15, name: "Metrics Sink", layer: 3, row: 3, shape: "circle", kx: 0.24, ky: 0.12, phase: 5.8 },
  ];

  // Clean directed left-to-right architectural edges (zero cycles)
  var CLEAN_EDGES = [
    // Ingest -> Core Domain
    { from: 0, to: 3, arcA: -0.65, arcB: 0.48, lane: 0 },
    { from: 0, to: 4, arcA: 0.55, arcB: -0.58, lane: 1 },
    { from: 1, to: 3, arcA: -0.45, arcB: -0.62, lane: 2 },
    { from: 1, to: 7, arcA: 0.68, arcB: 0.42, lane: 0 },
    { from: 2, to: 4, arcA: -0.52, arcB: 0.64, lane: 1 },
    { from: 2, to: 5, arcA: 0.48, arcB: -0.46, lane: 2 },

    // Core Domain -> Services
    { from: 3, to: 8, arcA: -0.58, arcB: 0.52, lane: 0 },
    { from: 3, to: 9, arcA: 0.64, arcB: -0.44, lane: 1 },
    { from: 4, to: 8, arcA: -0.42, arcB: -0.65, lane: 2 },
    { from: 4, to: 10, arcA: 0.52, arcB: 0.48, lane: 0 },
    { from: 5, to: 8, arcA: -0.62, arcB: 0.36, lane: 1 },
    { from: 5, to: 10, arcA: 0.46, arcB: -0.54, lane: 2 },
    { from: 6, to: 9, arcA: -0.48, arcB: 0.62, lane: 0 },
    { from: 6, to: 11, arcA: 0.58, arcB: -0.38, lane: 1 },
    { from: 7, to: 10, arcA: -0.55, arcB: -0.48, lane: 2 },
    { from: 7, to: 11, arcA: 0.66, arcB: 0.52, lane: 0 },

    // Services -> Data
    { from: 8, to: 12, arcA: -0.46, arcB: 0.56, lane: 0 },
    { from: 8, to: 14, arcA: 0.62, arcB: -0.42, lane: 1 },
    { from: 9, to: 12, arcA: -0.54, arcB: -0.46, lane: 2 },
    { from: 9, to: 13, arcA: 0.44, arcB: 0.58, lane: 0 },
    { from: 10, to: 14, arcA: -0.52, arcB: 0.44, lane: 1 },
    { from: 11, to: 13, arcA: 0.56, arcB: -0.52, lane: 2 },
    { from: 11, to: 15, arcA: -0.44, arcB: 0.64, lane: 0 },
  ];

  // Legacy cyclic, reverse, and cross-layer coupling edges (present when entangled)
  var LEGACY_EDGES = [
    { from: 12, to: 0, arcA: -0.85, arcB: 0.72 },
    { from: 14, to: 3, arcA: 0.78, arcB: -0.68 },
    { from: 9, to: 1, arcA: -0.62, arcB: -0.74 },
    { from: 13, to: 5, arcA: 0.74, arcB: 0.58 },
    { from: 15, to: 2, arcA: -0.88, arcB: 0.64 },
    { from: 8, to: 5, arcA: 0.68, arcB: -0.56 },
    { from: 10, to: 0, arcA: -0.72, arcB: -0.64 },
    { from: 11, to: 4, arcA: 0.82, arcB: 0.66 },
    { from: 5, to: 1, arcA: -0.58, arcB: 0.72 },
    { from: 6, to: 3, arcA: 0.76, arcB: -0.52 },
    { from: 3, to: 7, arcA: -0.66, arcB: -0.62 },
    { from: 12, to: 4, arcA: 0.92, arcB: -0.74 },
    { from: 13, to: 8, arcA: -0.64, arcB: 0.68 },
    { from: 15, to: 9, arcA: 0.56, arcB: -0.72 },
    { from: 7, to: 0, arcA: -0.78, arcB: 0.54 },
    { from: 14, to: 10, arcA: 0.62, arcB: 0.68 },
    { from: 4, to: 1, arcA: -0.54, arcB: -0.66 },
    { from: 9, to: 5, arcA: 0.74, arcB: -0.48 },
    { from: 12, to: 6, arcA: -0.68, arcB: 0.82 },
    { from: 11, to: 2, arcA: 0.86, arcB: -0.62 },
  ];

  // Build adjacency lookups for hover tracing & cascade flow
  var nodeOutEdges = NODES.map(function () {
    return [];
  });
  var nodeCleanDegree = NODES.map(function () {
    return 0;
  });
  CLEAN_EDGES.forEach(function (e, idx) {
    nodeOutEdges[e.from].push(idx);
    nodeCleanDegree[e.from] += 1;
    nodeCleanDegree[e.to] += 1;
  });

  var motionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  var prefersReducedMotion = !!(motionQuery && motionQuery.matches);

  var state = {
    width: 960,
    height: 360,
    dpr: 1,
    mode: prefersReducedMotion ? "built" : "auto",
    paused: prefersReducedMotion,
    autoCyclePos: 0.04, // Start cleanly in Act 1
    untangleAmt: prefersReducedMotion ? 1 : 0,
    buildAmt: prefersReducedMotion ? 1 : 0,
    flowAmt: prefersReducedMotion ? 1 : 0,
    sweepProgress: prefersReducedMotion ? 1.2 : -0.15,
    knotFadeAmt: 0,
    untangleTimer: 0,
    time: 0,
    lastFrame: 0,
    visible: true,
    rafId: 0,
    hoverNode: -1,
    lockedNode: -1,
    pointerX: -9999,
    pointerY: -9999,
    pointerActive: false,
    packets: [],
    ripples: [],
    packetCooldown: 0,
    lastPhaseKey: "",
    lastMetricsText: "",
    lastInspectorText: DEFAULT_HINT,
  };

  var CYCLE_DURATION = 16.0; // seconds for full 4-act loop

  // Pre-allocated node positions & layout geometry
  var nodePositions = NODES.map(function () {
    return { x: 0, y: 0, tx: 0, ty: 0, cx: 0, cy: 0 };
  });

  var layerBoxes = LAYERS.map(function () {
    return { x: 0, y: 0, w: 0, h: 0 };
  });

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    var t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeInOutCubic(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function computeLayoutGeometry() {
    var w = state.width;
    var h = state.height;
    var isCompact = w < 520;

    var padX = isCompact ? 24 : Math.max(36, w * 0.055);
    var topPad = isCompact ? 46 : 56;
    var bottomPad = isCompact ? 24 : 30;
    var usableW = w - padX * 2;
    var usableH = h - topPad - bottomPad;

    var colCounts = [3, 5, 4, 4];
    var colXs = [];
    for (var c = 0; c < 4; c++) {
      colXs.push(padX + (usableW * (c + 0.5)) / 4);
    }

    var boxW = Math.min(isCompact ? 68 : 138, usableW / 4 - (isCompact ? 10 : 18));
    var boxTop = topPad - 22;
    var boxH = usableH + 34;

    for (var l = 0; l < 4; l++) {
      layerBoxes[l].x = colXs[l] - boxW / 2;
      layerBoxes[l].y = boxTop;
      layerBoxes[l].w = boxW;
      layerBoxes[l].h = boxH;
    }

    // Target clean positions
    for (var i = 0; i < NODES.length; i++) {
      var n = NODES[i];
      var count = colCounts[n.layer];
      var rowFrac = count === 1 ? 0.5 : (n.row + 0.5) / count;
      nodePositions[i].cx = colXs[n.layer];
      nodePositions[i].cy = topPad + usableH * rowFrac;

      // Tangled knot positions centered around (w/2, h/2)
      var knotRadiusX = Math.min(w * 0.27, 230);
      var knotRadiusY = Math.min(h * 0.34, 128);
      nodePositions[i].tx = w * 0.5 + n.kx * knotRadiusX;
      nodePositions[i].ty = h * 0.52 + n.ky * knotRadiusY;
    }
  }

  function updateNodePositions(dt) {
    var w = state.width;
    var isCompact = w < 560;
    var tension = 1 - state.untangleAmt;

    for (var i = 0; i < NODES.length; i++) {
      var n = NODES[i];
      var pos = nodePositions[i];

      // Column stagger during untangle so architecture unfolds left-to-right
      var colDelay = n.layer * 0.12;
      var localUntangle = clamp((state.untangleAmt - colDelay) / (1 - 0.36), 0, 1);
      var eased = easeInOutCubic(localUntangle);

      var baseX = lerp(pos.tx, pos.cx, eased);
      var baseY = lerp(pos.ty, pos.cy, eased);

      // Subtle organic jitter while tangled
      if (tension > 0.01 && !prefersReducedMotion) {
        var jitterAmp = (isCompact ? 2.2 : 3.4) * tension;
        baseX += Math.sin(state.time * 2.1 + n.phase) * jitterAmp;
        baseY += Math.cos(state.time * 1.7 + n.phase * 1.3) * jitterAmp;
      }

      // Gentle cursor repulsion in entangled state
      if (state.pointerActive && tension > 0.25 && !prefersReducedMotion) {
        var dx = baseX - state.pointerX;
        var dy = baseY - state.pointerY;
        var distSq = dx * dx + dy * dy;
        var radius = 95;
        if (distSq > 1 && distSq < radius * radius) {
          var dist = Math.sqrt(distSq);
          var force = ((radius - dist) / radius) * 18 * tension;
          baseX += (dx / dist) * force;
          baseY += (dy / dist) * force;
        }
      }

      // Smooth positional damping
      var smooth = dt > 0 ? 1 - Math.exp(-14 * dt) : 1;
      if (pos.x === 0 && pos.y === 0) {
        pos.x = baseX;
        pos.y = baseY;
      } else {
        pos.x = lerp(pos.x, baseX, smooth);
        pos.y = lerp(pos.y, baseY, smooth);
      }
    }
  }

  // Sample N points along a cubic Bezier
  var SAMPLES = 22;
  function sampleCubicBezier(x0, y0, cx1, cy1, cx2, cy2, x1, y1, out) {
    for (var i = 0; i <= SAMPLES; i++) {
      var t = i / SAMPLES;
      var mt = 1 - t;
      var mt2 = mt * mt;
      var t2 = t * t;
      var px =
        mt2 * mt * x0 + 3 * mt2 * t * cx1 + 3 * mt * t2 * cx2 + t2 * t * x1;
      var py =
        mt2 * mt * y0 + 3 * mt2 * t * cy1 + 3 * mt * t2 * cy2 + t2 * t * y1;
      out[i * 2] = px;
      out[i * 2 + 1] = py;
    }
  }

  // Build and sample a clean 45-degree chamfered orthogonal route between two points
  function sampleChamferedRoute(x0, y0, x1, y1, laneOffset, out) {
    var dx = x1 - x0;
    var dy = y1 - y0;
    var midX = x0 + dx * (0.46 + laneOffset * 0.07);
    var chamfer = Math.min(12, Math.abs(dy) * 0.42, Math.abs(dx) * 0.22);

    var pts;
    if (Math.abs(dy) < 2) {
      pts = [
        [x0, y0],
        [x1, y1],
      ];
    } else {
      var dirY = dy > 0 ? 1 : -1;
      pts = [
        [x0, y0],
        [midX - chamfer, y0],
        [midX, y0 + dirY * chamfer],
        [midX, y1 - dirY * chamfer],
        [midX + chamfer, y1],
        [x1, y1],
      ];
    }

    // Compute cumulative arc length
    var cum = [0];
    var total = 0;
    for (var i = 1; i < pts.length; i++) {
      var segLen = Math.hypot(
        pts[i][0] - pts[i - 1][0],
        pts[i][1] - pts[i - 1][1]
      );
      total += segLen;
      cum.push(total);
    }

    for (var s = 0; s <= SAMPLES; s++) {
      var target = (s / SAMPLES) * total;
      var seg = 0;
      while (seg < cum.length - 2 && cum[seg + 1] < target) {
        seg++;
      }
      var segStart = cum[seg];
      var segEnd = cum[seg + 1];
      var segT = segEnd > segStart ? (target - segStart) / (segEnd - segStart) : 0;
      out[s * 2] = lerp(pts[seg][0], pts[seg + 1][0], segT);
      out[s * 2 + 1] = lerp(pts[seg][1], pts[seg + 1][1], segT);
    }
  }

  // Reusable flat typed arrays for morphing edge geometry
  var bezierBuf = new Float32Array((SAMPLES + 1) * 2);
  var orthoBuf = new Float32Array((SAMPLES + 1) * 2);
  var morphedEdges = CLEAN_EDGES.map(function () {
    return new Float32Array((SAMPLES + 1) * 2);
  });

  function computeCleanEdgeGeometry() {
    var h = state.height;
    var w = state.width;
    var curveAmp = Math.min(w, h) * 0.34;
    var morphT = easeInOutCubic(smoothstep(0.18, 0.96, state.untangleAmt));

    for (var i = 0; i < CLEAN_EDGES.length; i++) {
      var e = CLEAN_EDGES[i];
      var p0 = nodePositions[e.from];
      var p1 = nodePositions[e.to];

      var dx = p1.x - p0.x;
      var dy = p1.y - p0.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;

      var chaosity = 1 - morphT;
      var cx1 = lerp(p0.x, p1.x, 0.33) + nx * e.arcA * curveAmp * chaosity;
      var cy1 = lerp(p0.y, p1.y, 0.33) + ny * e.arcA * curveAmp * chaosity;
      var cx2 = lerp(p0.x, p1.x, 0.67) + nx * e.arcB * curveAmp * chaosity;
      var cy2 = lerp(p0.y, p1.y, 0.67) + ny * e.arcB * curveAmp * chaosity;

      sampleCubicBezier(p0.x, p0.y, cx1, cy1, cx2, cy2, p1.x, p1.y, bezierBuf);
      sampleChamferedRoute(p0.x, p0.y, p1.x, p1.y, e.lane - 1, orthoBuf);

      var out = morphedEdges[i];
      for (var k = 0; k < out.length; k++) {
        out[k] = lerp(bezierBuf[k], orthoBuf[k], morphT);
      }
    }
  }

  function pointAlongEdge(edgeIdx, t) {
    var buf = morphedEdges[edgeIdx];
    var scaled = clamp(t, 0, 1) * SAMPLES;
    var idx = Math.floor(scaled);
    var frac = scaled - idx;
    if (idx >= SAMPLES) {
      return { x: buf[SAMPLES * 2], y: buf[SAMPLES * 2 + 1] };
    }
    return {
      x: lerp(buf[idx * 2], buf[(idx + 1) * 2], frac),
      y: lerp(buf[idx * 2 + 1], buf[(idx + 1) * 2 + 1], frac),
    };
  }

  function spawnPacket(edgeIdx, speedScale) {
    if (state.packets.length > 48) return;
    state.packets.push({
      edgeIdx: edgeIdx,
      t: 0,
      speed: (0.72 + Math.random() * 0.25) * (speedScale || 1),
    });
  }

  function triggerIngestBurst() {
    for (var i = 0; i < 3; i++) {
      var outs = nodeOutEdges[i];
      if (outs.length) {
        var edgeIdx = outs[Math.floor(Math.random() * outs.length)];
        spawnPacket(edgeIdx, 1.15);
      }
    }
  }

  function updateSimulation(dt) {
    state.time += dt;

    if (state.mode === "auto") {
      state.autoCyclePos = (state.autoCyclePos + dt / CYCLE_DURATION) % 1;
      var c = state.autoCyclePos;
      var targetUntangle;
      var targetBuild;
      var targetFlow;
      var targetSweep;

      if (c < 0.22) {
        // Act 1: Entangled Legacy
        targetUntangle = 0;
        targetBuild = 0;
        targetFlow = 0;
        targetSweep = -0.12;
        state.knotFadeAmt = 0;
      } else if (c < 0.5) {
        // Act 2: Untangling
        var u = (c - 0.22) / 0.28;
        targetUntangle = easeInOutCubic(u);
        targetSweep = lerp(-0.08, 1.12, u);
        targetBuild = smoothstep(0.68, 1.0, u) * 0.25;
        targetFlow = 0;
        state.knotFadeAmt = 0;
      } else if (c < 0.72) {
        // Act 3: Building Architecture
        var b = (c - 0.5) / 0.22;
        targetUntangle = 1;
        targetSweep = 1.2;
        targetBuild = lerp(0.25, 1, easeInOutCubic(b));
        targetFlow = smoothstep(0.6, 1.0, b) * 0.45;
        state.knotFadeAmt = 0;
      } else if (c < 0.94) {
        // Act 4: Production Flow
        var f = (c - 0.72) / 0.22;
        targetUntangle = 1;
        targetSweep = 1.2;
        targetBuild = 1;
        targetFlow = lerp(0.45, 1, smoothstep(0, 0.2, f));
        state.knotFadeAmt = 0;
      } else {
        // Smooth transition back to Act 1
        var r = (c - 0.94) / 0.06;
        var re = easeInOutCubic(r);
        targetUntangle = 1 - re;
        targetBuild = 1 - smoothstep(0, 0.5, r);
        targetFlow = 1 - smoothstep(0, 0.35, r);
        targetSweep = -0.12;
        state.knotFadeAmt = re;
      }

      var autoRate = 1 - Math.exp(-8 * dt);
      state.untangleAmt = lerp(state.untangleAmt, targetUntangle, autoRate);
      state.buildAmt = lerp(state.buildAmt, targetBuild, autoRate);
      state.flowAmt = lerp(state.flowAmt, targetFlow, autoRate);
      state.sweepProgress =
        Math.abs(targetSweep - state.sweepProgress) > 0.5
          ? targetSweep
          : lerp(state.sweepProgress, targetSweep, autoRate);
    } else if (state.mode === "tangled") {
      var rateT = 1 - Math.exp(-5.5 * dt);
      state.untangleAmt = lerp(state.untangleAmt, 0, rateT);
      state.buildAmt = lerp(state.buildAmt, 0, rateT * 1.4);
      state.flowAmt = lerp(state.flowAmt, 0, rateT * 2);
      state.sweepProgress = -0.12;
    } else if (state.mode === "untangle") {
      state.untangleTimer += dt;
      var uProg = clamp(state.untangleTimer / 4.2, 0, 1);
      state.untangleAmt = easeInOutCubic(clamp(uProg / 0.65, 0, 1));
      state.sweepProgress = lerp(-0.08, 1.15, clamp(uProg / 0.65, 0, 1));
      state.buildAmt = smoothstep(0.45, 0.88, uProg);
      state.flowAmt = smoothstep(0.72, 1.0, uProg);

      if (uProg >= 1) {
        setActiveMode("built", true);
      }
    } else if (state.mode === "built") {
      var rateB = 1 - Math.exp(-5.5 * dt);
      state.untangleAmt = lerp(state.untangleAmt, 1, rateB);
      state.buildAmt = lerp(state.buildAmt, 1, rateB * 0.9);
      state.flowAmt = lerp(state.flowAmt, 1, rateB * 0.85);
      state.sweepProgress = 1.2;
    }

    updateNodePositions(dt);
    computeCleanEdgeGeometry();

    // Update live data packets when flow is active
    if (state.flowAmt > 0.35 && !prefersReducedMotion) {
      state.packetCooldown -= dt;
      if (state.packetCooldown <= 0) {
        var ingestNode = Math.floor(Math.random() * 3);
        var outs = nodeOutEdges[ingestNode];
        if (outs.length) {
          spawnPacket(outs[Math.floor(Math.random() * outs.length)], 1);
        }
        state.packetCooldown = 0.42 + Math.random() * 0.38;
      }
    } else if (state.flowAmt < 0.1) {
      state.packets.length = 0;
    }

    for (var p = state.packets.length - 1; p >= 0; p--) {
      var pkt = state.packets[p];
      pkt.t += pkt.speed * dt;
      if (pkt.t >= 1) {
        var arrivedEdge = CLEAN_EDGES[pkt.edgeIdx];
        var destNode = arrivedEdge.to;
        var destPos = nodePositions[destNode];

        // Spawn crisp architectural arrival ripple
        if (state.ripples.length < 24) {
          state.ripples.push({
            x: destPos.x,
            y: destPos.y,
            age: 0,
            maxAge: 0.55,
          });
        }

        // Propagate downstream cleanly
        var nextEdges = nodeOutEdges[destNode];
        if (nextEdges.length && state.flowAmt > 0.35) {
          var nextIdx = nextEdges[Math.floor(Math.random() * nextEdges.length)];
          spawnPacket(nextIdx, pkt.speed);
        }
        state.packets.splice(p, 1);
      }
    }

    for (var rp = state.ripples.length - 1; rp >= 0; rp--) {
      state.ripples[rp].age += dt;
      if (state.ripples[rp].age >= state.ripples[rp].maxAge) {
        state.ripples.splice(rp, 1);
      }
    }

    updateStatusReadout();
  }

  function updateStatusReadout() {
    var key;
    var text;
    var dotColor;
    var metricsText;

    if (state.untangleAmt < 0.12) {
      key = "legacy";
      text = "01 / Legacy coupling";
      dotColor = COLORS.legacy;
      metricsText = LEGACY_EDGES.length + " cycles \u00b7 " + NODES.length + " nodes";
    } else if (state.untangleAmt < 0.96) {
      key = "untangle";
      text = "02 / Untangling";
      dotColor = COLORS.primary;
      metricsText = LAYERS.length + " bounded layers";
    } else if (state.buildAmt < 0.92) {
      key = "compose";
      text = "03 / Composing";
      dotColor = COLORS.primary;
      metricsText = "0 cycles \u00b7 " + CLEAN_EDGES.length + " routes";
    } else {
      key = "flow";
      text = "04 / Production flow";
      dotColor = COLORS.primary;
      metricsText = "0 cycles \u00b7 " + CLEAN_EDGES.length + " routes";
    }

    if (key !== state.lastPhaseKey) {
      state.lastPhaseKey = key;
      if (phaseLabelEl) phaseLabelEl.textContent = text;
      if (phaseDotEl) phaseDotEl.style.backgroundColor = dotColor;
    }

    if (metricsEl && metricsText !== state.lastMetricsText) {
      state.lastMetricsText = metricsText;
      metricsEl.textContent = metricsText;
    }
  }

  function activeInspectNode() {
    return state.hoverNode >= 0 ? state.hoverNode : state.lockedNode;
  }

  function updateHoverInspector() {
    if (!inspectorEl) return;
    var inspectIdx = activeInspectNode();
    var nextText = DEFAULT_HINT;
    if (inspectIdx >= 0) {
      var n = NODES[inspectIdx];
      var layer = LAYERS[n.layer];
      var deg = nodeCleanDegree[inspectIdx];
      nextText =
        n.name +
        " (" +
        layer.title +
        ") \u2014 " +
        deg +
        " clean " +
        (deg === 1 ? "route" : "routes");
    }
    if (nextText !== state.lastInspectorText) {
      state.lastInspectorText = nextText;
      inspectorEl.textContent = nextText;
    }
  }

  function drawBackdrop() {
    var w = state.width;
    var h = state.height;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle 24px architectural dot matrix
    ctx.fillStyle = COLORS.grid;
    var step = 24;
    for (var x = step; x < w - 8; x += step) {
      for (var y = step; y < h - 8; y += step) {
        ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
      }
    }

    // Corner drafting registration ticks
    ctx.strokeStyle = COLORS.regMark;
    ctx.lineWidth = 1;
    var m = 14;
    var s = 5;
    var corners = [
      [m, m],
      [w - m, m],
      [m, h - m],
      [w - m, h - m],
    ];
    ctx.beginPath();
    for (var i = 0; i < corners.length; i++) {
      var cx = corners[i][0];
      var cy = corners[i][1];
      ctx.moveTo(cx - s, cy);
      ctx.lineTo(cx + s, cy);
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx, cy + s);
    }
    // Subtle architectural coordinate scale ticks along top and left edges
    for (var tx = 72; tx < w - 48; tx += 72) {
      ctx.moveTo(tx, 6);
      ctx.lineTo(tx, 10);
    }
    for (var ty = 72; ty < h - 48; ty += 72) {
      ctx.moveTo(6, ty);
      ctx.lineTo(10, ty);
    }
    ctx.stroke();
  }

  function drawLayerFrames() {
    if (state.buildAmt <= 0.01) return;

    var w = state.width;
    var isCompact = w < 620;
    var frameProgress = easeInOutCubic(state.buildAmt);

    ctx.save();
    for (var i = 0; i < LAYERS.length; i++) {
      var box = layerBoxes[i];
      var layer = LAYERS[i];
      var stagger = clamp((frameProgress - i * 0.08) / 0.76, 0, 1);
      if (stagger <= 0) continue;

      // Subtle Hanada mist band fill
      ctx.globalAlpha = stagger * 0.45;
      ctx.fillStyle = COLORS.frameFill;
      ctx.fillRect(box.x, box.y, box.w, box.h);

      // Animated hairline perimeter reveal
      ctx.globalAlpha = stagger * 0.9;
      ctx.strokeStyle = COLORS.rule;
      ctx.lineWidth = 1;
      var perim = (box.w + box.h) * 2;
      ctx.setLineDash([perim * stagger, perim]);
      ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
      ctx.setLineDash([]);

      // Forest-green top corner tick
      ctx.strokeStyle = COLORS.primary;
      ctx.globalAlpha = stagger * 0.75;
      ctx.beginPath();
      ctx.moveTo(box.x, box.y + 7);
      ctx.lineTo(box.x, box.y);
      ctx.lineTo(box.x + 7, box.y);
      ctx.stroke();

      // Crisp uppercase layer header
      ctx.globalAlpha = stagger;
      ctx.fillStyle = COLORS.inkMuted;
      ctx.font =
        (isCompact ? "500 9px " : "600 10px ") +
        '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      var label = isCompact ? layer.code + " " + layer.shortTitle : layer.code + " " + layer.title;
      ctx.fillText(label, box.x + box.w / 2, box.y - 6);
    }
    ctx.restore();
  }

  function drawLegacyEdges() {
    var legacyAlpha = 1 - smoothstep(0.05, 0.72, state.untangleAmt);
    if (legacyAlpha <= 0.01) return;

    var w = state.width;
    var h = state.height;
    var curveAmp = Math.min(w, h) * 0.38;
    var sweepX = state.sweepProgress * w;

    ctx.save();
    ctx.lineWidth = 1.15;

    var inspectIdx = activeInspectNode();

    for (var i = 0; i < LEGACY_EDGES.length; i++) {
      var e = LEGACY_EDGES[i];
      var p0 = nodePositions[e.from];
      var p1 = nodePositions[e.to];

      // Retract legacy edges as the datum sweep passes across their midpoint
      var midNodeX = (p0.x + p1.x) * 0.5;
      var localCut = 1;
      if (state.sweepProgress > -0.05 && state.sweepProgress < 1.15) {
        localCut = clamp((midNodeX - sweepX + 70) / 140, 0, 1);
      }

      var isConnectedToHover =
        inspectIdx >= 0 &&
        (e.from === inspectIdx || e.to === inspectIdx);
      var dimFactor =
        inspectIdx >= 0 && !isConnectedToHover ? 0.25 : 1;

      var alpha = legacyAlpha * localCut * (isConnectedToHover ? 0.85 : 0.42) * dimFactor;
      if (alpha <= 0.01) continue;

      var dx = p1.x - p0.x;
      var dy = p1.y - p0.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;

      var cx1 = lerp(p0.x, p1.x, 0.3) + nx * e.arcA * curveAmp;
      var cy1 = lerp(p0.y, p1.y, 0.3) + ny * e.arcA * curveAmp;
      var cx2 = lerp(p0.x, p1.x, 0.7) + nx * e.arcB * curveAmp;
      var cy2 = lerp(p0.y, p1.y, 0.7) + ny * e.arcB * curveAmp;

      ctx.globalAlpha = alpha;
      ctx.strokeStyle = COLORS.legacy;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, p1.x, p1.y);
      ctx.stroke();
    }

    // Subtle coupling hotspot rings on central tangled hubs
    if (legacyAlpha > 0.2) {
      var hubs = [3, 5, 8, 12];
      ctx.strokeStyle = COLORS.legacy;
      ctx.lineWidth = 1;
      for (var hb = 0; hb < hubs.length; hb++) {
        var hp = nodePositions[hubs[hb]];
        var pulse = 12 + Math.sin(state.time * 3 + hb) * 2.5;
        ctx.globalAlpha = legacyAlpha * 0.28;
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawCleanEdges() {
    ctx.save();
    var inspectIdx = activeInspectNode();
    var hasHover = inspectIdx >= 0;
    var chevronAlpha = smoothstep(0.35, 0.95, state.buildAmt);

    for (var i = 0; i < CLEAN_EDGES.length; i++) {
      var e = CLEAN_EDGES[i];
      var buf = morphedEdges[i];
      var isHighlighted =
        hasHover && (e.from === inspectIdx || e.to === inspectIdx);

      if (hasHover) {
        ctx.globalAlpha = isHighlighted ? 0.95 : 0.16;
        ctx.strokeStyle = isHighlighted ? COLORS.primary : COLORS.inkSubtle;
        ctx.lineWidth = isHighlighted ? 1.8 : 1;
      } else {
        ctx.globalAlpha = lerp(0.38, 0.72, state.buildAmt);
        ctx.strokeStyle = state.buildAmt > 0.5 ? "#9A958A" : COLORS.inkSubtle;
        ctx.lineWidth = lerp(1.05, 1.25, state.buildAmt);
      }

      ctx.beginPath();
      ctx.moveTo(buf[0], buf[1]);
      for (var s = 1; s <= SAMPLES; s++) {
        ctx.lineTo(buf[s * 2], buf[s * 2 + 1]);
      }
      ctx.stroke();

      // Crisp directional chevron near destination when built
      if (chevronAlpha > 0.05 && (!hasHover || isHighlighted)) {
        var pA = pointAlongEdge(i, 0.78);
        var pB = pointAlongEdge(i, 0.82);
        var ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
        var sz = 3.8;
        ctx.save();
        ctx.globalAlpha = chevronAlpha * (isHighlighted ? 0.95 : 0.55);
        ctx.strokeStyle = isHighlighted ? COLORS.primary : COLORS.inkMuted;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(
          pB.x - sz * Math.cos(ang - Math.PI / 5),
          pB.y - sz * Math.sin(ang - Math.PI / 5)
        );
        ctx.lineTo(pB.x, pB.y);
        ctx.lineTo(
          pB.x - sz * Math.cos(ang + Math.PI / 5),
          pB.y - sz * Math.sin(ang + Math.PI / 5)
        );
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawDatumSweep() {
    if (state.sweepProgress < -0.02 || state.sweepProgress > 1.06) return;

    var x = state.sweepProgress * state.width;
    var h = state.height;

    ctx.save();
    ctx.strokeStyle = COLORS.primary;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, h - 12);
    ctx.stroke();

    // Small architectural diamond markers on the datum line
    ctx.fillStyle = COLORS.primary;
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + 3.5, 15.5);
    ctx.lineTo(x, 19);
    ctx.lineTo(x - 3.5, 15.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPacketsAndRipples() {
    if (state.flowAmt <= 0.05) return;

    ctx.save();
    // Arrival ripples
    for (var rp = 0; rp < state.ripples.length; rp++) {
      var rip = state.ripples[rp];
      var t = rip.age / rip.maxAge;
      var rad = lerp(8, 22, easeInOutCubic(t));
      ctx.globalAlpha = (1 - t) * 0.55 * state.flowAmt;
      ctx.strokeStyle = COLORS.primary;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rip.x, rip.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Traveling data packets (sharp crisp diamonds + faint short tail)
    for (var p = 0; p < state.packets.length; p++) {
      var pkt = state.packets[p];
      var pos = pointAlongEdge(pkt.edgeIdx, pkt.t);
      var tail = pointAlongEdge(pkt.edgeIdx, Math.max(0, pkt.t - 0.08));

      ctx.globalAlpha = 0.32 * state.flowAmt;
      ctx.strokeStyle = COLORS.primary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tail.x, tail.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();

      ctx.globalAlpha = 0.95 * state.flowAmt;
      ctx.fillStyle = COLORS.primary;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y - 3.6);
      ctx.lineTo(pos.x + 3.6, pos.y);
      ctx.lineTo(pos.x, pos.y + 3.6);
      ctx.lineTo(pos.x - 3.6, pos.y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawNodes() {
    var isCompact = state.width < 520;
    var baseRadius = isCompact ? 6.5 : 8.5;
    var inspectIdx = activeInspectNode();
    var hasHover = inspectIdx >= 0;

    // Determine direct neighbors when hovering or focused
    var isNeighbor = {};
    if (hasHover) {
      isNeighbor[inspectIdx] = true;
      for (var i = 0; i < CLEAN_EDGES.length; i++) {
        var ce = CLEAN_EDGES[i];
        if (ce.from === inspectIdx) isNeighbor[ce.to] = true;
        if (ce.to === inspectIdx) isNeighbor[ce.from] = true;
      }
    }

    ctx.save();
    for (var nIdx = 0; nIdx < NODES.length; nIdx++) {
      var n = NODES[nIdx];
      var pos = nodePositions[nIdx];
      var hovered = inspectIdx === nIdx;
      var linked = !!isNeighbor[nIdx];

      var alpha = hasHover ? (linked ? 1 : 0.35) : 1;
      ctx.globalAlpha = alpha;

      var r = hovered ? baseRadius + 2 : baseRadius;
      var accentReady = state.buildAmt > 0.55;
      var strokeCol = hovered
        ? COLORS.primary
        : state.untangleAmt < 0.25 && n.shape === "core"
          ? COLORS.legacy
          : accentReady && n.shape === "core"
            ? COLORS.primary
            : COLORS.ink;

      ctx.fillStyle = COLORS.bg;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = hovered ? 2 : 1.5;

      if (n.shape === "square") {
        ctx.fillRect(pos.x - r, pos.y - r, r * 2, r * 2);
        ctx.strokeRect(pos.x - r, pos.y - r, r * 2, r * 2);
        if (accentReady || hovered) {
          ctx.fillStyle = hovered || n.layer === 1 ? COLORS.primary : COLORS.ink;
          ctx.fillRect(pos.x - 2, pos.y - 2, 4, 4);
        }
      } else if (n.shape === "core") {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, (r + 1.5) * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = hovered || accentReady ? COLORS.primary : COLORS.ink;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = hovered ? COLORS.primary : COLORS.inkMuted;
        ctx.fill();
      }

      // Crisp micro-label beside nodes on desktop when built (only for key core or hovered node to stay uncluttered)
      if (!isCompact && (hovered || (state.buildAmt > 0.85 && !hasHover && n.shape === "core"))) {
        ctx.save();
        ctx.globalAlpha = hovered ? 1 : state.buildAmt * 0.92;
        ctx.font =
          (hovered ? "600 11px " : "500 10px ") +
          '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif';
        var labelText = n.name;
        var textW = ctx.measureText(labelText).width;

        if (hovered) {
          ctx.textBaseline = "middle";
          var placeLeft = n.layer === 3;
          var tx = placeLeft ? pos.x - r - 8 : pos.x + r + 8;
          ctx.textAlign = placeLeft ? "right" : "left";
          var boxX = placeLeft ? tx - textW - 8 : tx - 4;
          ctx.fillStyle = COLORS.ink;
          ctx.fillRect(boxX, pos.y - 10, textW + 12, 20);
          ctx.fillStyle = COLORS.paper;
          ctx.fillText(labelText, placeLeft ? tx - 2 : tx + 2, pos.y + 0.5);
        } else {
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          var labelY = pos.y + r + 6;
          ctx.fillStyle = "rgba(232, 239, 242, 0.94)";
          ctx.fillRect(pos.x - textW / 2 - 4, labelY - 1, textW + 8, 13);
          ctx.fillStyle = COLORS.inkMuted;
          ctx.fillText(labelText, pos.x, labelY);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function render() {
    ctx.save();
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    drawBackdrop();
    drawLayerFrames();
    drawLegacyEdges();
    drawCleanEdges();
    drawDatumSweep();
    drawPacketsAndRipples();
    drawNodes();
    ctx.restore();
  }

  function tick(now) {
    if (!state.visible || document.hidden || (state.paused && state.mode !== "untangle")) {
      state.rafId = 0;
      return;
    }

    var dt = state.lastFrame ? Math.min((now - state.lastFrame) / 1000, 0.05) : 0.016;
    state.lastFrame = now;

    updateSimulation(dt);
    render();
    updateHoverInspector();

    if ((!prefersReducedMotion && !state.paused) || state.mode === "untangle") {
      state.rafId = window.requestAnimationFrame(tick);
    } else {
      state.rafId = 0;
    }
  }

  function startLoop() {
    if (!state.rafId && state.visible && !document.hidden && (!state.paused || state.mode === "untangle")) {
      state.lastFrame = 0;
      state.rafId = window.requestAnimationFrame(tick);
    }
  }

  function syncPlayToggle() {
    if (!playToggleBtn) return;
    playToggleBtn.setAttribute("aria-pressed", state.paused ? "true" : "false");
    playToggleBtn.textContent = state.paused ? "Play" : "Pause";
  }

  function setPaused(paused) {
    state.paused = paused;
    syncPlayToggle();
    if (paused) {
      render();
    } else {
      startLoop();
    }
  }

  function setActiveMode(mode, skipReset) {
    state.mode = mode;

    modeButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-arch-mode") === mode;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      if (active) {
        btn.classList.add("bg-ink", "text-paper", "border-ink");
        btn.classList.remove("text-ink-muted", "hover:text-ink", "bg-transparent", "border-transparent");
      } else {
        btn.classList.remove("bg-ink", "text-paper", "border-ink");
        btn.classList.add("text-ink-muted", "hover:text-ink", "border-transparent");
      }
    });

    if (!skipReset) {
      if (!prefersReducedMotion && state.paused) {
        state.paused = false;
        syncPlayToggle();
      }

      if (mode === "auto") {
        // Pick up smoothly from current state instead of jumping
        state.autoCyclePos = state.untangleAmt > 0.6 ? 0.72 : 0.04;
      } else if (mode === "untangle") {
        if (state.untangleAmt >= 0.92) {
          state.untangleAmt = 0;
          state.buildAmt = 0;
          state.flowAmt = 0;
          state.sweepProgress = -0.12;
          state.untangleTimer = 0;
          state.packets.length = 0;
        } else {
          // Continue smoothly forward from current untangle progress
          state.untangleTimer = clamp(state.untangleAmt * 0.65, 0, 0.65) * 4.2;
        }
      } else if (mode === "built" && prefersReducedMotion) {
        state.untangleAmt = 1;
        state.buildAmt = 1;
        state.flowAmt = 1;
        state.sweepProgress = 1.2;
      } else if (mode === "tangled" && prefersReducedMotion) {
        state.untangleAmt = 0;
        state.buildAmt = 0;
        state.flowAmt = 0;
        state.sweepProgress = -0.12;
      } else if (mode === "built") {
        triggerIngestBurst();
      }
    }

    updateNodePositions(0);
    computeCleanEdgeGeometry();
    updateStatusReadout();
    updateHoverInspector();
    render();

    if ((!prefersReducedMotion && !state.paused) || mode === "untangle") {
      startLoop();
    }
  }

  function resize() {
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    state.width = rect.width;
    state.height = rect.height;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(state.width * state.dpr);
    canvas.height = Math.round(state.height * state.dpr);

    computeLayoutGeometry();
    updateNodePositions(0);
    computeCleanEdgeGeometry();
    render();
  }

  function findNearestNode(x, y) {
    var best = -1;
    var bestDist = 28;
    for (var i = 0; i < NODES.length; i++) {
      var pos = nodePositions[i];
      var d = Math.hypot(pos.x - x, pos.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return best;
  }

  canvas.addEventListener("pointermove", function (ev) {
    var rect = canvas.getBoundingClientRect();
    state.pointerX = ev.clientX - rect.left;
    state.pointerY = ev.clientY - rect.top;
    state.pointerActive = true;
    state.hoverNode = findNearestNode(state.pointerX, state.pointerY);
    updateHoverInspector();
    if (prefersReducedMotion || state.paused) render();
  });

  canvas.addEventListener("pointerleave", function () {
    state.pointerActive = false;
    state.hoverNode = -1;
    updateHoverInspector();
    if (prefersReducedMotion || state.paused) render();
  });

  canvas.addEventListener("click", function (ev) {
    var rect = canvas.getBoundingClientRect();
    var x = ev.clientX - rect.left;
    var y = ev.clientY - rect.top;
    var hit = findNearestNode(x, y);

    if (hit >= 0) {
      state.lockedNode = state.lockedNode === hit ? -1 : hit;
      updateHoverInspector();
      if (state.untangleAmt >= 0.45 && !prefersReducedMotion && !state.paused) {
        triggerIngestBurst();
      }
      render();
      return;
    }

    if (state.lockedNode >= 0) {
      state.lockedNode = -1;
      updateHoverInspector();
      render();
      return;
    }

    if (state.untangleAmt < 0.45) {
      setActiveMode("untangle");
    } else if (state.mode !== "auto" && state.mode !== "built") {
      setActiveMode("built");
    } else {
      triggerIngestBurst();
      if (state.paused) render();
    }
  });

  canvas.addEventListener("keydown", function (ev) {
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
      ev.preventDefault();
      state.lockedNode = (state.lockedNode + 1) % NODES.length;
      updateHoverInspector();
      render();
    } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
      ev.preventDefault();
      state.lockedNode =
        state.lockedNode <= 0 ? NODES.length - 1 : state.lockedNode - 1;
      updateHoverInspector();
      render();
    } else if (ev.key === "Escape") {
      state.lockedNode = -1;
      state.hoverNode = -1;
      updateHoverInspector();
      render();
    } else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (state.untangleAmt < 0.45) {
        setActiveMode("untangle");
      } else {
        triggerIngestBurst();
        if (state.paused) render();
      }
    }
  });

  modeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetMode = btn.getAttribute("data-arch-mode");
      if (targetMode) setActiveMode(targetMode);
    });
  });

  if (playToggleBtn) {
    playToggleBtn.addEventListener("click", function () {
      if (prefersReducedMotion && state.paused) {
        setActiveMode("untangle");
        return;
      }
      setPaused(!state.paused);
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && !state.paused && state.visible) {
      startLoop();
    }
  });

  if (motionQuery && motionQuery.addEventListener) {
    motionQuery.addEventListener("change", function (ev) {
      prefersReducedMotion = ev.matches;
      if (prefersReducedMotion) {
        state.paused = true;
        setActiveMode("built");
      } else {
        state.paused = false;
        syncPlayToggle();
        startLoop();
      }
    });
  }

  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () {
      resize();
    });
    ro.observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }

  if (window.IntersectionObserver) {
    var io = new IntersectionObserver(
      function (entries) {
        if (entries[0]) {
          state.visible = entries[0].isIntersecting;
          if (state.visible && !state.paused) startLoop();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(canvas);
  }

  resize();
  syncPlayToggle();
  setActiveMode(state.mode, true);
  if (prefersReducedMotion || state.paused) {
    render();
  } else {
    startLoop();
  }
})();
