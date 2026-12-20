(function () {
  "use strict";

  // =========================================================
  // FITUR EKSKLUSIF MUSIMAN: KEMBANG API TAHUN BARU 2027
  // 5-Rocket 3D Spherical Chrysanthemum + All-Tip Procedural Crackle Pop
  //   • Color batching (counting sort, tanpa alokasi per-frame)
  //   • Sinar = 1 kurva quadratic; ujung & TipPop = fillRect (tanpa shadowBlur/arc)
  //   • Delta-time ter-clamp (<= 0.033s) -> konsisten 60Hz / 120Hz
  //   • IntersectionObserver (tanpa getBoundingClientRect saat scroll)
  // Periode aktif (WIB / UTC+7): 20 Des 2026 00:00:00 - 20 Jan 2027 23:59:59
  // Khusus Desktop (>= 1024px, hover: hover, pointer: fine) di #buyer-white-stage
  // =========================================================
  const SEASON_START_MS = Date.parse("2026-12-20T00:00:00+07:00");
  const SEASON_END_MS = Date.parse("2027-01-20T23:59:59+07:00");
  const nowMs = Date.now();
  if (Number.isNaN(nowMs) || nowMs < SEASON_START_MS || nowMs > SEASON_END_MS) {
    return;
  }

  const DESKTOP_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
  const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

  // 6 palet resmi YupienClick (urutan = indeks bucket warna)
  const PALETTE = ["#D9531E", "#EA6A2C", "#145338", "#2E7D5B", "#D98A16", "#F0A830"];
  const COLOR_INDEX = {
    "#D9531E": 0,
    "#EA6A2C": 1,
    "#145338": 2,
    "#2E7D5B": 3,
    "#D98A16": 4,
    "#F0A830": 5
  };

  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const COOLDOWN_SECONDS = 5;
  const MAX_DPR = 1.5; // ketajaman Retina tinggi tanpa membebani GPU
  const MAX_DT_SEC = 0.033; // clamp delta-time
  const RAY_DRAG = 0.968;
  const DIM_RELEASE_FRAMES = 18; // ~300ms (satuan frame 60Hz) menjelang partikel terakhir habis

  // Bucket batching: warna (6) x level alpha (4) x kedalaman (2)
  const STEM_LEVELS = 4;
  const STEM_ALPHAS = [0.30, 0.56, 0.80, 0.96];
  const STEM_BUCKETS = 6 * STEM_LEVELS * 2;
  // Bucket ujung sinar: warna (6) x level alpha (3) — kecerahan penuh agar berkilau seperti bintang
  const TIP_LEVELS = 3;
  const TIP_BUCKETS = 6 * TIP_LEVELS;
  const TIP_ALPHAS = [0.50, 0.82, 1];
  // Bucket All-Tip Procedural Crackle Pop: warna (6) x level alpha (3)
  const POP_LEVELS = 3;
  const POP_BUCKETS = 6 * POP_LEVELS;
  const POP_ALPHAS = [0.42, 0.76, 1];
  // Lookup table trigonometri (64 langkah) agar render TipPop bebas trig per-frame
  const LUT_SIZE = 64;
  const COS_LUT = new Float32Array(LUT_SIZE);
  const SIN_LUT = new Float32Array(LUT_SIZE);
  for (let i = 0; i < LUT_SIZE; i++) {
    const a = (i / LUT_SIZE) * Math.PI * 2;
    COS_LUT[i] = Math.cos(a);
    SIN_LUT[i] = Math.sin(a);
  }

  function initYupienFireworks() {
    if (typeof window.matchMedia !== "function") return;
    const desktopMQ = window.matchMedia(DESKTOP_QUERY);
    const reducedMQ = window.matchMedia(REDUCED_MOTION_QUERY);

    if (!desktopMQ.matches || reducedMQ.matches) {
      return;
    }

    const buyerViewEl = document.getElementById("view-buyer");
    const homeTabEl = document.getElementById("buyer-tab-home");
    const whiteStageEl = document.getElementById("buyer-white-stage");
    const bgStageEl = whiteStageEl ? whiteStageEl.querySelector(".yupien-bg-stage") : null;
    if (!buyerViewEl || !homeTabEl || !whiteStageEl || !bgStageEl) {
      return;
    }

    // Lapisan redup (z:0) < kanvas kembang api (z:1) < logo 3D (z:2) < kartu & FAQ (z:3)
    const dimmerEl = document.createElement("div");
    dimmerEl.className = "yupien-fw-dimmer";
    dimmerEl.setAttribute("aria-hidden", "true");

    const fwStageEl = document.createElement("div");
    fwStageEl.className = "yupien-fw-stage";
    fwStageEl.setAttribute("aria-hidden", "true");

    const fwStickyEl = document.createElement("div");
    fwStickyEl.className = "yupien-fw-sticky";

    const canvas = document.createElement("canvas");
    canvas.id = "yupien-fireworks-canvas";
    canvas.className = "yupien-fireworks-canvas";
    canvas.setAttribute("aria-hidden", "true");
    // Backing store kecil saat idle (memori & compositor 0 beban)
    canvas.width = 0;
    canvas.height = 0;

    fwStickyEl.appendChild(canvas);
    fwStageEl.appendChild(fwStickyEl);
    whiteStageEl.insertBefore(dimmerEl, bgStageEl);
    whiteStageEl.insertBefore(fwStageEl, bgStageEl);

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      dimmerEl.remove();
      fwStageEl.remove();
      return;
    }

    // Tombol melayang (tanpa backdrop-filter agar Safari tidak me-reblur kanvas 60x/detik)
    const fabBtn = document.createElement("button");
    fabBtn.type = "button";
    fabBtn.id = "yupien-fireworks-fab";
    fabBtn.className = "yupien-fw-fab";
    fabBtn.setAttribute("aria-label", "Nyalakan Kembang Api Tahun Baru 2027");
    fabBtn.title = "Nyalakan Kembang Api Tahun Baru 2027";
    fabBtn.innerHTML =
      '<svg class="yupien-fw-fab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />' +
      '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />' +
      "</svg>" +
      '<span class="yupien-fw-fab-label">2027</span>';
    document.body.appendChild(fabBtn);

    const fabLabelEl = fabBtn.querySelector(".yupien-fw-fab-label");

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let rafId = null;
    let lastTs = 0;
    let isAnimating = false;
    let isDimmed = false;
    let cooldownRemaining = 0;
    let cooldownIntervalId = null;

    // Koleksi partikel (di-compact in-place, tidak ada array baru per frame)
    const rockets = [];
    const microSparks = [];
    const rays = [];
    const coreFlashes = [];
    const tipPops = [];
    let scheduledTimers = [];
    let pendingLaunches = 0;

    // Status visibilitas dari IntersectionObserver (tanpa getBoundingClientRect saat scroll)
    let isStageDominant = false;
    let lastAllowedState = null;
    let lastDominantState = null;
    let resizeRafId = null;

    // Buffer counting-sort yang dialokasikan sekali & dipakai ulang
    let capacity = 512;
    let stemKeys = new Uint8Array(capacity);
    let tipKeys = new Uint8Array(capacity);
    let stemOrder = new Uint16Array(capacity);
    let tipOrder = new Uint16Array(capacity);
    const stemStart = new Uint16Array(STEM_BUCKETS + 1);
    const tipStart = new Uint16Array(TIP_BUCKETS + 1);
    const bucketCursor = new Uint16Array(STEM_BUCKETS + 1);

    // Buffer counting-sort khusus TipPop (dialokasikan sekali & dipakai ulang)
    let popCapacity = 512;
    let popMainKeys = new Uint8Array(popCapacity);
    let popAccentKeys = new Uint8Array(popCapacity);
    let popOrder = new Uint16Array(popCapacity);
    const popStart = new Uint16Array(POP_BUCKETS + 1);

    function ensureCapacity(n) {
      if (n <= capacity) return;
      capacity = Math.min(60000, Math.max(n, capacity * 2));
      stemKeys = new Uint8Array(capacity);
      tipKeys = new Uint8Array(capacity);
      stemOrder = new Uint16Array(capacity);
      tipOrder = new Uint16Array(capacity);
    }

    function ensurePopCapacity(n) {
      if (n <= popCapacity) return;
      popCapacity = Math.min(60000, Math.max(n, popCapacity * 2));
      popMainKeys = new Uint8Array(popCapacity);
      popAccentKeys = new Uint8Array(popCapacity);
      popOrder = new Uint16Array(popCapacity);
    }

    function bucketSort(keys, n, bucketCount, start, order) {
      for (let b = 0; b <= bucketCount; b++) start[b] = 0;
      for (let i = 0; i < n; i++) start[keys[i] + 1]++;
      for (let b = 0; b < bucketCount; b++) start[b + 1] += start[b];
      for (let b = 0; b < bucketCount; b++) bucketCursor[b] = start[b];
      for (let i = 0; i < n; i++) {
        order[bucketCursor[keys[i]]++] = i;
      }
    }

    function isDesktopAllowed() {
      return desktopMQ.matches && !reducedMQ.matches;
    }

    function isBuyerHomeActive() {
      return (
        buyerViewEl.classList.contains("active") &&
        homeTabEl.classList.contains("active")
      );
    }

    function resizeCanvas() {
      const rect = fwStickyEl.getBoundingClientRect();
      cssW = Math.max(320, Math.round(rect.width || window.innerWidth || 1280));
      cssH = Math.max(320, Math.round(rect.height || window.innerHeight || 800));
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    function releaseCanvasBackingStore() {
      canvas.width = 0;
      canvas.height = 0;
    }

    function setStageDimmed(active) {
      if (isDimmed === Boolean(active)) return;
      isDimmed = Boolean(active);
      whiteStageEl.classList.toggle("yupien-fw-dimmed", isDimmed);
    }

    function clearScheduledTimers() {
      for (let i = 0; i < scheduledTimers.length; i++) {
        clearTimeout(scheduledTimers[i]);
      }
      scheduledTimers = [];
      pendingLaunches = 0;
    }

    function clearCooldownTimer() {
      if (cooldownIntervalId !== null) {
        clearInterval(cooldownIntervalId);
        cooldownIntervalId = null;
      }
      cooldownRemaining = 0;
    }

    function beginPostAnimationCooldown() {
      clearCooldownTimer();
      cooldownRemaining = COOLDOWN_SECONDS;
      fabBtn.disabled = true;
      if (fabLabelEl) fabLabelEl.textContent = `${cooldownRemaining}d`;

      cooldownIntervalId = setInterval(() => {
        cooldownRemaining -= 1;
        if (cooldownRemaining > 0) {
          if (fabLabelEl) fabLabelEl.textContent = `${cooldownRemaining}d`;
        } else {
          clearCooldownTimer();
          if (!isAnimating) {
            fabBtn.disabled = false;
            if (fabLabelEl) fabLabelEl.textContent = "2027";
          }
        }
      }, 1000);
    }

    // Pembersihan total: timer, rAF, partikel, dimmer, dan backing store kanvas
    function stopAnimationAndClean(startCooldownAfter) {
      clearScheduledTimers();
      setStageDimmed(false);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = 0;
      rockets.length = 0;
      microSparks.length = 0;
      rays.length = 0;
      coreFlashes.length = 0;
      tipPops.length = 0;
      isAnimating = false;
      fabBtn.classList.remove("is-launching");

      if (cssW > 0 && cssH > 0 && canvas.width > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);
      }
      releaseCanvasBackingStore();

      if (startCooldownAfter) {
        beginPostAnimationCooldown();
      } else if (cooldownRemaining <= 0) {
        fabBtn.disabled = false;
        if (fabLabelEl) fabLabelEl.textContent = "2027";
      }
    }

    // Sinkronisasi tombol: murni dari state cache (IntersectionObserver + class view), tanpa pengukuran layout
    function syncVisibility() {
      const allowedOnPage = isDesktopAllowed() && isBuyerHomeActive();
      const dominant = allowedOnPage && isStageDominant;

      if (allowedOnPage !== lastAllowedState) {
        lastAllowedState = allowedOnPage;
        fabBtn.hidden = !allowedOnPage;
      }
      if (dominant !== lastDominantState) {
        lastDominantState = dominant;
        fabBtn.classList.toggle("is-offstage", !dominant);
        fabBtn.setAttribute("aria-hidden", dominant ? "false" : "true");
        fabBtn.tabIndex = dominant ? 0 : -1;
      }

      if ((!allowedOnPage || !dominant) && (isAnimating || pendingLaunches > 0)) {
        stopAnimationAndClean(false);
      }
    }

    function jitter(range) {
      return (Math.random() - 0.5) * 2 * range;
    }

    function resolveTargetPoint() {
      const logoSvg = whiteStageEl.querySelector(".yupien-3d-svg");
      let tx = cssW * 0.5;
      let ty = cssH * 0.5;
      if (logoSvg) {
        try {
          const canvasRect = fwStickyEl.getBoundingClientRect();
          const logoRect = logoSvg.getBoundingClientRect();
          if (canvasRect.width > 40 && canvasRect.height > 40 && logoRect.width > 40 && logoRect.height > 40) {
            const relX = logoRect.left + logoRect.width * 0.5 - canvasRect.left;
            const relY = logoRect.top + logoRect.height * 0.5 - canvasRect.top;
            if (relX > 60 && relX < cssW - 60) tx = relX;
            if (relY > 80 && relY < cssH - 80) ty = relY;
          }
        } catch (_) {
          // Gunakan fallback tengah kanvas
        }
      }
      return { x: tx, y: ty };
    }

    // Ledakan 3D Spherical Chrysanthemum (Fibonacci Sphere) — penuh dari pusat hingga tepi
    function spawnSphericalChrysanthemum(cx, cy, spec) {
      const burstRadius = Math.min(cssW, cssH) * 0.45 * spec.scale;

      coreFlashes.push({
        x: cx,
        y: cy,
        ageSec: 0,
        durationSec: 0.26,
        maxRadius: Math.max(46, burstRadius * 0.28)
      });

      const count = spec.rayCount;
      const baseSpeed = burstRadius / 28.0;
      const angleOffset = Math.random() * Math.PI * 2;
      const colorCount = spec.rayIdx.length;
      const tipCount = spec.tipIdx.length;

      for (let i = 0; i < count; i++) {
        const z = 1 - ((i + 0.5) / count) * 2;
        const r3d = Math.sqrt(Math.max(0, 1 - z * z));
        const theta = i * GOLDEN_ANGLE + angleOffset;

        const depthScale = 0.25 + 0.75 * Math.pow(r3d, 0.55) * (0.85 + Math.random() * 0.2);
        const speed = baseSpeed * depthScale;
        const frontWeight = 0.68 + 0.32 * ((z + 1) * 0.5);

        rays.push({
          hx: cx,
          hy: cy,
          tx: cx,
          ty: cy,
          cx: cx,
          cy: cy,
          vx: Math.cos(theta) * speed,
          vy: Math.sin(theta) * speed - 0.45 * spec.scale,
          gravity: 0.048 + Math.random() * 0.012,
          age: 0,
          life: (78 + Math.random() * 20) * (0.88 + spec.scale * 0.14),
          colorIdx: spec.rayIdx[i % colorCount],
          tipIdx: spec.tipIdx[i % tipCount],
          depth: frontWeight > 0.84 ? 1 : 0,
          tipSize: 2.4 + 1.0 * ((frontWeight - 0.68) / 0.32),
          ts: 2.9,
          twinklePhase: Math.random() * Math.PI * 2,
          arcFactor: Math.abs(Math.cos(theta)) * depthScale,
          popped: false
        });
      }

      // Percikan inti mikro agar pusat ledakan hidup
      const coreSparkCount = Math.round(16 * spec.scale);
      for (let k = 0; k < coreSparkCount; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (0.55 + Math.random() * 1.95) * spec.scale;
        microSparks.push({
          x: cx + (Math.random() - 0.5) * 6,
          y: cy + (Math.random() - 0.5) * 6,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          gravity: 0.024,
          age: 0,
          life: 28 + Math.random() * 20,
          size: 2.4 + Math.random() * 1.6,
          color: k % 3 === 0 ? "#F0A830" : PALETTE[spec.tipIdx[k % tipCount]],
          twinklePhase: Math.random() * Math.PI * 2
        });
      }
    }

    function spawnTipPop(ray) {
      tipPops.push({
        x: ray.hx,
        y: ray.hy,
        ageSec: 0,
        delaySec: Math.random() * 0.14, // jeda organik 0ms-140ms
        durationSec: 0.35 + Math.random() * 0.13, // 0.35s-0.48s
        maxRadius: 12 + Math.random() * 7, // 12px-19px
        mainColorIdx: ray.tipIdx,
        accentColorIdx: ray.colorIdx,
        seedIdx: (Math.random() * LUT_SIZE) | 0,
        sparkCount: Math.random() < 0.5 ? 5 : 6,
        twinklePhase: Math.random() * 6.283185307179586,
        p: -1
      });
    }

    function launchSingleRocketFromSpec(spec) {
      if (document.hidden || !isDesktopAllowed() || !isBuyerHomeActive()) return;

      const startX = Math.max(40, Math.min(cssW - 40, cssW * spec.startXRatio));
      const startY = cssH + 10;
      const targetX = Math.max(60, Math.min(cssW - 60, cssW * (spec.targetXRatio + jitter(0.02))));
      const targetY = Math.max(80, Math.min(cssH - 120, cssH * (spec.targetYRatio + jitter(0.02))));

      const dx = targetX - startX;
      const dy = targetY - startY;
      const dist = Math.hypot(dx, dy);
      const flightFrames = Math.max(26, Math.min(40, dist / 16.5));

      rockets.push({
        x: startX,
        y: startY,
        tx: startX,
        ty: startY,
        targetX,
        targetY,
        vx: dx / flightFrames,
        vy: dy / flightFrames,
        framesLeft: flightFrames,
        trailColor: spec.rocketTrailColor,
        headColor: spec.rocketHeadColor,
        spec
      });
    }

    function toIndices(hexList) {
      const out = [];
      for (let i = 0; i < hexList.length; i++) {
        out.push(COLOR_INDEX[hexList[i]] || 0);
      }
      return out;
    }

    // 5-Rocket Staggered Fan Salvo (termasuk Roket ke-5 di kanan-bawah belakang "!" & FAQ atas)
    function launchFanSalvo() {
      if (isAnimating || cooldownRemaining > 0) return;
      if (!isDesktopAllowed() || !isBuyerHomeActive() || !isStageDominant) return;

      resizeCanvas();
      clearScheduledTimers();

      rockets.length = 0;
      microSparks.length = 0;
      rays.length = 0;
      coreFlashes.length = 0;
      tipPops.length = 0;

      const salvoPlan = [
        {
          // Roket 1 (Utama Belakang Logo): 0ms
          delayMs: 0,
          startXRatio: 0.55,
          targetXRatio: 0.565,
          targetYRatio: 0.48,
          scale: 1.0,
          rayCount: 104,
          rayColors: ["#F0A830", "#D98A16", "#EA6A2C", "#D9531E"],
          tipColors: ["#145338", "#2E7D5B"],
          rocketTrailColor: "#D98A16",
          rocketHeadColor: "#D9531E"
        },
        {
          // Roket 3 (Samping Kiri): 300ms
          delayMs: 300,
          startXRatio: 0.30,
          targetXRatio: 0.175,
          targetYRatio: 0.46,
          scale: 0.80,
          rayCount: 84,
          rayColors: ["#2E7D5B", "#145338", "#F0A830"],
          tipColors: ["#D9531E", "#EA6A2C"],
          rocketTrailColor: "#2E7D5B",
          rocketHeadColor: "#F0A830"
        },
        {
          // Roket 2 (Tengah-Kiri Pendamping Logo): 600ms
          delayMs: 600,
          startXRatio: 0.42,
          targetXRatio: 0.365,
          targetYRatio: 0.565,
          scale: 0.88,
          rayCount: 98,
          rayColors: ["#2E7D5B", "#145338", "#F0A830", "#D98A16"],
          tipColors: ["#D9531E", "#EA6A2C"],
          rocketTrailColor: "#EA6A2C",
          rocketHeadColor: "#F0A830"
        },
        {
          // Roket 4 (Samping Kanan-Atas): 880ms
          delayMs: 880,
          startXRatio: 0.64,
          targetXRatio: 0.82,
          targetYRatio: 0.44,
          scale: 0.84,
          rayCount: 84,
          rayColors: ["#F0A830", "#D98A16", "#EA6A2C", "#D9531E"],
          tipColors: ["#145338", "#2E7D5B"],
          rocketTrailColor: "#D9531E",
          rocketHeadColor: "#F0A830"
        },
        {
          // Roket 5 (Penutup Kanan-Bawah di belakang "!" & FAQ atas): 1120ms
          delayMs: 1120,
          startXRatio: 0.54,
          targetXRatio: 0.71,
          targetYRatio: 0.675,
          scale: 0.88,
          rayCount: 86,
          rayColors: ["#2E7D5B", "#145338", "#F0A830", "#D98A16"],
          tipColors: ["#D9531E", "#EA6A2C"],
          rocketTrailColor: "#2E7D5B",
          rocketHeadColor: "#EA6A2C"
        }
      ];

      // Konversi warna -> indeks bucket sekali per peluncuran (bukan per frame)
      for (let i = 0; i < salvoPlan.length; i++) {
        salvoPlan[i].rayIdx = toIndices(salvoPlan[i].rayColors);
        salvoPlan[i].tipIdx = toIndices(salvoPlan[i].tipColors);
      }

      isAnimating = true;
      setStageDimmed(true);
      fabBtn.disabled = true;
      fabBtn.classList.add("is-launching");
      if (fabLabelEl) fabLabelEl.textContent = "2027";

      pendingLaunches = salvoPlan.length;
      for (let i = 0; i < salvoPlan.length; i++) {
        const spec = salvoPlan[i];
        if (spec.delayMs === 0) {
          pendingLaunches = Math.max(0, pendingLaunches - 1);
          launchSingleRocketFromSpec(spec);
        } else {
          const tid = setTimeout(() => {
            pendingLaunches = Math.max(0, pendingLaunches - 1);
            if (!isAnimating) return;
            launchSingleRocketFromSpec(spec);
            if (rafId === null) {
              lastTs = 0;
              rafId = requestAnimationFrame(stepFrame);
            }
          }, spec.delayMs);
          scheduledTimers.push(tid);
        }
      }

      lastTs = 0;
      rafId = requestAnimationFrame(stepFrame);
    }

    function stepFrame(ts) {
      if (document.hidden || !isDesktopAllowed() || !isBuyerHomeActive()) {
        stopAnimationAndClean(false);
        return;
      }

      // Delta-time ter-clamp -> kecepatan konsisten di 60Hz maupun 120Hz (ProMotion)
      let dtSec = lastTs ? (ts - lastTs) / 1000 : 1 / 60;
      lastTs = ts;
      if (dtSec > MAX_DT_SEC) dtSec = MAX_DT_SEC;
      if (dtSec < 0.001) dtSec = 0.001;
      const dt = dtSec * 60; // satuan "frame 60Hz"

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.globalCompositeOperation = "source-over";
      ctx.lineCap = "round";

      let maxRem = 0;

      // 1. Roket meluncur miring (compact in-place)
      if (rockets.length > 0) {
        let w = 0;
        const n = rockets.length;
        for (let i = 0; i < n; i++) {
          const r = rockets[i];
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          const chase = Math.min(1, 0.14 * dt);
          r.tx += (r.x - r.tx) * chase;
          r.ty += (r.y - r.ty) * chase;
          r.framesLeft -= dt;

          if (Math.random() < 0.55 * Math.min(1, dt)) {
            microSparks.push({
              x: r.x + (Math.random() - 0.5) * 2.5,
              y: r.y + 3,
              vx: (Math.random() - 0.5) * 0.9,
              vy: 0.4 + Math.random() * 0.9,
              gravity: 0.036,
              age: 0,
              life: 14 + Math.random() * 8,
              size: 2.0 + Math.random() * 1.0,
              color: Math.random() < 0.55 ? "#F0A830" : r.headColor,
              twinklePhase: 0
            });
          }

          ctx.strokeStyle = r.trailColor;
          ctx.lineWidth = 2.4;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.moveTo(r.tx, r.ty);
          ctx.lineTo(r.x, r.y);
          ctx.stroke();

          ctx.globalAlpha = 0.96;
          ctx.fillStyle = r.headColor;
          ctx.fillRect(r.x - 2.6, r.y - 2.6, 5.2, 5.2);
          ctx.fillStyle = "#F0A830";
          ctx.fillRect(r.x - 1.3, r.y - 1.3, 2.6, 2.6);

          if (r.framesLeft <= 0 || r.y <= r.targetY) {
            spawnSphericalChrysanthemum(r.targetX, r.targetY, r.spec);
          } else {
            rockets[w++] = r;
          }
        }
        rockets.length = w;
      }

      // 2. Kilatan pusat lembut (3 lingkaran bertumpuk, tanpa gradient/string baru per frame)
      if (coreFlashes.length > 0) {
        let w = 0;
        const n = coreFlashes.length;
        for (let i = 0; i < n; i++) {
          const cf = coreFlashes[i];
          cf.ageSec += dtSec;
          const p = cf.ageSec / cf.durationSec;
          if (p >= 1) continue;

          const ease = 1 - Math.pow(1 - p, 3);
          const rad = 12 + cf.maxRadius * ease;
          const a = (1 - p) * 0.42;

          ctx.fillStyle = "#EA6A2C";
          ctx.globalAlpha = a * 0.38;
          ctx.beginPath();
          ctx.arc(cf.x, cf.y, rad, 0, 6.283185307179586);
          ctx.fill();

          ctx.fillStyle = "#F0A830";
          ctx.globalAlpha = a * 0.55;
          ctx.beginPath();
          ctx.arc(cf.x, cf.y, rad * 0.62, 0, 6.283185307179586);
          ctx.fill();

          ctx.globalAlpha = Math.min(1, a * 0.85);
          ctx.beginPath();
          ctx.arc(cf.x, cf.y, rad * 0.28, 0, 6.283185307179586);
          ctx.fill();

          coreFlashes[w++] = cf;
        }
        coreFlashes.length = w;
      }

      // 3. Sinar bola 3D: update fisika + hitung bucket key, lalu gambar BATCH per warna/alpha
      const rayTotal = rays.length;
      if (rayTotal > 0) {
        ensureCapacity(rayTotal);
        const dragFactor = Math.pow(RAY_DRAG, dt);
        let w = 0;

        for (let i = 0; i < rayTotal; i++) {
          const ray = rays[i];
          ray.age += dt;
          const progress = ray.age / ray.life;
          if (progress >= 1) {
            if (!ray.popped) {
              ray.popped = true;
              spawnTipPop(ray);
            }
            continue;
          }

          ray.vx *= dragFactor;
          ray.vy = ray.vy * dragFactor + ray.gravity * dt;
          ray.hx += ray.vx * dt;
          ray.hy += ray.vy * dt;

          // Picu 1 micro-crackle pop pada 100% ujung sinar saat mendekati akhir fase mekar
          if (!ray.popped && progress >= 0.92) {
            ray.popped = true;
            spawnTipPop(ray);
          }

          // Ekor tertahan lama saat mekar (sinar panjang menyambung), mengejar halus di akhir
          const chase = progress < 0.42 ? 0.022 : 0.022 + (progress - 0.42) * 0.14;
          const step = Math.min(1, chase * dt);
          ray.tx += (ray.hx - ray.tx) * step;
          ray.ty += (ray.hy - ray.ty) * step;

          const remaining = 1 - progress;
          const fade = progress < 0.48 ? 1 : Math.pow(remaining / 0.52, 1.25);

          let lvl = (fade * STEM_LEVELS) | 0;
          if (lvl >= STEM_LEVELS) lvl = STEM_LEVELS - 1;
          stemKeys[w] = (ray.colorIdx * STEM_LEVELS + lvl) * 2 + ray.depth;

          // Kerlipan glitter ujung saat mendekati akhir (berkilau penuh di puncak)
          let tipA = fade;
          if (remaining < 0.4) {
            const strobe = 0.25 + 0.75 * Math.abs(Math.sin(ray.age * 0.85 + ray.twinklePhase));
            tipA = Math.min(1, fade * (0.52 + 0.92 * strobe));
          }
          const tipLvl = tipA >= 0.76 ? 2 : tipA >= 0.44 ? 1 : 0;
          tipKeys[w] = ray.tipIdx * TIP_LEVELS + tipLvl;

          const arcLift = Math.min(24, ray.age * 0.22 * ray.arcFactor);
          ray.cx = (ray.tx + ray.hx) * 0.5;
          ray.cy = (ray.ty + ray.hy) * 0.5 - arcLift;
          ray.ts = Math.max(2.2, ray.tipSize * (0.82 + 0.18 * remaining));

          const rem = ray.life - ray.age;
          if (rem > maxRem) maxRem = rem;

          rays[w++] = ray;
        }
        rays.length = w;

        if (w > 0) {
          // Batang sinar: 1 beginPath + 1 stroke per bucket (warna x alpha x kedalaman), garis ramping 1.2px-1.7px
          bucketSort(stemKeys, w, STEM_BUCKETS, stemStart, stemOrder);
          for (let b = 0; b < STEM_BUCKETS; b++) {
            const s = stemStart[b];
            const e = stemStart[b + 1];
            if (s === e) continue;
            const depth = b & 1;
            const t = b >> 1;
            const lvl = t % STEM_LEVELS;
            const ci = (t / STEM_LEVELS) | 0;
            const levelFrac = (lvl + 1) / STEM_LEVELS;

            ctx.strokeStyle = PALETTE[ci];
            ctx.globalAlpha = STEM_ALPHAS[lvl] * (depth ? 1 : 0.86);
            ctx.lineWidth = Math.max(1.2, (depth ? 1.7 : 1.32) * (0.76 + 0.24 * levelFrac));
            ctx.beginPath();
            for (let k = s; k < e; k++) {
              const ray = rays[stemOrder[k]];
              ctx.moveTo(ray.tx, ray.ty);
              ctx.quadraticCurveTo(ray.cx, ray.cy, ray.hx, ray.hy);
            }
            ctx.stroke();
          }

          // Titik ujung kontras (two-tone): fillRect, di-batch per warna ujung x alpha
          bucketSort(tipKeys, w, TIP_BUCKETS, tipStart, tipOrder);
          for (let b = 0; b < TIP_BUCKETS; b++) {
            const s = tipStart[b];
            const e = tipStart[b + 1];
            if (s === e) continue;
            const ci = (b / TIP_LEVELS) | 0;
            const lvl = b % TIP_LEVELS;
            ctx.fillStyle = PALETTE[ci];
            ctx.globalAlpha = TIP_ALPHAS[lvl];
            for (let k = s; k < e; k++) {
              const ray = rays[tipOrder[k]];
              const sz = ray.ts;
              ctx.fillRect(ray.hx - sz * 0.5, ray.hy - sz * 0.5, sz, sz);
            }
          }
        }
      }

      // 4. All-Tip Procedural Crackle Pop (1 objek datar per ujung sinar, color-batched fillRect)
      const popTotal = tipPops.length;
      if (popTotal > 0) {
        ensurePopCapacity(popTotal);
        let w = 0;
        let bloomCount = 0;
        let hasFlash = false;

        for (let i = 0; i < popTotal; i++) {
          const pop = tipPops[i];
          pop.ageSec += dtSec;

          if (pop.ageSec < pop.delaySec) {
            pop.p = -1;
            const remFrames = (pop.delaySec - pop.ageSec + pop.durationSec) * 60;
            if (remFrames > maxRem) maxRem = remFrames;
            tipPops[w++] = pop;
            continue;
          }

          const p = (pop.ageSec - pop.delaySec) / pop.durationSec;
          if (p >= 1) continue;

          pop.p = p;
          if (p < 0.25) hasFlash = true;

          if (p >= 0.15) {
            const bp = (p - 0.15) / 0.85;
            const fade = Math.pow(1 - bp, 1.15);
            const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(p * 26 + pop.twinklePhase));
            const alpha = fade * (bp > 0.45 ? twinkle : 1);
            const lvl = alpha >= 0.72 ? 2 : alpha >= 0.36 ? 1 : 0;
            popMainKeys[w] = pop.mainColorIdx * POP_LEVELS + lvl;
            popAccentKeys[w] = pop.accentColorIdx * POP_LEVELS + lvl;
            bloomCount++;
          } else {
            // Sentinel di luar jangkauan tidak dipakai; tandai p < 0.15 agar dilewati di pass bloom
            popMainKeys[w] = 0;
            popAccentKeys[w] = 0;
          }

          const remFrames = (1 - p) * pop.durationSec * 60;
          if (remFrames > maxRem) maxRem = remFrames;
          tipPops[w++] = pop;
        }
        tipPops.length = w;

        // 4a. Fase kilat awal (0%-25% durasi): 1 kilatan pusat tajam 3px-4px warna emas terang #F0A830
        if (hasFlash) {
          ctx.fillStyle = "#F0A830";
          ctx.globalAlpha = 0.96;
          for (let i = 0; i < w; i++) {
            const pop = tipPops[i];
            const p = pop.p;
            if (p >= 0 && p < 0.25) {
              const sz = 4.0 - p * 4.0; // 4.0px -> 3.0px
              const half = sz * 0.5;
              ctx.fillRect(pop.x - half, pop.y - half, sz, sz);
            }
          }
        }

        // 4b. Fase mekar mini (15%-100% durasi): 5-6 percikan titik mikro (2px-2.8px) di-batch per warna x alpha
        if (bloomCount > 0) {
          // Pass percikan warna utama (k = 0, 2, 4)
          bucketSort(popMainKeys, w, POP_BUCKETS, popStart, popOrder);
          for (let b = 0; b < POP_BUCKETS; b++) {
            const s = popStart[b];
            const e = popStart[b + 1];
            if (s === e) continue;
            const ci = (b / POP_LEVELS) | 0;
            const lvl = b % POP_LEVELS;
            ctx.fillStyle = PALETTE[ci];
            ctx.globalAlpha = POP_ALPHAS[lvl];
            for (let idx = s; idx < e; idx++) {
              const pop = tipPops[popOrder[idx]];
              const p = pop.p;
              if (p < 0.15) continue;
              const bp = (p - 0.15) / 0.85;
              const dist = pop.maxRadius * (1 - Math.pow(1 - bp, 2.2));
              const gravY = 10.5 * bp * bp;
              const sz = 2.8 - 0.8 * bp;
              const half = sz * 0.5;
              const count = pop.sparkCount;
              const stepLUT = count === 6 ? 11 : 13;
              for (let k = 0; k < count; k += 2) {
                const li = (pop.seedIdx + k * stepLUT) & 63;
                const sx = pop.x + COS_LUT[li] * dist;
                const sy = pop.y + SIN_LUT[li] * dist + gravY;
                ctx.fillRect(sx - half, sy - half, sz, sz);
              }
            }
          }

          // Pass percikan warna aksen (k = 1, 3, 5)
          bucketSort(popAccentKeys, w, POP_BUCKETS, popStart, popOrder);
          for (let b = 0; b < POP_BUCKETS; b++) {
            const s = popStart[b];
            const e = popStart[b + 1];
            if (s === e) continue;
            const ci = (b / POP_LEVELS) | 0;
            const lvl = b % POP_LEVELS;
            ctx.fillStyle = PALETTE[ci];
            ctx.globalAlpha = POP_ALPHAS[lvl];
            for (let idx = s; idx < e; idx++) {
              const pop = tipPops[popOrder[idx]];
              const p = pop.p;
              if (p < 0.15) continue;
              const bp = (p - 0.15) / 0.85;
              const dist = pop.maxRadius * 0.92 * (1 - Math.pow(1 - bp, 2.2));
              const gravY = 10.5 * bp * bp;
              const sz = 2.6 - 0.6 * bp;
              const half = sz * 0.5;
              const count = pop.sparkCount;
              const stepLUT = count === 6 ? 11 : 13;
              for (let k = 1; k < count; k += 2) {
                const li = (pop.seedIdx + k * stepLUT) & 63;
                const sx = pop.x + COS_LUT[li] * dist;
                const sy = pop.y + SIN_LUT[li] * dist + gravY;
                ctx.fillRect(sx - half, sy - half, sz, sz);
              }
            }
          }
        }
      }

      // 5. Percikan inti mikro & percikan jalur roket (fillRect, compact in-place)
      if (microSparks.length > 0) {
        let w = 0;
        const n = microSparks.length;
        for (let i = 0; i < n; i++) {
          const ms = microSparks[i];
          ms.age += dt;
          const prog = ms.age / ms.life;
          if (prog >= 1) continue;
          ms.x += ms.vx * dt;
          ms.y += ms.vy * dt;
          ms.vy += ms.gravity * dt;

          const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(ms.age * 0.75 + ms.twinklePhase));
          ctx.globalAlpha = (1 - prog) * 0.88 * twinkle;
          ctx.fillStyle = ms.color;
          ctx.fillRect(ms.x - ms.size * 0.5, ms.y - ms.size * 0.5, ms.size, ms.size);

          const rem = ms.life - ms.age;
          if (rem > maxRem) maxRem = rem;
          microSparks[w++] = ms;
        }
        microSparks.length = w;
      }

      ctx.globalAlpha = 1;

      // Lepas dimmer halus ~300ms menjelang TipPop & partikel terakhir dari seluruh 5 roket habis
      if (
        isDimmed &&
        pendingLaunches === 0 &&
        rockets.length === 0 &&
        coreFlashes.length === 0 &&
        rays.length === 0 &&
        maxRem <= DIM_RELEASE_FRAMES
      ) {
        setStageDimmed(false);
      }

      if (
        pendingLaunches > 0 ||
        rockets.length > 0 ||
        microSparks.length > 0 ||
        rays.length > 0 ||
        coreFlashes.length > 0 ||
        tipPops.length > 0
      ) {
        rafId = requestAnimationFrame(stepFrame);
      } else {
        // Semua padam: stop rAF total (0% CPU), kanvas dibersihkan, cooldown 5 detik dimulai
        stopAnimationAndClean(true);
      }
    }

    fabBtn.addEventListener("click", launchFanSalvo);

    // Resize: passive + throttle rAF. Kanvas hanya di-resize saat animasi berjalan.
    window.addEventListener(
      "resize",
      () => {
        if (resizeRafId !== null) return;
        resizeRafId = requestAnimationFrame(() => {
          resizeRafId = null;
          if (isAnimating && isDesktopAllowed()) {
            resizeCanvas();
          }
          syncVisibility();
        });
      },
      { passive: true }
    );

    // Pengganti listener scroll: IntersectionObserver dengan rootMargin
    // (setara rect.top <= 55% viewport && rect.bottom >= 140px), tanpa getBoundingClientRect.
    if (typeof IntersectionObserver === "function") {
      const stageObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          isStageDominant = Boolean(entry && entry.isIntersecting);
          syncVisibility();
        },
        { root: null, rootMargin: "-140px 0px -45% 0px", threshold: 0 }
      );
      stageObserver.observe(whiteStageEl);
    } else {
      isStageDominant = true;
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && (isAnimating || pendingLaunches > 0)) {
        stopAnimationAndClean(false);
      }
    });

    if (typeof MutationObserver === "function") {
      const viewObserver = new MutationObserver(syncVisibility);
      viewObserver.observe(buyerViewEl, { attributes: true, attributeFilter: ["class"] });
      viewObserver.observe(homeTabEl, { attributes: true, attributeFilter: ["class"] });
    }

    if (typeof desktopMQ.addEventListener === "function") {
      desktopMQ.addEventListener("change", syncVisibility);
    }
    if (typeof reducedMQ.addEventListener === "function") {
      reducedMQ.addEventListener("change", syncVisibility);
    }

    syncVisibility();
  }

  function safeStart() {
    try {
      initYupienFireworks();
    } catch (err) {
      console.warn("[YupienFireworks Warning]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", safeStart, { once: true });
  } else {
    safeStart();
  }
})();
