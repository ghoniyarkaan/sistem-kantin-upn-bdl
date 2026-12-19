(function () {
  "use strict";

  // =========================================================
  // INTERAKSI 3D TILT, SCROLL PARALLAX & CURSOR AS SUNLIGHT
  // Independen dari app.js — khusus area latar putih #buyer-tab-home
  // Aktif hanya di desktop (>= 769px & hover: hover, pointer: fine);
  // nonaktif total di mobile seluler & perangkat sentuh.
  // =========================================================
  function initYupienBg3D() {
    const buyerViewEl = document.getElementById("view-buyer");
    const homeTabEl = document.getElementById("buyer-tab-home");
    const zoneEl = document.getElementById("buyer-white-stage");
    const stageEl = zoneEl ? zoneEl.querySelector(".yupien-bg-stage") : null;
    const tiltEl = document.getElementById("yupienBgTilt");
    if (!buyerViewEl || !homeTabEl || !zoneEl || !stageEl || !tiltEl) return;

    const svgEl = tiltEl.querySelector(".yupien-3d-svg");
    const sunLightEl = document.getElementById("ycSunLight");
    const contactOffsetEl = document.getElementById("ycContactOffset");
    const ambientOffsetEl = document.getElementById("ycAmbientOffset");
    const ambientBlurEl = document.getElementById("ycAmbientBlur");
    const hasSunFilterNodes = Boolean(
      sunLightEl && contactOffsetEl && ambientOffsetEl && ambientBlurEl
    );

    const mobileOrTouchMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 768px), (hover: none) and (pointer: coarse)")
        : null;
    const desktopHoverMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(hover: hover) and (pointer: fine)")
        : null;
    const reducedMotionMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    const LERP = 0.08;
    const SUN_LERP = 0.09;
    const SUN_EPSILON = 0.002;
    const SCROLL_RESUME_DELAY_MS = 120;
    const DEFAULT_SUN_NX = -0.45;
    const DEFAULT_SUN_NY = -0.45;

    const MAX_ROT_X = 9;
    const MAX_ROT_Y = 11;
    const MAX_SHIFT_PX = 14;
    const MAX_SCROLL_Y_PX = 18;
    const MAX_SCROLL_ROT_X = 3.2;
    const MAX_SCROLL_ROT_Y = 2.4;

    let isZoneVisible = false;
    let isStageHidden = false;
    let isScrolling = false;
    let rafId = null;
    let scrollResumeTimer = null;
    let resizeDebounceTimer = null;

    // Cache dimensi & posisi (diperbarui hanya saat init/resize/observer, BUKAN saat scroll)
    let cachedViewportW = window.innerWidth || 1280;
    let cachedViewportH = window.innerHeight || 800;
    let cachedZoneDocTop = 0;
    let cachedZoneHeight = 800;
    let cachedSvgCenterX = cachedViewportW * 0.5;
    let cachedSvgCenterY = cachedViewportH * 0.5;
    let cachedSvgHalfW = Math.max(120, cachedViewportW * 0.5);
    let cachedSvgHalfH = Math.max(120, cachedViewportH * 0.5);

    // Target dari kursor (desktop hover)
    let pointerRotX = 0;
    let pointerRotY = 0;
    let pointerShiftX = 0;
    let pointerShiftY = 0;

    // Target dari progres scroll (diperbarui setelah scroll berhenti 120ms)
    let scrollOffsetY = 0;
    let scrollRotX = 0;
    let scrollRotY = 0;

    // Nilai terinterpolasi saat ini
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

    function isMobileOrTouchDisabled() {
      if (mobileOrTouchMedia && mobileOrTouchMedia.matches) return true;
      if (desktopHoverMedia && !desktopHoverMedia.matches) return true;
      return false;
    }

    function checkStageHidden() {
      try {
        if (window.getComputedStyle(stageEl).display === "none") return true;
      } catch (_) {
        // Fallback ke pengecekan ukuran
      }
      return false;
    }

    function isReducedMotion() {
      return Boolean(reducedMotionMedia && reducedMotionMedia.matches);
    }

    function canRun() {
      if (document.hidden) return false;
      if (isReducedMotion()) return false;
      if (isMobileOrTouchDisabled()) return false;
      if (isStageHidden) return false;
      if (isScrolling) return false;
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

    function refreshCachedBounds() {
      try {
        cachedViewportW = window.innerWidth || 1280;
        cachedViewportH = window.innerHeight || 800;
        isStageHidden = checkStageHidden();
        if (isStageHidden || isMobileOrTouchDisabled()) return;

        const zoneRect = zoneEl.getBoundingClientRect();
        cachedZoneDocTop = zoneRect.top + (window.scrollY || window.pageYOffset || 0);
        cachedZoneHeight = Math.max(1, zoneRect.height || cachedViewportH);

        const refEl = svgEl || tiltEl;
        const refRect = refEl.getBoundingClientRect();
        cachedSvgCenterX =
          refRect.width > 0 ? refRect.left + refRect.width * 0.5 : cachedViewportW * 0.5;
        cachedSvgCenterY =
          refRect.height > 0 ? refRect.top + refRect.height * 0.5 : cachedViewportH * 0.5;
        cachedSvgHalfW = Math.max(120, Math.max(cachedSvgCenterX, cachedViewportW - cachedSvgCenterX));
        cachedSvgHalfH = Math.max(120, Math.max(cachedSvgCenterY, cachedViewportH - cachedSvgCenterY));
      } catch (_) {
        // Fallback aman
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
        // Abaikan error non-kritis
      }
    }

    function updateScrollTargetsFromCache() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const totalTravel = Math.max(1, cachedZoneHeight - cachedViewportH);
      const rawProgress = Math.max(0, Math.min(1, (scrollY - cachedZoneDocTop) / totalTravel));
      const centered = rawProgress * 2 - 1;

      scrollOffsetY = -centered * MAX_SCROLL_Y_PX;
      scrollRotX = centered * MAX_SCROLL_ROT_X;
      scrollRotY = Math.sin(centered * Math.PI * 0.5) * MAX_SCROLL_ROT_Y;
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
      if (isReducedMotion() || isMobileOrTouchDisabled() || isStageHidden) {
        stopLoop();
        tiltEl.style.transform = "none";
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

    function handleStateReevaluation() {
      clearTimeout(scrollResumeTimer);
      isScrolling = false;
      refreshCachedBounds();

      if (isReducedMotion() || isMobileOrTouchDisabled() || isStageHidden) {
        stopLoop();
        tiltEl.style.transform = "none";
        return;
      }

      if (canRun()) {
        updateScrollTargetsFromCache();
        wakeLoop();
      } else {
        stopLoop();
      }
    }

    window.addEventListener(
      "pointermove",
      (evt) => {
        if (!canRun()) return;
        const normViewX = Math.max(-1, Math.min(1, (evt.clientX / cachedViewportW) * 2 - 1));
        const normViewY = Math.max(-1, Math.min(1, (evt.clientY / cachedViewportH) * 2 - 1));

        pointerRotY = normViewX * MAX_ROT_Y;
        pointerRotX = -normViewY * MAX_ROT_X;
        pointerShiftX = normViewX * MAX_SHIFT_PX;
        pointerShiftY = normViewY * MAX_SHIFT_PX;

        if (hasSunFilterNodes) {
          targetSunNx = Math.max(-1, Math.min(1, (evt.clientX - cachedSvgCenterX) / cachedSvgHalfW));
          targetSunNy = Math.max(-1, Math.min(1, (evt.clientY - cachedSvgCenterY) / cachedSvgHalfH));
          sunDirty = true;
        }

        wakeLoop();
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerleave",
      () => {
        if (isMobileOrTouchDisabled() || isStageHidden) return;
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
        if (isMobileOrTouchDisabled() || isStageHidden || isReducedMotion()) return;
        if (!buyerViewEl.classList.contains("active") || !homeTabEl.classList.contains("active")) return;

        if (!isScrolling) {
          isScrolling = true;
          stopLoop();
        }
        clearTimeout(scrollResumeTimer);
        scrollResumeTimer = setTimeout(() => {
          isScrolling = false;
          if (canRun()) {
            updateScrollTargetsFromCache();
            wakeLoop();
          }
        }, SCROLL_RESUME_DELAY_MS);
      },
      { passive: true }
    );

    window.addEventListener(
      "resize",
      () => {
        if (isMobileOrTouchDisabled()) {
          stopLoop();
          tiltEl.style.transform = "none";
        }
        clearTimeout(resizeDebounceTimer);
        resizeDebounceTimer = setTimeout(handleStateReevaluation, 140);
      },
      { passive: true }
    );

    if (typeof IntersectionObserver === "function") {
      const zoneObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isZoneVisible = Boolean(entry && entry.isIntersecting);
          if (isZoneVisible && !isMobileOrTouchDisabled() && !isReducedMotion()) {
            refreshCachedBounds();
            if (!isStageHidden) {
              updateScrollTargetsFromCache();
              wakeLoop();
            } else {
              stopLoop();
            }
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
        if (buyerViewEl.classList.contains("active") && homeTabEl.classList.contains("active")) {
          handleStateReevaluation();
        } else {
          stopLoop();
        }
      });
      viewObserver.observe(buyerViewEl, { attributes: true, attributeFilter: ["class"] });
      viewObserver.observe(homeTabEl, { attributes: true, attributeFilter: ["class"] });
    }

    document.addEventListener("visibilitychange", () => {
      if (canRun()) {
        updateScrollTargetsFromCache();
        wakeLoop();
      } else {
        stopLoop();
      }
    });

    if (mobileOrTouchMedia && typeof mobileOrTouchMedia.addEventListener === "function") {
      mobileOrTouchMedia.addEventListener("change", handleStateReevaluation);
    }
    if (desktopHoverMedia && typeof desktopHoverMedia.addEventListener === "function") {
      desktopHoverMedia.addEventListener("change", handleStateReevaluation);
    }
    if (reducedMotionMedia && typeof reducedMotionMedia.addEventListener === "function") {
      reducedMotionMedia.addEventListener("change", handleStateReevaluation);
    }

    handleStateReevaluation();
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
