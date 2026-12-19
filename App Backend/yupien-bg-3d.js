(function () {
  "use strict";

  // =========================================================
  // INTERAKSI 3D TILT, SCROLL PARALLAX & CURSOR AS SUNLIGHT
  // Independen dari app.js — khusus area latar putih #buyer-tab-home
  // =========================================================
  function initYupienBg3D() {
    const buyerViewEl = document.getElementById("view-buyer");
    const homeTabEl = document.getElementById("buyer-tab-home");
    const zoneEl = document.getElementById("buyer-white-stage");
    const tiltEl = document.getElementById("yupienBgTilt");
    if (!buyerViewEl || !homeTabEl || !zoneEl || !tiltEl) return;

    const svgEl = tiltEl.querySelector(".yupien-3d-svg");
    const sunLightEl = document.getElementById("ycSunLight");
    const contactOffsetEl = document.getElementById("ycContactOffset");
    const ambientOffsetEl = document.getElementById("ycAmbientOffset");
    const ambientBlurEl = document.getElementById("ycAmbientBlur");
    const hasSunFilterNodes = Boolean(
      sunLightEl && contactOffsetEl && ambientOffsetEl && ambientBlurEl
    );

    const hoverMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(hover: hover)")
        : null;
    const reducedMotionMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const LERP = 0.08;
    const SUN_LERP = 0.09;
    const SUN_EPSILON = 0.002;
    const DEFAULT_SUN_NX = -0.45;
    const DEFAULT_SUN_NY = -0.45;

    const MAX_ROT_X = 9; // derajat (±9deg)
    const MAX_ROT_Y = 11; // derajat (±11deg)
    const MAX_SHIFT_PX = 14; // pergeseran kursor (±14px)
    const MAX_SCROLL_Y_PX = 18; // parallax vertikal scroll (±18px)
    const MAX_SCROLL_ROT_X = 3.2; // rotasi lembut mengikuti scroll
    const MAX_SCROLL_ROT_Y = 2.4;

    let isZoneVisible = false;
    let rafId = null;

    // Target dari kursor (desktop hover)
    let pointerRotX = 0;
    let pointerRotY = 0;
    let pointerShiftX = 0;
    let pointerShiftY = 0;

    // Target dari progres scroll di dalam .catalog-white-zone
    let scrollOffsetY = 0;
    let scrollRotX = 0;
    let scrollRotY = 0;

    // Nilai terinterpolasi saat ini (tilt & parallax)
    let curRotX = 0;
    let curRotY = 0;
    let curTx = 0;
    let curTy = 0;

    // Nilai cahaya matahari dinamis (Cursor as Sunlight)
    let targetSunNx = DEFAULT_SUN_NX;
    let targetSunNy = DEFAULT_SUN_NY;
    let curSunNx = DEFAULT_SUN_NX;
    let curSunNy = DEFAULT_SUN_NY;
    let sunDirty = false;

    function isDesktopHover() {
      return Boolean(hoverMedia && hoverMedia.matches);
    }

    function isReducedMotion() {
      return Boolean(reducedMotionMedia && reducedMotionMedia.matches);
    }

    function canRun() {
      if (document.hidden) return false;
      if (isReducedMotion()) return false;
      if (!buyerViewEl.classList.contains("active")) return false;
      if (!homeTabEl.classList.contains("active")) return false;
      if (!isZoneVisible) return false;
      return true;
    }

    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function applySunFilterAttributes(nx, ny) {
      if (!hasSunFilterNodes) return;
      try {
        const dist = Math.min(1, Math.hypot(nx, ny));
        const azimuth = ((Math.atan2(ny, nx) * 180) / Math.PI + 360) % 360;
        const elevation = 68 - dist * 28;

        sunLightEl.setAttribute("azimuth", azimuth.toFixed(1));
        sunLightEl.setAttribute("elevation", elevation.toFixed(1));

        contactOffsetEl.setAttribute("dx", (-nx * 6.5).toFixed(2));
        contactOffsetEl.setAttribute("dy", (-ny * 6.5 + 1.5).toFixed(2));

        ambientOffsetEl.setAttribute("dx", (-nx * 22).toFixed(2));
        ambientOffsetEl.setAttribute("dy", (-ny * 22 + 3).toFixed(2));

        ambientBlurEl.setAttribute("stdDeviation", (8.5 + dist * 6.5).toFixed(2));
      } catch (_) {
        // Abaikan error non-kritis agar tidak mengganggu render utama
      }
    }

    function updateScrollTargets() {
      if (!zoneEl) return;
      const rect = zoneEl.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const totalTravel = Math.max(1, rect.height - vh);
      const rawProgress = Math.max(0, Math.min(1, -rect.top / totalTravel));
      const centered = rawProgress * 2 - 1;

      scrollOffsetY = -centered * MAX_SCROLL_Y_PX;
      scrollRotX = centered * MAX_SCROLL_ROT_X;
      scrollRotY = Math.sin(centered * Math.PI * 0.5) * MAX_SCROLL_ROT_Y;

      // Di perangkat sentuh (hover: none), geser cahaya vertikal sangat tipis mengikuti scroll
      if (!isDesktopHover() && hasSunFilterNodes) {
        targetSunNx = DEFAULT_SUN_NX;
        targetSunNy = Math.max(-0.85, Math.min(0.25, DEFAULT_SUN_NY + centered * 0.16));
        sunDirty = true;
      }
    }

    function renderStep() {
      if (!canRun()) {
        stopLoop();
        return;
      }

      const targetRotX = Math.max(-MAX_ROT_X, Math.min(MAX_ROT_X, pointerRotX + scrollRotX));
      const targetRotY = Math.max(-MAX_ROT_Y, Math.min(MAX_ROT_Y, pointerRotY + scrollRotY));
      const targetTx = pointerShiftX;
      const targetTy = pointerShiftY + scrollOffsetY;

      curRotX += (targetRotX - curRotX) * LERP;
      curRotY += (targetRotY - curRotY) * LERP;
      curTx += (targetTx - curTx) * LERP;
      curTy += (targetTy - curTy) * LERP;

      tiltEl.style.transform =
        `translate3d(${curTx.toFixed(2)}px, ${curTy.toFixed(2)}px, 0) ` +
        `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;

      // Update cahaya & bayangan hanya ketika selisih lerp >= 0.002
      let sunStillMoving = false;
      if (hasSunFilterNodes) {
        const diffSunX = targetSunNx - curSunNx;
        const diffSunY = targetSunNy - curSunNy;
        const maxSunDiff = Math.max(Math.abs(diffSunX), Math.abs(diffSunY));

        if (maxSunDiff >= SUN_EPSILON) {
          curSunNx += diffSunX * SUN_LERP;
          curSunNy += diffSunY * SUN_LERP;

          const remSunDiff = Math.max(
            Math.abs(targetSunNx - curSunNx),
            Math.abs(targetSunNy - curSunNy)
          );
          if (remSunDiff < SUN_EPSILON) {
            curSunNx = targetSunNx;
            curSunNy = targetSunNy;
            sunDirty = false;
          } else {
            sunStillMoving = true;
          }
          applySunFilterAttributes(curSunNx, curSunNy);
        } else if (sunDirty) {
          curSunNx = targetSunNx;
          curSunNy = targetSunNy;
          sunDirty = false;
          applySunFilterAttributes(curSunNx, curSunNy);
        }
      }

      const tiltStillMoving =
        Math.abs(targetRotX - curRotX) > 0.015 ||
        Math.abs(targetRotY - curRotY) > 0.015 ||
        Math.abs(targetTx - curTx) > 0.03 ||
        Math.abs(targetTy - curTy) > 0.03;

      if (tiltStillMoving || sunStillMoving) {
        rafId = requestAnimationFrame(renderStep);
      } else {
        curRotX = targetRotX;
        curRotY = targetRotY;
        curTx = targetTx;
        curTy = targetTy;
        tiltEl.style.transform =
          `translate3d(${curTx.toFixed(2)}px, ${curTy.toFixed(2)}px, 0) ` +
          `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        rafId = null;
      }
    }

    function wakeLoop() {
      if (isReducedMotion()) {
        stopLoop();
        tiltEl.style.transform = "none";
        curSunNx = DEFAULT_SUN_NX;
        curSunNy = DEFAULT_SUN_NY;
        targetSunNx = DEFAULT_SUN_NX;
        targetSunNy = DEFAULT_SUN_NY;
        sunDirty = false;
        applySunFilterAttributes(DEFAULT_SUN_NX, DEFAULT_SUN_NY);
        return;
      }
      if (!canRun()) {
        stopLoop();
        return;
      }
      if (rafId === null) {
        rafId = requestAnimationFrame(renderStep);
      }
    }

    // Desktop hover: 3D tilt halus + Cursor as Sunlight (relatif terhadap titik tengah SVG)
    window.addEventListener(
      "pointermove",
      (evt) => {
        if (!isDesktopHover()) return;
        if (!canRun()) return;
        const vw = window.innerWidth || 1;
        const vh = window.innerHeight || 1;
        const normViewX = Math.max(-1, Math.min(1, (evt.clientX / vw) * 2 - 1));
        const normViewY = Math.max(-1, Math.min(1, (evt.clientY / vh) * 2 - 1));

        pointerRotY = normViewX * MAX_ROT_Y;
        pointerRotX = -normViewY * MAX_ROT_X;
        pointerShiftX = normViewX * MAX_SHIFT_PX;
        pointerShiftY = normViewY * MAX_SHIFT_PX;

        if (hasSunFilterNodes) {
          const refEl = svgEl || tiltEl;
          const rect = refEl.getBoundingClientRect();
          const cx = rect.width > 0 ? rect.left + rect.width * 0.5 : vw * 0.5;
          const cy = rect.height > 0 ? rect.top + rect.height * 0.5 : vh * 0.5;
          const halfW = Math.max(120, Math.max(cx, vw - cx));
          const halfH = Math.max(120, Math.max(cy, vh - cy));

          targetSunNx = Math.max(-1, Math.min(1, (evt.clientX - cx) / halfW));
          targetSunNy = Math.max(-1, Math.min(1, (evt.clientY - cy) / halfH));
          sunDirty = true;
        }

        wakeLoop();
      },
      { passive: true }
    );

    // Kembali perlahan ke cahaya default natural dari kiri atas (-0.45, -0.45) saat kursor keluar
    document.addEventListener(
      "pointerleave",
      () => {
        pointerRotX = 0;
        pointerRotY = 0;
        pointerShiftX = 0;
        pointerShiftY = 0;
        targetSunNx = DEFAULT_SUN_NX;
        targetSunNy = DEFAULT_SUN_NY;
        sunDirty = true;
        wakeLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      "scroll",
      () => {
        if (!canRun()) return;
        updateScrollTargets();
        wakeLoop();
      },
      { passive: true }
    );

    window.addEventListener(
      "resize",
      () => {
        if (!canRun()) return;
        updateScrollTargets();
        wakeLoop();
      },
      { passive: true }
    );

    if (typeof IntersectionObserver === "function") {
      const zoneObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isZoneVisible = Boolean(entry && entry.isIntersecting);
          if (isZoneVisible) {
            updateScrollTargets();
            wakeLoop();
          } else {
            stopLoop();
          }
        },
        { root: null, threshold: 0.01 }
      );
      zoneObserver.observe(zoneEl);
    } else {
      isZoneVisible = true;
    }

    if (typeof MutationObserver === "function") {
      const viewObserver = new MutationObserver(() => {
        if (canRun()) {
          updateScrollTargets();
          wakeLoop();
        } else {
          stopLoop();
        }
      });
      viewObserver.observe(buyerViewEl, { attributes: true, attributeFilter: ["class"] });
      viewObserver.observe(homeTabEl, { attributes: true, attributeFilter: ["class"] });
    }

    document.addEventListener("visibilitychange", () => {
      if (canRun()) {
        updateScrollTargets();
        wakeLoop();
      } else {
        stopLoop();
      }
    });

    if (reducedMotionMedia && typeof reducedMotionMedia.addEventListener === "function") {
      reducedMotionMedia.addEventListener("change", () => {
        wakeLoop();
      });
    }

    if (!isReducedMotion()) {
      updateScrollTargets();
      wakeLoop();
    }
  }

  function safeStart() {
    try {
      initYupienBg3D();
    } catch (err) {
      console.warn("[YupienBg3D Warning]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", safeStart, { once: true });
  } else {
    safeStart();
  }
})();
