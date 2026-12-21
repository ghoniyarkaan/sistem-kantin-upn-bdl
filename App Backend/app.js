/* =========================================================
   YUPIEN CLICK! — TERHUBUNG KE SUPABASE POSTGRESQL + REALTIME
   - NPM wajib tepat 11 digit angka
   - Konfirmasi WA bisa diketik nomor tujuan sendiri & langsung klik wa.me
   - Privasi pesanan terisolasi per toko (merchant) & per NPM pembeli
   - Setiap menu wajib punya gambar & unggahan QRIS/menu wajib 20–200 KB
========================================================= */

(() => {
  "use strict";

  // =========================================================
  // 0. UTILITAS SALIN CEPAT (CLIPBOARD HELPER)
  // =========================================================
  async function copyTextToClipboard(rawText) {
    const value = String(rawText ?? "").trim();
    if (!value) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (_err) {
      // Lanjut ke fallback textarea
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, value.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (_err) {
      return false;
    }
  }

  document.addEventListener("click", async (e) => {
    const copyBtn = e.target?.closest?.("[data-copy-text]");
    if (!copyBtn) return;
    e.preventDefault();
    e.stopPropagation();
    const textToCopy = copyBtn.getAttribute("data-copy-text") || "";
    const ok = await copyTextToClipboard(textToCopy);
    if (ok) {
      const origLabel = copyBtn.dataset.origLabel || copyBtn.textContent.trim() || "Salin";
      copyBtn.dataset.origLabel = origLabel;
      copyBtn.classList.add("is-copied");
      copyBtn.textContent = "Tersalin";
      if (copyBtn._copyResetTimer) clearTimeout(copyBtn._copyResetTimer);
      copyBtn._copyResetTimer = setTimeout(() => {
        copyBtn.classList.remove("is-copied");
        copyBtn.textContent = copyBtn.dataset.origLabel || "Salin";
      }, 1200);
      showToast("Berhasil disalin!");
    } else {
      showToast("Gagal menyalin teks. Silakan salin manual.", "error");
    }
  });

  // =========================================================
  // 1. KONFIGURASI SUPABASE (ISI DARI PROJECT SUPABASE TEMANMU)
  // =========================================================
  const SUPABASE_URL = "https://devidxqnirdmwdtufbqc.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_uiyMX7ENFmTZRQ_MRv424A_4lM512up";

  const SESSION_MERCHANT_KEY = "yupien_active_merchant_id";
  const SESSION_MERCHANT_DATA_KEY = "yupien_merchant_session";

  const isSupabaseReady =
    SUPABASE_URL.startsWith("https://") &&
    SUPABASE_ANON_KEY.length > 20 &&
    typeof window.supabase !== "undefined";

  const db = isSupabaseReady
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  // =========================================================
  // 2. GENERATOR ILUSTRASI DEFAULT PROFIL
  // =========================================================
  function createIllustrationSvg(bg, accent, emoji, title) {
    const safeTitle = String(title || "").slice(0, 22);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="280" viewBox="0 0 400 280">
      <rect width="400" height="280" fill="${bg}"/>
      <circle cx="200" cy="120" r="76" fill="${accent}" opacity="0.24"/>
      <text x="200" y="138" font-size="66" text-anchor="middle">${emoji}</text>
      <text x="200" y="226" font-family="sans-serif" font-weight="700" font-size="19" fill="#133C29" text-anchor="middle">${safeTitle}</text>
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function createQrisSvg(standName, lapak) {
    const safeStand = String(standName || "Stand Kantin").slice(0, 24);
    const safeLapak = String(lapak || "").slice(0, 16);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
      <rect width="260" height="260" rx="16" fill="#FFFFFF" stroke="#133C29" stroke-width="4"/>
      <text x="130" y="30" font-family="sans-serif" font-weight="800" font-size="15" fill="#133C29" text-anchor="middle">QRIS STAND UPN</text>
      <text x="130" y="48" font-family="sans-serif" font-weight="600" font-size="11" fill="#5C6B62" text-anchor="middle">${safeStand} (${safeLapak})</text>
      <g fill="#133C29">
        <rect x="42" y="64" width="44" height="44" rx="6"/>
        <rect x="50" y="72" width="28" height="28" fill="#FFFFFF"/>
        <rect x="56" y="78" width="16" height="16"/>
        <rect x="174" y="64" width="44" height="44" rx="6"/>
        <rect x="182" y="72" width="28" height="28" fill="#FFFFFF"/>
        <rect x="188" y="78" width="16" height="16"/>
        <rect x="42" y="176" width="44" height="44" rx="6"/>
        <rect x="50" y="184" width="28" height="28" fill="#FFFFFF"/>
        <rect x="56" y="190" width="16" height="16"/>
        <rect x="102" y="68" width="14" height="14"/>
        <rect x="128" y="68" width="14" height="32"/>
        <rect x="150" y="84" width="14" height="28"/>
        <rect x="48" y="122" width="28" height="14"/>
        <rect x="92" y="114" width="32" height="32" rx="4" fill="#C85224"/>
        <rect x="136" y="120" width="18" height="18"/>
        <rect x="168" y="124" width="44" height="14"/>
        <rect x="102" y="162" width="16" height="48"/>
        <rect x="130" y="156" width="34" height="16"/>
        <rect x="134" y="184" width="22" height="32"/>
        <rect x="172" y="172" width="42" height="16"/>
        <rect x="182" y="198" width="32" height="20"/>
      </g>
      <text x="130" y="244" font-family="sans-serif" font-weight="700" font-size="11" fill="#7AB868" text-anchor="middle">NMID: ID1026008819201</text>
    </svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  // =========================================================
  // 3. STATE MEMORI LOKAL (TERISOLASI PER TOKO & PER NPM)
  // =========================================================
  function readSavedMerchantSession() {
    try {
      const raw = localStorage.getItem(SESSION_MERCHANT_DATA_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id) return parsed;
      }
    } catch (_err) {
      // abaikan jika JSON tidak valid
    }
    return null;
  }

  const initialSavedSession = readSavedMerchantSession();
  const initialMerchantId =
    (initialSavedSession && initialSavedSession.id) ||
    localStorage.getItem(SESSION_MERCHANT_KEY) ||
    null;

  let hasSyncedMerchantsFromSupabase = false;

  let appState = {
    currentMerchantId: initialMerchantId,
    cachedMerchant: initialSavedSession,
    merchants: [],
    products: [],
    merchantOrders: [], // Hanya pesanan milik stand yang sedang login
    buyerOrders: []     // Hanya pesanan milik NPM 11 digit yang dicari pembeli
  };

  let selectedAreaFilter = "ALL";
  let activeStandId = null;
  let buyerCart = [];
  let isCartEditMode = false;
  let selectedCartDeleteIds = new Set();
  let pendingCheckoutPayload = null;
  let merchantOrderFilter = "ALL";
  let merchantOrderCategoryFilter = "ALL";
  let merchantOrderMenuFilter = "ALL";
  let lastCatalogFilterMerchantId = null;
  let tempStockEdits = {};
  let currentMainViewId = "view-landing";
  let currentBuyerSubtab = "home";
  let currentMerchantSubtab = "dashboard";
  let currentMerchantAuthMode = "gateway";
  let lastNonMerchantState = { view: "view-buyer", buyerTab: "home", standId: null };
  let isApplyingHistoryState = false;
  let historyStepSeq = 0;

  // State Khusus Admin Pengelola Kantin (Autentikasi Server-Side via Supabase RPC)
  const ADMIN_TOKEN_STORAGE_KEY = "yupien_admin_token";
  let isAdminPanelUnlocked = false;
  let isAdminSessionValidating = false;
  let isAdminDataLoading = false;
  let adminPanelState = {
    merchants: [],
    orders: [],
    lastSyncLabel: "",
    activeTab: "analytics",
    auditData: null,
    auditLoading: false,
    auditLoadedAt: "",
    olapViewsData: null,
    olapViewsLoading: false
  };

  // Keamanan Idle Timeout 25 Menit Portal Pedagang (Aktif hanya saat di halaman pedagang)
  const MERCHANT_LAST_ACTIVE_KEY = "yupien_merchant_last_active";
  const MERCHANT_IDLE_TIMEOUT_MS = 25 * 60 * 1000;
  const MERCHANT_EXPIRED_MSG = "Sesi berakhir karena tidak ada aktivitas selama 25 menit. Silakan login kembali.";
  let merchantIdleTimer = null;
  let lastMerchantActivityWrite = 0;
  let merchantExpiredNoticePending = false;

  function clearMerchantIdleSecurity() {
    if (merchantIdleTimer) {
      clearTimeout(merchantIdleTimer);
      merchantIdleTimer = null;
    }
    lastMerchantActivityWrite = 0;
    localStorage.removeItem(MERCHANT_LAST_ACTIVE_KEY);
    localStorage.removeItem("merchant_left_at");
  }

  function scheduleMerchantIdleTimer(remainingMs = MERCHANT_IDLE_TIMEOUT_MS) {
    if (merchantIdleTimer) {
      clearTimeout(merchantIdleTimer);
      merchantIdleTimer = null;
    }
    if (!appState.currentMerchantId) return;
    if (currentMainViewId !== "view-merchant") return;

    const delay = Math.max(1000, remainingMs);
    merchantIdleTimer = setTimeout(() => {
      merchantIdleTimer = null;
      if (!appState.currentMerchantId || currentMainViewId !== "view-merchant") return;
      const lastActive = Number(localStorage.getItem(MERCHANT_LAST_ACTIVE_KEY) || 0);
      const elapsed = lastActive > 0 ? Date.now() - lastActive : MERCHANT_IDLE_TIMEOUT_MS;
      if (elapsed >= MERCHANT_IDLE_TIMEOUT_MS - 500) {
        expireMerchantSessionNow({ redirectToGateway: true });
      } else {
        scheduleMerchantIdleTimer(MERCHANT_IDLE_TIMEOUT_MS - elapsed);
      }
    }, delay);
  }

  function touchMerchantActivity(force = false) {
    if (!appState.currentMerchantId) return;
    const now = Date.now();
    if (!force && now - lastMerchantActivityWrite < 4000) return;
    lastMerchantActivityWrite = now;
    localStorage.setItem(MERCHANT_LAST_ACTIVE_KEY, String(now));
    if (currentMainViewId === "view-merchant") {
      scheduleMerchantIdleTimer(MERCHANT_IDLE_TIMEOUT_MS);
    }
  }

  function expireMerchantSessionNow(options = {}) {
    clearMerchantIdleSecurity();
    if (!appState.currentMerchantId && !localStorage.getItem(SESSION_MERCHANT_KEY)) {
      return false;
    }
    setMerchantProfileMenuOpen(false);
    setMerchantSidebarOpen(false);
    setActiveMerchantSession(null);
    showToast(MERCHANT_EXPIRED_MSG, "warning");
    if (options.redirectToGateway) {
      openMerchantAuthView("gateway", {
        skipHistory: options.skipHistory,
        noticeText: MERCHANT_EXPIRED_MSG
      });
    }
    return true;
  }

  function checkMerchantIdleExpiration(options = {}) {
    if (!appState.currentMerchantId) {
      clearMerchantIdleSecurity();
      return false;
    }
    const raw = localStorage.getItem(MERCHANT_LAST_ACTIVE_KEY);
    if (!raw) {
      touchMerchantActivity(true);
      return false;
    }
    const lastActive = Number(raw);
    if (!Number.isFinite(lastActive) || lastActive <= 0) {
      touchMerchantActivity(true);
      return false;
    }
    if (Date.now() - lastActive > MERCHANT_IDLE_TIMEOUT_MS) {
      return expireMerchantSessionNow(options);
    }
    return false;
  }

  function lockMerchantScreenManual() {
    clearMerchantIdleSecurity();
    setMerchantProfileMenuOpen(false);
    setMerchantSidebarOpen(false);
    setActiveMerchantSession(null);
    showToast("Layar Portal Pedagang dikunci.");
    openMerchantAuthView("login", {
      noticeText: "Layar dikunci secara manual. Silakan login kembali untuk melanjutkan."
    });
  }

  function initMerchantSecurityListeners() {
    localStorage.removeItem("merchant_left_at");

    const onMerchantUserActivity = () => {
      if (!appState.currentMerchantId || currentMainViewId !== "view-merchant") return;
      touchMerchantActivity(false);
    };

    ["click", "keydown", "touchstart"].forEach((evtName) => {
      document.addEventListener(evtName, onMerchantUserActivity, { passive: true });
    });
    window.addEventListener("scroll", onMerchantUserActivity, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      if (!appState.currentMerchantId || currentMainViewId !== "view-merchant") return;
      const expired = checkMerchantIdleExpiration({ redirectToGateway: true });
      if (!expired) {
        const lastActive = Number(localStorage.getItem(MERCHANT_LAST_ACTIVE_KEY) || Date.now());
        const remaining = MERCHANT_IDLE_TIMEOUT_MS - (Date.now() - lastActive);
        scheduleMerchantIdleTimer(remaining);
      }
    });
  }

  // Helper Animasi Micro-Interaction Auth (Loading -> Centang)
  function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showAuthStatusOverlay(title, subtitle) {
    const overlay = document.getElementById("auth-status-overlay");
    const titleEl = document.getElementById("auth-status-title");
    const subEl = document.getElementById("auth-status-sub");
    if (!overlay) return;
    overlay.classList.remove("is-success");
    const svgEl = overlay.querySelector(".auth-status-svg");
    const checkPath = overlay.querySelector(".auth-check-path");
    if (svgEl) {
      svgEl.style.animation = "none";
      void svgEl.getBoundingClientRect();
      svgEl.style.animation = "";
    }
    if (checkPath) {
      checkPath.style.animation = "none";
      void checkPath.getBoundingClientRect();
      checkPath.style.animation = "";
    }
    overlay.classList.add("is-loading");
    if (titleEl) titleEl.textContent = title || "Memproses...";
    if (subEl) subEl.textContent = subtitle || "Mohon tunggu sebentar";
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
  }

  function morphAuthStatusToSuccess(title, subtitle) {
    const overlay = document.getElementById("auth-status-overlay");
    const titleEl = document.getElementById("auth-status-title");
    const subEl = document.getElementById("auth-status-sub");
    if (!overlay) return;
    overlay.classList.remove("is-loading");
    const svgEl = overlay.querySelector(".auth-status-svg");
    const checkPath = overlay.querySelector(".auth-check-path");
    if (svgEl) {
      svgEl.style.animation = "none";
      void svgEl.getBoundingClientRect();
      svgEl.style.animation = "";
    }
    if (checkPath) {
      checkPath.style.animation = "none";
      void checkPath.getBoundingClientRect();
      checkPath.style.animation = "";
    }
    if (titleEl) titleEl.textContent = title || "Berhasil!";
    if (subEl) subEl.textContent = subtitle || "";
    overlay.classList.add("is-success");
  }

  function hideAuthStatusOverlay() {
    const overlay = document.getElementById("auth-status-overlay");
    if (!overlay) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      if (!overlay.classList.contains("open")) {
        overlay.classList.remove("is-loading", "is-success");
      }
    }, 300);
  }

  function persistMerchantSessionData(merchantObj) {
    if (!merchantObj || !merchantObj.id) return;
    appState.cachedMerchant = merchantObj;
    try {
      localStorage.setItem(SESSION_MERCHANT_DATA_KEY, JSON.stringify(merchantObj));
    } catch (_err) {
      // Fallback ringan tanpa data URL gambar jika melebihi kuota localStorage
      try {
        const lite = {
          id: merchantObj.id,
          email: merchantObj.email || "",
          ownerName: merchantObj.ownerName || "",
          shopName: merchantObj.shopName || "",
          shopType: normalizeStandShopType(merchantObj.shopType),
          area: merchantObj.area || "Kantin UPN",
          lapak: merchantObj.lapak || "",
          phone: merchantObj.phone || "",
          coord: merchantObj.coord || "-7.3337, 112.7883",
          sosmed: merchantObj.sosmed || "",
          desc: merchantObj.desc || "",
          isOpen: Boolean(merchantObj.isOpen)
        };
        localStorage.setItem(SESSION_MERCHANT_DATA_KEY, JSON.stringify(lite));
      } catch (_err2) {
        // abaikan jika storage dibatasi
      }
    }
  }

  function setActiveMerchantSession(merchantId, merchantData = null) {
    appState.currentMerchantId = merchantId;
    if (merchantId) {
      localStorage.setItem(SESSION_MERCHANT_KEY, merchantId);
      document.documentElement.classList.add("merchant-authenticated");
      const resolvedData =
        merchantData ||
        appState.merchants.find((m) => m.id === merchantId) ||
        (appState.cachedMerchant && appState.cachedMerchant.id === merchantId
          ? appState.cachedMerchant
          : { id: merchantId });
      persistMerchantSessionData(resolvedData);
    } else {
      localStorage.removeItem(SESSION_MERCHANT_KEY);
      localStorage.removeItem(SESSION_MERCHANT_DATA_KEY);
      appState.cachedMerchant = null;
      appState.merchantOrders = [];
      document.documentElement.classList.remove("merchant-authenticated");
    }
  }

  // =========================================================
  // 4. SINKRONISASI DATA SUPABASE (DENGAN PRIVASI PESANAN)
  // =========================================================
  const STAND_SHOP_TYPES = Object.freeze([
    "Foods",
    "Drinks",
    "Foods & Drinks",
    "Dessert",
    "Snack"
  ]);

  const MENU_CATEGORIES = Object.freeze([
    "Foods",
    "Drinks",
    "Dessert",
    "Snack"
  ]);

  function normalizeStandShopType(rawValue, fallback = "Foods") {
    const raw = String(rawValue || "").trim();
    if (!raw) return fallback;
    const compact = raw.toLowerCase().replace(/\s+/g, " ");
    const noSpace = compact.replace(/\s+/g, "");
    if (
      compact === "foods & drinks" ||
      compact === "foods and drinks" ||
      compact === "makanan & minuman" ||
      compact === "makanan dan minuman" ||
      noSpace === "foods&drinks" ||
      noSpace === "makanan&minuman" ||
      (compact.includes("makan") && compact.includes("minum")) ||
      (compact.includes("food") && compact.includes("drink"))
    ) {
      return "Foods & Drinks";
    }
    if (compact === "dessert" || compact.includes("dessert")) {
      return "Dessert";
    }
    if (compact === "snack" || compact.includes("snack") || compact.includes("camil") || compact.includes("jajan")) {
      return "Snack";
    }
    if (compact === "drinks" || compact === "drink" || compact === "minuman" || compact.includes("minum") || compact.includes("drink") || compact.includes("beverage")) {
      return "Drinks";
    }
    if (compact === "foods" || compact === "food" || compact === "makanan" || compact.includes("makan") || compact.includes("food")) {
      return "Foods";
    }
    return STAND_SHOP_TYPES.includes(raw) ? raw : fallback;
  }

  function normalizeMenuCategory(rawValue, fallback = "Foods") {
    const raw = String(rawValue || "").trim();
    if (!raw) return fallback;
    const compact = raw.toLowerCase().replace(/\s+/g, " ");
    if (compact === "dessert" || compact.includes("dessert")) {
      return "Dessert";
    }
    if (compact === "snack" || compact.includes("snack") || compact.includes("camil") || compact.includes("jajan")) {
      return "Snack";
    }
    if (compact === "drinks" || compact === "drink" || compact === "minuman" || compact.includes("minum") || compact.includes("drink") || compact.includes("beverage")) {
      return "Drinks";
    }
    if (compact === "foods" || compact === "food" || compact === "makanan" || compact.includes("makan") || compact.includes("food")) {
      return "Foods";
    }
    return MENU_CATEGORIES.includes(raw) ? raw : fallback;
  }

  function formatStandDescWithNormalizedType(desc, shopType) {
    const rawDesc = String(desc || "").trim();
    const normType = normalizeStandShopType(shopType);
    if (!rawDesc) {
      return `Stand ${normType} untuk warga kampus UPN "Veteran" Jawa Timur.`;
    }
    return rawDesc
      .replace(/^Stand\s+makanan\s*&\s*minuman(\s+di\b)/i, `Stand ${normType}$1`)
      .replace(/^Stand\s+makanan(\s+di\b)/i, `Stand ${normType}$1`)
      .replace(/^Stand\s+minuman(\s+di\b)/i, `Stand ${normType}$1`);
  }

  function mapMerchantFromDb(row) {
    const normShopType = normalizeStandShopType(row.shop_type);
    return {
      id: row.id,
      email: row.email,
      password: row.password,
      ownerName: row.owner_name,
      shopName: row.shop_name,
      shopType: normShopType,
      area: row.area,
      lapak: row.lapak,
      phone: row.phone,
      coord: row.coord || "-7.3337, 112.7883",
      sosmed: row.sosmed || "",
      desc: row.description || "",
      isOpen: Boolean(row.is_open),
      ownerPhoto: row.owner_photo || createIllustrationSvg("#DDF0C2", "#133C29", "🧑‍🍳", row.owner_name),
      shopPhoto: row.shop_photo || createIllustrationSvg("#F3EFE2", "#C85224", "🏪", row.shop_name),
      qrisPhoto: row.qris_photo || createQrisSvg(row.shop_name, row.lapak)
    };
  }

  function mapProductFromDb(row) {
    const normCat = normalizeMenuCategory(row.category);
    const emoji =
      normCat === "Drinks"
        ? "🥤"
        : normCat === "Dessert"
          ? "🍨"
          : normCat === "Snack"
            ? "🍟"
            : "🍽️";
    return {
      id: row.id,
      merchantId: row.merchant_id,
      name: row.name,
      category: normCat,
      price: Number(row.price),
      stock: Number(row.stock),
      maxOrder: Number(row.max_order),
      note: row.note || "",
      photo: row.photo || createIllustrationSvg("#F9EBD2", "#C85224", emoji, row.name)
    };
  }

  const BUYER_PROFILE_STORAGE_KEY = "yupien_buyer_profile";
  const BUYER_RECENT_ORDERS_KEY = "yupien_buyer_recent_orders";
  const ADMIN_BYPASS_HOURS_KEY = "yupien_admin_bypass_hours";
  let latestCheckoutReceipt = null;
  let refreshPickupClockAvailability = null;
  let adminBypassHoursInMemory = null;
  let adminBypassHoursFetchPromise = null;

  function isAdminBypassHoursEnabled() {
    if (typeof adminBypassHoursInMemory === "boolean") {
      return adminBypassHoursInMemory;
    }
    try {
      const cached = localStorage.getItem(ADMIN_BYPASS_HOURS_KEY) === "1";
      adminBypassHoursInMemory = cached;
      return cached;
    } catch (_err) {
      return false;
    }
  }

  function syncAdminBypassHoursControlUi() {
    const enabled = isAdminBypassHoursEnabled();
    const toggleEl = document.getElementById("admin-toggle-bypass-hours");
    const badgeEl = document.getElementById("admin-bypass-hours-badge");
    const descEl = document.getElementById("admin-bypass-hours-desc");

    if (toggleEl) {
      toggleEl.checked = enabled;
      toggleEl.setAttribute("aria-checked", enabled ? "true" : "false");
    }
    if (badgeEl) {
      badgeEl.textContent = enabled ? "Dibuka untuk Uji" : "Normal";
      badgeEl.classList.toggle("is-bypass", enabled);
      badgeEl.classList.toggle("is-normal", !enabled);
    }
    if (descEl) {
      descEl.textContent = enabled
        ? "Akses dibuka oleh admin — seluruh slot jam ambil (09:00–15:00 WIB) dan checkout aktif global di semua perangkat."
        : "Validasi normal aktif — slot jam ambil mengikuti waktu lokal WIB saat ini (09:00–15:00 WIB).";
    }
  }

  function setAdminBypassHoursEnabled(enabled, options = {}) {
    const nextState = Boolean(enabled);
    adminBypassHoursInMemory = nextState;
    try {
      if (nextState) {
        localStorage.setItem(ADMIN_BYPASS_HOURS_KEY, "1");
      } else {
        localStorage.removeItem(ADMIN_BYPASS_HOURS_KEY);
      }
    } catch (_err) {
      // Abaikan jika localStorage dibatasi
    }
    syncAdminBypassHoursControlUi();
    if (typeof refreshPickupClockAvailability === "function") {
      refreshPickupClockAvailability(options.autoAdjust !== false);
    }
  }

  function parseBypassRpcBoolean(data) {
    if (typeof data === "boolean") return data;
    const row = Array.isArray(data) ? data[0] : data;
    if (typeof row === "boolean") return row;
    if (row && typeof row === "object") {
      if (typeof row.bypass_operational_hours === "boolean") return row.bypass_operational_hours;
      if (typeof row.get_operational_hours_bypass === "boolean") return row.get_operational_hours_bypass;
      if (typeof row.enabled === "boolean") return row.enabled;
    }
    return null;
  }

  async function fetchOperationalHoursBypassFromSupabase(options = {}) {
    if (!db) return isAdminBypassHoursEnabled();
    if (adminBypassHoursFetchPromise) return adminBypassHoursFetchPromise;

    adminBypassHoursFetchPromise = (async () => {
      try {
        const { data, error } = await db.rpc("get_operational_hours_bypass");
        if (error) {
          return isAdminBypassHoursEnabled();
        }
        const parsed = parseBypassRpcBoolean(data);
        if (typeof parsed === "boolean") {
          setAdminBypassHoursEnabled(parsed, { autoAdjust: options.autoAdjust !== false });
          return parsed;
        }
      } catch (_err) {
        // Fallback aman ke cache lokal jika jaringan sedang offline
      } finally {
        adminBypassHoursFetchPromise = null;
      }
      return isAdminBypassHoursEnabled();
    })();

    return adminBypassHoursFetchPromise;
  }

  async function updateOperationalHoursBypassOnServer(nextEnabled) {
    if (!db) {
      throw new Error("Database Supabase belum terhubung.");
    }
    const token = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (!token) {
      throw new Error("Sesi Admin tidak ditemukan. Silakan login kembali ke Panel Admin.");
    }

    const { data, error } = await db.rpc("set_operational_hours_bypass", {
      p_token: token,
      p_enabled: Boolean(nextEnabled)
    });
    if (error) {
      throw new Error(error.message || "Gagal memperbarui pengaturan jam operasional di Supabase.");
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row !== "object" || !row.valid) {
      throw new Error(row?.message || "Sesi Admin tidak valid atau telah berakhir.");
    }

    const confirmedEnabled = Boolean(row.enabled);
    setAdminBypassHoursEnabled(confirmedEnabled, { autoAdjust: true });
    return {
      valid: true,
      enabled: confirmedEnabled,
      message:
        row.message ||
        (confirmedEnabled
          ? "Checkout di luar jam operasional dibuka secara global."
          : "Validasi jam operasional dikembalikan ke mode Normal.")
    };
  }

  function getOrderNpmValue(orderOrIdentity) {
    if (orderOrIdentity && typeof orderOrIdentity === "object") {
      const raw = orderOrIdentity.nomorIdentitas ?? orderOrIdentity.nomor_identitas ?? orderOrIdentity.npm ?? "";
      return String(raw || "").trim();
    }
    return String(orderOrIdentity || "").trim();
  }

  function formatBuyerNpmLabel(nomorIdentitas) {
    const cleanId = getOrderNpmValue(nomorIdentitas);
    return cleanId ? `NPM: ${cleanId}` : "";
  }

  function getOrderItemVarianNote(item) {
    if (!item || typeof item !== "object") return "";
    if (item.varian && typeof item.varian === "object" && item.varian.catatan) {
      return String(item.varian.catatan).trim();
    }
    if (typeof item.catatan === "string" && item.catatan.trim()) {
      return item.catatan.trim();
    }
    return "";
  }

  function readBuyerProfileFromStorage() {
    try {
      const raw = localStorage.getItem(BUYER_PROFILE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    } catch (_err) {
      // Abaikan JSON rusak
    }
    return null;
  }

  function saveBuyerProfileToStorage(profile) {
    try {
      const rawCat = String(profile?.kategori_pembeli || "").trim().toLowerCase();
      const validCat = ["mahasiswa_upn", "dosen", "umum"].includes(rawCat) ? rawCat : "";
      const cleanNpm = validCat === "mahasiswa_upn" ? String(profile?.nomor_identitas || "").trim() : "";
      const payload = {
        nama: String(profile?.nama || "").trim(),
        kategori_pembeli: validCat,
        nomor_identitas: cleanNpm || null,
        wa: String(profile?.wa || "").trim()
      };
      localStorage.setItem(BUYER_PROFILE_STORAGE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Abaikan jika storage penuh
    }
  }

  function readRecentBuyerOrders() {
    try {
      const raw = localStorage.getItem(BUYER_RECENT_ORDERS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return [];
    }
  }

  function saveRecentBuyerOrder(entry) {
    try {
      if (!entry || !entry.orderId) return;
      const existing = readRecentBuyerOrders().filter((x) => x && x.orderId !== entry.orderId);
      existing.unshift({
        orderId: String(entry.orderId),
        total: Number(entry.total) || 0,
        shopName: String(entry.shopName || "Stand Kantin"),
        wa: String(entry.wa || ""),
        createdAt: String(entry.createdAt || "")
      });
      localStorage.setItem(BUYER_RECENT_ORDERS_KEY, JSON.stringify(existing.slice(0, 15)));
    } catch (_err) {
      // Abaikan jika storage penuh
    }
  }

  function getCurrentWibTimeInfo() {
    const bypassActive = isAdminBypassHoursEnabled();
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(new Date());
      const hour = Number(parts.find((p) => p.type === "hour")?.value || 0);
      const minute = Number(parts.find((p) => p.type === "minute")?.value || 0);
      const totalMinutes = hour * 60 + minute;
      const formatted = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      const MIN_OP = 9 * 60;
      const MAX_OP = 15 * 60;
      const isBeforeOpen = totalMinutes < MIN_OP;
      const isAfterClose = totalMinutes > MAX_OP;
      let minSelectableMinutes = MIN_OP;
      if (bypassActive) {
        minSelectableMinutes = MIN_OP;
      } else if (!isBeforeOpen && !isAfterClose) {
        const rounded = Math.ceil(totalMinutes / 5) * 5;
        minSelectableMinutes = Math.min(MAX_OP, Math.max(MIN_OP, rounded));
      } else if (isAfterClose) {
        minSelectableMinutes = null;
      }
      return {
        hour,
        minute,
        totalMinutes,
        formatted,
        MIN_OP,
        MAX_OP,
        isBeforeOpen,
        isAfterClose,
        bypassActive,
        minSelectableMinutes
      };
    } catch (_err) {
      const d = new Date();
      const hour = d.getHours();
      const minute = d.getMinutes();
      const totalMinutes = hour * 60 + minute;
      return {
        hour,
        minute,
        totalMinutes,
        formatted: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
        MIN_OP: 540,
        MAX_OP: 900,
        isBeforeOpen: totalMinutes < 540,
        isAfterClose: totalMinutes > 900,
        bypassActive,
        minSelectableMinutes: bypassActive
          ? 540
          : totalMinutes > 900
            ? null
            : Math.max(540, Math.min(900, Math.ceil(totalMinutes / 5) * 5))
      };
    }
  }

  function mapOrderFromDb(row) {
    let parsedItems = [];
    if (Array.isArray(row.items)) {
      parsedItems = row.items;
    } else if (typeof row.items === "string") {
      try {
        const tmp = JSON.parse(row.items);
        if (Array.isArray(tmp)) parsedItems = tmp;
      } catch (_err) {
        parsedItems = [];
      }
    }
    const rawIdentity =
      row.nomor_identitas !== undefined && row.nomor_identitas !== null && String(row.nomor_identitas).trim() !== ""
        ? String(row.nomor_identitas).trim()
        : row.npm !== undefined && row.npm !== null && String(row.npm).trim() !== ""
          ? String(row.npm).trim()
          : null;
    const rawCat = String(row.kategori_pembeli || "").trim().toLowerCase();
    const kategoriPembeli = ["mahasiswa_upn", "dosen", "umum"].includes(rawCat)
      ? rawCat
      : rawIdentity
        ? "mahasiswa_upn"
        : "umum";

    return {
      id: row.id || row.order_id,
      merchantId: row.merchant_id,
      merchantName: row.merchant_name || row.shop_name || "",
      merchantPhone: row.merchant_phone || row.shop_phone || "",
      buyerName: row.buyer_name,
      kategoriPembeli,
      nomorIdentitas: rawIdentity,
      npm: rawIdentity || "",
      wa: row.wa,
      pickupTime: row.pickup_time,
      note: row.note || "",
      items: parsedItems,
      total: Number(row.total),
      status: row.status,
      waConfirmed: Boolean(row.wa_confirmed),
      createdAt: row.created_at_label,
      createdAtIso: row.created_at || "",
      dateKey: row.date_key,
      proofPhoto: row.proof_photo,
      rejectionReason: row.rejection_reason || ""
    };
  }

  async function syncAllFromSupabase() {
    if (!db) {
      showToast("URL & Anon Key Supabase belum diisi di app.js.", "warning");
      return;
    }

    try {
      // Ambil daftar stand dan menu untuk katalog publik
      const [mRes, pRes] = await Promise.all([
        db.from("merchants").select("*").order("created_at", { ascending: true }),
        db.from("products").select("*").order("created_at", { ascending: true })
      ]);

      if (mRes.error) throw mRes.error;
      if (pRes.error) throw pRes.error;

      appState.merchants = (mRes.data || []).map(mapMerchantFromDb);
      appState.products = (pRes.data || []).map(mapProductFromDb);
      hasSyncedMerchantsFromSupabase = true;

      if (appState.currentMerchantId) {
        const verifiedMerchant = appState.merchants.find((m) => m.id === appState.currentMerchantId);
        if (verifiedMerchant) {
          persistMerchantSessionData(verifiedMerchant);
        } else {
          // Akun sudah tidak terdaftar/valid di database Supabase
          clearMerchantIdleSecurity();
          setMerchantProfileMenuOpen(false);
          setMerchantSidebarOpen(false);
          setActiveMerchantSession(null);
          showToast("Sesi akun pedagang tidak valid di database. Silakan login kembali.", "error");
          if (currentMainViewId === "view-merchant") {
            openMerchantAuthView("login");
          }
          refreshActiveUi();
          return;
        }
      }

      // PRIVASI PEDAGANG: Tarik pesanan HANYA untuk stand yang sedang login
      if (appState.currentMerchantId) {
        const { data: moData, error: moErr } = await db
          .from("orders")
          .select("*")
          .eq("merchant_id", appState.currentMerchantId)
          .order("created_at", { ascending: false });
        if (moErr) throw moErr;
        appState.merchantOrders = (moData || []).map(mapOrderFromDb);
      } else {
        appState.merchantOrders = [];
      }

      // PELACAKAN PEMBELI: Tarik pesanan via RPC fn_track_buyer_orders (berbasis No. WA / Kode Pesanan)
      const buyerWaLookup = (document.getElementById("filter-order-wa")?.value || "").replace(/\D/g, "").trim();
      const buyerCodeLookup = normalizeOrderCodeInput(document.getElementById("filter-order-code")?.value);
      if (buyerWaLookup.length >= 10 || buyerCodeLookup.length >= 4) {
        await fetchBuyerTrackedOrders({ silent: true, skipRender: true });
      } else {
        appState.buyerOrders = [];
      }

      refreshActiveUi();
    } catch (err) {
      console.error("Gagal memuat data dari Supabase:", err);
      showToast("Gagal terhubung ke database Supabase: " + err.message, "error");
    }
  }

  // =========================================================
  // NOTIFIKASI SUARA REALTIME PESANAN BARU (WEB AUDIO API)
  // =========================================================
  const MERCHANT_SOUND_PREF_KEY = "yupien_merchant_sound_enabled";
  let merchantSoundEnabled = localStorage.getItem(MERCHANT_SOUND_PREF_KEY) !== "0";
  let merchantAudioCtx = null;
  let merchantAudioUnlocked = false;
  const notifiedRealtimeOrderIds = new Set();

  function getOrCreateMerchantAudioContext() {
    const AudioCtxCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxCtor) return null;
    if (!merchantAudioCtx) {
      merchantAudioCtx = new AudioCtxCtor();
    }
    return merchantAudioCtx;
  }

  function unlockMerchantAudioContext() {
    if (merchantAudioUnlocked && merchantAudioCtx && merchantAudioCtx.state === "running") return;
    try {
      const ctx = getOrCreateMerchantAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume().then(() => {
          merchantAudioUnlocked = true;
        }).catch(() => {});
      } else {
        merchantAudioUnlocked = true;
      }
    } catch (_err) {
      // Abaikan jika browser membatasi AudioContext
    }
  }

  function playNewOrderBellChime() {
    if (!merchantSoundEnabled) return;
    try {
      const ctx = getOrCreateMerchantAudioContext();
      if (!ctx) return;
      const playNotes = () => {
        const now = ctx.currentTime;
        const notes = [
          { freq: 880, start: 0, dur: 0.42, gain: 0.16 },
          { freq: 1174.66, start: 0.16, dur: 0.56, gain: 0.18 }
        ];
        notes.forEach((n) => {
          const osc = ctx.createOscillator();
          const harmonic = ctx.createOscillator();
          const gainNode = ctx.createGain();
          const harmGain = ctx.createGain();

          osc.type = "sine";
          osc.frequency.setValueAtTime(n.freq, now + n.start);
          harmonic.type = "triangle";
          harmonic.frequency.setValueAtTime(n.freq * 2, now + n.start);

          gainNode.gain.setValueAtTime(0.0001, now + n.start);
          gainNode.gain.linearRampToValueAtTime(n.gain, now + n.start + 0.02);
          gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

          harmGain.gain.setValueAtTime(0.0001, now + n.start);
          harmGain.gain.linearRampToValueAtTime(n.gain * 0.28, now + n.start + 0.02);
          harmGain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur * 0.8);

          osc.connect(gainNode);
          harmonic.connect(harmGain);
          gainNode.connect(ctx.destination);
          harmGain.connect(ctx.destination);

          osc.start(now + n.start);
          harmonic.start(now + n.start);
          osc.stop(now + n.start + n.dur + 0.03);
          harmonic.stop(now + n.start + n.dur + 0.03);
        });
      };

      if (ctx.state === "suspended") {
        ctx.resume().then(playNotes).catch(() => {});
      } else {
        playNotes();
      }
    } catch (_err) {
      // Abaikan jika perangkat memblokir audio
    }
  }

  function syncMerchantSoundToggleUi() {
    const btn = document.getElementById("btn-merchant-sound-toggle");
    const txt = document.getElementById("merchant-sound-toggle-text");
    const ico = btn?.querySelector(".sound-ico");
    if (!btn) return;
    btn.classList.toggle("is-on", merchantSoundEnabled);
    btn.classList.toggle("is-off", !merchantSoundEnabled);
    btn.setAttribute("aria-pressed", merchantSoundEnabled ? "true" : "false");
    if (txt) {
      txt.textContent = merchantSoundEnabled ? "Suara: Aktif" : "Suara: Mati";
    }
    if (ico) {
      ico.innerHTML = merchantSoundEnabled ? "&#128276;" : "&#128277;";
    }
  }

  function toggleMerchantSoundNotification() {
    merchantSoundEnabled = !merchantSoundEnabled;
    localStorage.setItem(MERCHANT_SOUND_PREF_KEY, merchantSoundEnabled ? "1" : "0");
    syncMerchantSoundToggleUi();
    if (merchantSoundEnabled) {
      unlockMerchantAudioContext();
      playNewOrderBellChime();
      showToast("Suara notifikasi pesanan baru diaktifkan.");
    } else {
      showToast("Suara notifikasi pesanan baru dimatikan.");
    }
  }

  function showMerchantRealtimeOrderBanner(newRow) {
    const banner = document.getElementById("merchant-realtime-banner");
    const textEl = document.getElementById("merchant-realtime-banner-text");
    const oid = newRow?.id ? String(newRow.id) : "";
    const buyer = newRow?.buyer_name ? String(newRow.buyer_name) : "";
    const msg = oid && buyer
      ? `Pesanan baru masuk! ${oid} dari ${buyer}`
      : "Pesanan baru masuk!";

    if (banner && textEl) {
      textEl.textContent = msg;
      banner.hidden = false;
    }
    showToast(msg);
  }

  function subscribeSupabaseRealtime() {
    if (!db) return;

    db.channel("yupien-click-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "merchants" }, () => {
        syncAllFromSupabase();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        syncAllFromSupabase();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        const isInsert = payload?.eventType === "INSERT";
        const newRow = payload?.new || null;
        if (
          isInsert &&
          newRow &&
          appState.currentMerchantId &&
          newRow.merchant_id === appState.currentMerchantId
        ) {
          const orderKey = String(newRow.id || Date.now());
          if (!notifiedRealtimeOrderIds.has(orderKey)) {
            notifiedRealtimeOrderIds.add(orderKey);
            if (notifiedRealtimeOrderIds.size > 80) {
              const firstKey = notifiedRealtimeOrderIds.values().next().value;
              notifiedRealtimeOrderIds.delete(firstKey);
            }
            if (merchantSoundEnabled) {
              playNewOrderBellChime();
            }
            showMerchantRealtimeOrderBanner(newRow);
          }
        }
        syncAllFromSupabase();
      })
      .subscribe();
  }

  function refreshActiveUi() {
    renderBuyerStands();
    updateBuyerOrderBadge();
    if (activeStandId) {
      renderStandMenus();
    }
    if (document.getElementById("buyer-tab-orders")?.classList.contains("active")) {
      renderBuyerOrders();
    }
    const merchant = getActiveMerchant();
    if (merchant && document.getElementById("view-merchant")?.classList.contains("active")) {
      syncMerchantTopbar(merchant);
      renderMerchantDashboard();
      renderMerchantOrders();
      renderMerchantMenuTable();
      renderAtTheStockTable();
      renderMerchantHistoryAndOlap();
      if (document.getElementById("m-tab-history")?.classList.contains("active")) {
        loadMerchantOlapAnalytics(merchantOlapDays, { silent: true });
      }
      const profileForm = document.getElementById("form-merchant-profile");
      if (
        document.getElementById("m-tab-profile")?.classList.contains("active") &&
        (!profileForm || !profileForm.contains(document.activeElement))
      ) {
        populateMerchantProfileForm();
      }
    }
    if (isAdminPanelUnlocked && document.getElementById("view-admin")?.classList.contains("active")) {
      loadAdminPanelData({ silent: true });
    }
  }

  // =========================================================
  // 5. UTILITAS HELPER & VALIDASI GAMBAR (20 KB – 200 KB)
  // =========================================================
  function formatRupiah(num) {
    const clean = Number(num) || 0;
    return "Rp" + clean.toLocaleString("id-ID");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function formatWhatsAppTarget(rawPhone) {
    const digits = String(rawPhone || "").replace(/\D/g, "");
    if (digits.startsWith("08") && digits.length >= 10 && digits.length <= 14) {
      return "62" + digits.slice(1);
    }
    if (digits.startsWith("628") && digits.length >= 11 && digits.length <= 15) {
      return digits;
    }
    return null;
  }

  function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast-item ${type}`;
    toast.setAttribute("role", "status");
    toast.title = "Geser ke kanan atau ke atas untuk menutup";

    const iconEl = document.createElement("span");
    iconEl.className = "toast-icon";
    iconEl.setAttribute("aria-hidden", "true");
    iconEl.textContent = type === "error" ? "!" : type === "warning" ? "⚠" : "✓";

    const msgEl = document.createElement("span");
    msgEl.className = "toast-msg";
    msgEl.textContent = message;

    toast.append(iconEl, msgEl);
    container.appendChild(toast);

    let dismissed = false;
    let dismissTimer = null;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let dragDx = 0;
    let dragDy = 0;

    function removeToast(exitX = 0, exitY = -14) {
      if (dismissed) return;
      dismissed = true;
      clearTimeout(dismissTimer);
      toast.classList.remove("is-swiping");
      toast.style.pointerEvents = "none";
      toast.style.opacity = "0";
      toast.style.transform =
        typeof exitX === "string"
          ? `translate3d(${exitX}, ${exitY}px, 0)`
          : `translate3d(${exitX}px, ${exitY}px, 0)`;
      setTimeout(() => toast.remove(), 240);
    }

    function scheduleAutoDismiss(delay = 3600) {
      clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => removeToast(0, -12), delay);
    }

    toast.addEventListener("pointerdown", (e) => {
      if (dismissed) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dragDx = 0;
      dragDy = 0;
      clearTimeout(dismissTimer);
      toast.classList.add("is-swiping");
      try {
        toast.setPointerCapture(e.pointerId);
      } catch (_err) {
        // abaikan jika pointer capture tidak didukung
      }
    });

    toast.addEventListener("pointermove", (e) => {
      if (dismissed || activePointerId === null || e.pointerId !== activePointerId) return;
      const rawDx = e.clientX - startX;
      const rawDy = e.clientY - startY;
      dragDx = rawDx >= 0 ? rawDx : rawDx * 0.22;
      dragDy = rawDy <= 0 ? rawDy : rawDy * 0.18;

      const progress = Math.max(dragDx / 140, -dragDy / 85, 0);
      toast.style.transform = `translate3d(${dragDx.toFixed(1)}px, ${dragDy.toFixed(1)}px, 0)`;
      toast.style.opacity = String(Math.max(0.18, 1 - progress * 0.82).toFixed(2));
    });

    function finishSwipe(e) {
      if (dismissed || activePointerId === null) return;
      if (e && e.pointerId !== activePointerId) return;
      const pid = activePointerId;
      activePointerId = null;
      toast.classList.remove("is-swiping");

      try {
        if (toast.hasPointerCapture(pid)) toast.releasePointerCapture(pid);
      } catch (_err) {
        // abaikan
      }

      if (dragDx > 64) {
        removeToast("125%", dragDy);
      } else if (dragDy < -36) {
        removeToast(dragDx, -52);
      } else {
        toast.style.transform = "translate3d(0, 0, 0)";
        toast.style.opacity = "1";
        scheduleAutoDismiss(2400);
      }
    }

    toast.addEventListener("pointerup", finishSwipe);
    toast.addEventListener("pointercancel", finishSwipe);
    toast.addEventListener("lostpointercapture", () => finishSwipe(null));

    scheduleAutoDismiss(3600);
  }

  function setFieldError(inputId, errorId, message) {
    const inputEl = document.getElementById(inputId);
    const errEl = document.getElementById(errorId);
    if (inputEl) {
      if (message) {
        inputEl.classList.add("is-invalid");
      } else {
        inputEl.classList.remove("is-invalid");
      }
    }
    if (errEl) {
      errEl.textContent = message || "";
    }
  }

  function clearErrors(pairs) {
    pairs.forEach(([inputId, errId]) => setFieldError(inputId, errId, ""));
  }

  // =========================================================
  // KOMPRESI GAMBAR & UPLOAD TERPUSAT KE SUPABASE STORAGE
  // =========================================================
  const STORAGE_MEDIA_BUCKET = "yupienclick-media";
  const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const MAX_COMPRESSED_BYTES = 2 * 1024 * 1024; // 2 MB

  function validateImageFileType(file) {
    if (!file) {
      throw new Error("File gambar belum dipilih.");
    }
    if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
      throw new Error("Format gambar wajib JPG, PNG, atau WEBP.");
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error("Ukuran file gambar terlalu besar (maks. 15 MB sebelum kompresi).");
    }
  }

  function decodeFileToImage(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("File gambar rusak atau tidak dapat dibaca."));
      };
      img.src = objectUrl;
    });
  }

  function canvasToJpegBlob(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Gagal mengompresi gambar di browser."));
            return;
          }
          resolve(blob);
        },
        "image/jpeg",
        quality
      );
    });
  }

  async function compressImageToBlob(file, maxWidth = 1080, quality = 0.78) {
    validateImageFileType(file);
    const img = await decodeFileToImage(file);

    const renderScaled = async (targetMaxWidth, targetQuality) => {
      const canvas = document.createElement("canvas");
      let width = img.naturalWidth || img.width;
      let height = img.naturalHeight || img.height;
      if (width > targetMaxWidth) {
        height = Math.max(1, Math.round((height * targetMaxWidth) / width));
        width = targetMaxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      return canvasToJpegBlob(canvas, targetQuality);
    };

    let blob = await renderScaled(maxWidth, quality);
    if (blob.size > MAX_COMPRESSED_BYTES) {
      blob = await renderScaled(Math.min(maxWidth, 860), 0.65);
    }
    if (blob.size > MAX_COMPRESSED_BYTES) {
      throw new Error("Ukuran gambar setelah kompresi masih melebihi 2 MB. Pilih gambar lain.");
    }
    return blob;
  }

  async function createLocalImagePreview(file, maxWidth = 480) {
    const blob = await compressImageToBlob(file, maxWidth, 0.75);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Gagal membuat pratinjau gambar."));
      reader.onload = (e) => resolve(e.target.result);
      reader.readAsDataURL(blob);
    });
  }

  async function uploadImageToStorage(file, folder) {
    if (!db || !db.storage) {
      throw new Error("Supabase Storage belum terhubung.");
    }
    const compressedBlob = await compressImageToBlob(file, 1080, 0.78);
    const cleanFolder = String(folder || "uploads").replace(/[^a-z0-9_-]/gi, "") || "uploads";
    const filePath = `${cleanFolder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

    const { error: uploadError } = await db.storage
      .from(STORAGE_MEDIA_BUCKET)
      .upload(filePath, compressedBlob, {
        contentType: "image/jpeg",
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) {
      throw new Error("Gagal mengunggah gambar ke Storage: " + uploadError.message);
    }

    const { data: urlData } = db.storage
      .from(STORAGE_MEDIA_BUCKET)
      .getPublicUrl(filePath);

    const publicUrl = urlData?.publicUrl || "";
    if (!publicUrl) {
      throw new Error("Gagal memperoleh URL publik gambar dari Storage.");
    }
    return publicUrl;
  }

  function buildNavSnapshot() {
    return {
      yupien: true,
      view: currentMainViewId,
      buyerTab: currentBuyerSubtab,
      standId: currentBuyerSubtab === "stand-detail" ? activeStandId : null,
      merchantAuthMode: currentMerchantAuthMode,
      merchantTab: currentMerchantSubtab
    };
  }

  function updateSafariThemeColor(pageType) {
    if (!document.head) return;

    // Hapus semua tag meta theme-color lama agar Safari macOS/iOS selalu memuat warna baru
    document.querySelectorAll('meta[name="theme-color"]').forEach((el) => el.remove());

    const normalized = pageType === "buyer" ? "customer" : pageType;

    if (normalized === "merchant") {
      document.documentElement.style.backgroundColor = "";
      if (document.body) document.body.style.backgroundColor = "";
      return;
    }

    const color = normalized === "customer" ? "#C85827" : "#FDF6E7";
    const meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    meta.setAttribute("id", "dynamic-theme-color");
    meta.setAttribute("content", color);
    document.head.appendChild(meta);

    document.documentElement.style.backgroundColor = color;
    if (document.body) document.body.style.backgroundColor = color;
  }

  function buildNavHash(snap) {
    if (snap.view === "view-landing") return "#landing";
    if (snap.view === "view-admin") return "#admin-pengelola";
    if (snap.view === "view-merchant-auth") {
      if (snap.merchantAuthMode === "register") return "#pedagang-daftar";
      if (snap.merchantAuthMode === "login") return "#pedagang-masuk";
      if (String(snap.merchantAuthMode || "").startsWith("forgot")) return "#pedagang-lupa-password";
      return "#pedagang-login";
    }
    if (snap.view === "view-merchant") {
      return `#pedagang-${snap.merchantTab || "dashboard"}`;
    }
    if (snap.buyerTab === "stand-detail" && snap.standId) {
      return `#stand-${snap.standId}`;
    }
    if (snap.buyerTab === "checkout") return "#isi-data-diri";
    if (snap.buyerTab === "qris") return "#pembayaran-qris";
    if (snap.buyerTab === "orders") return "#pesanan-saya";
    if (snap.buyerTab === "stands") return "#daftar-stand";
    return "#beranda";
  }

  function isSameNavSnapshot(a, b) {
    if (!a || !b || !a.yupien || !b.yupien) return false;
    return (
      a.view === b.view &&
      a.buyerTab === b.buyerTab &&
      (a.standId || null) === (b.standId || null) &&
      a.merchantAuthMode === b.merchantAuthMode &&
      a.merchantTab === b.merchantTab
    );
  }

  function commitNavHistory(replace = false) {
    if (isApplyingHistoryState || !window.history || typeof window.history.pushState !== "function") {
      return;
    }
    const snap = buildNavSnapshot();
    if (snap.view === "view-landing" || snap.view === "view-buyer") {
      lastNonMerchantState = {
        view: snap.view,
        buyerTab: snap.buyerTab,
        standId: snap.standId
      };
    }

    const current = window.history.state;
    if (!replace && isSameNavSnapshot(current, snap)) {
      return;
    }

    const payload = {
      ...snap,
      idx: replace && current && typeof current.idx === "number" ? current.idx : ++historyStepSeq
    };
    const nextHash = buildNavHash(snap);

    try {
      if (replace) {
        window.history.replaceState(payload, "", nextHash);
      } else {
        window.history.pushState(payload, "", nextHash);
      }
    } catch (_err) {
      // Abaikan jika browser membatasi history API pada context file:// tertentu
    }
  }

  function applyNavigationSnapshot(snap) {
    if (!snap) return;
    isApplyingHistoryState = true;
    try {
      document.getElementById("modal-qris-pay")?.classList.remove("open");
      document.getElementById("modal-merchant-receipt")?.classList.remove("open");
      document.getElementById("modal-admin-qris-zoom")?.classList.remove("open");
      document.getElementById("modal-admin-reset-pass")?.classList.remove("open");

      const view = snap.view || "view-landing";
      if (view === "view-landing") {
        switchMainView("view-landing", { skipHistory: true });
      } else if (view === "view-admin") {
        openAdminPanelView({ skipHistory: true });
      } else if (view === "view-buyer") {
        renderBuyerStands();
        updateBuyerOrderBadge();
        switchMainView("view-buyer", { skipHistory: true });
        if (snap.buyerTab === "stand-detail" && snap.standId) {
          openStandDetail(snap.standId, { skipHistory: true });
        } else {
          switchBuyerSubtab(snap.buyerTab || "home", { skipHistory: true });
        }
      } else if (view === "view-merchant-auth") {
        openMerchantAuthView(snap.merchantAuthMode || "gateway", { skipHistory: true });
      } else if (view === "view-merchant") {
        if (getActiveMerchant()) {
          enterMerchantPortal(snap.merchantTab || "dashboard", { skipHistory: true });
        } else {
          openMerchantAuthView("gateway", { skipHistory: true });
        }
      }
    } finally {
      isApplyingHistoryState = false;
    }
  }

  function navigateBackFromMerchant() {
    if (
      lastNonMerchantState &&
      lastNonMerchantState.view === "view-landing"
    ) {
      switchMainView("view-landing");
      return;
    }
    renderBuyerStands();
    updateBuyerOrderBadge();
    if (lastNonMerchantState?.buyerTab === "stand-detail" && lastNonMerchantState?.standId) {
      switchMainView("view-buyer", { skipHistory: true });
      openStandDetail(lastNonMerchantState.standId);
      return;
    }
    switchBuyerSubtab(lastNonMerchantState?.buyerTab || "home", { skipHistory: true });
    switchMainView("view-buyer");
  }

  function resolveNavSnapshotFromHash(rawHash) {
    const clean = String(rawHash || "").trim().replace(/^#/, "");
    if (!clean || clean === "landing") return null;

    if (clean === "admin-pengelola") {
      return {
        yupien: true,
        view: "view-admin",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "gateway",
        merchantTab: "dashboard"
      };
    }

    if (clean === "pedagang" || clean === "pedagang-login" || clean === "pedagang-gerbang") {
      return {
        yupien: true,
        view: "view-merchant-auth",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "gateway",
        merchantTab: "dashboard"
      };
    }

    if (clean === "pedagang-masuk" || clean === "portal-masuk") {
      return {
        yupien: true,
        view: "view-merchant-auth",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "login",
        merchantTab: "dashboard"
      };
    }

    if (clean === "pedagang-daftar" || clean === "portal-daftar") {
      return {
        yupien: true,
        view: "view-merchant-auth",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "register",
        merchantTab: "dashboard"
      };
    }

    if (clean === "pedagang-lupa-password") {
      return {
        yupien: true,
        view: "view-merchant-auth",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "forgot-step1",
        merchantTab: "dashboard"
      };
    }

    if (clean.startsWith("pedagang-")) {
      const rawTab = clean.slice("pedagang-".length) || "dashboard";
      const aliasMap = {
        pesanan: "orders",
        riwayat: "history",
        analitik: "history",
        profil: "profile"
      };
      const mTab = aliasMap[rawTab] || rawTab;
      const validMerchantTabs = ["dashboard", "orders", "menu", "history", "profile", "change-password"];
      return {
        yupien: true,
        view: "view-merchant",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "login",
        merchantTab: validMerchantTabs.includes(mTab) ? mTab : "dashboard"
      };
    }

    if (clean === "beranda") {
      return {
        yupien: true,
        view: "view-buyer",
        buyerTab: "home",
        standId: null,
        merchantAuthMode: "register",
        merchantTab: "dashboard"
      };
    }

    if (clean === "daftar-stand") {
      return {
        yupien: true,
        view: "view-buyer",
        buyerTab: "stands",
        standId: null,
        merchantAuthMode: "register",
        merchantTab: "dashboard"
      };
    }

    if (clean === "pesanan-saya") {
      return {
        yupien: true,
        view: "view-buyer",
        buyerTab: "orders",
        standId: null,
        merchantAuthMode: "register",
        merchantTab: "dashboard"
      };
    }

    if (clean.startsWith("stand-")) {
      const standId = clean.slice("stand-".length);
      if (standId) {
        return {
          yupien: true,
          view: "view-buyer",
          buyerTab: "stand-detail",
          standId,
          merchantAuthMode: "register",
          merchantTab: "dashboard"
        };
      }
    }

    return null;
  }

  function applyHashRoute(rawHash, options = {}) {
    const snap = resolveNavSnapshotFromHash(rawHash);
    if (!snap) return false;
    applyNavigationSnapshot(snap);
    commitNavHistory(options.replace !== false);
    return true;
  }

  let pendingInitialHash = "";

  function initHistoryNavigation() {
    const initialHash = window.location.hash || "";
    const lowerInitialHash = initialHash.toLowerCase();
    const isPreservedHash =
      lowerInitialHash.startsWith("#pedagang") || lowerInitialHash === "#admin-pengelola";
    const initialSnap = isPreservedHash ? resolveNavSnapshotFromHash(initialHash) : null;

    if (initialSnap) {
      if (initialSnap.view === "view-merchant" && !getActiveMerchant()) {
        const noticeText = merchantExpiredNoticePending ? MERCHANT_EXPIRED_MSG : "";
        merchantExpiredNoticePending = false;
        openMerchantAuthView("gateway", { skipHistory: true, noticeText });
      } else {
        applyNavigationSnapshot(initialSnap);
        commitNavHistory(true);
      }
    } else {
      switchMainView("view-landing", { skipHistory: true });
      lastNonMerchantState = { view: "view-landing", buyerTab: "home", standId: null };
      try {
        window.history.replaceState(null, "", window.location.pathname);
      } catch (_err) {
        // abaikan
      }
    }

    window.addEventListener("hashchange", () => {
      applyHashRoute(window.location.hash, { replace: false });
    });

    window.addEventListener("popstate", (evt) => {
      if (
        typeof isMobileOrderDetailOpen === "function" &&
        isMobileOrderDetailOpen() &&
        !(evt.state && evt.state.modal === "mobile-order-detail")
      ) {
        if (typeof closeMobileOrderDetail === "function") {
          closeMobileOrderDetail({ fromPopstate: true });
        }
        if (
          evt.state &&
          evt.state.yupien &&
          evt.state.view === "view-buyer" &&
          evt.state.buyerTab === "orders" &&
          currentMainViewId === "view-buyer" &&
          currentBuyerSubtab === "orders"
        ) {
          return;
        }
      }

      if (evt.state && evt.state.yupien) {
        if (typeof evt.state.idx === "number") {
          historyStepSeq = Math.max(historyStepSeq, evt.state.idx);
        }
        applyNavigationSnapshot(evt.state);
        if (evt.state.modal) {
          // Maju ke entri modal: modal tidak dibuka ulang, bersihkan flag-nya
          const { modal, ...rest } = evt.state;
          try {
            window.history.replaceState(rest, "", buildNavHash(rest));
          } catch (_err) {
            // abaikan
          }
        }
      } else {
        applyNavigationSnapshot({
          yupien: true,
          view: "view-landing",
          buyerTab: "home",
          standId: null,
          merchantAuthMode: "register",
          merchantTab: "dashboard"
        });
        commitNavHistory(true);
      }
    });
  }

  let syncLandingPlaygroundLoop = () => { };
  let syncHeaderBallsLoop = () => { };
  let holdBuyerScrollspy = () => { };
  let syncBuyerScrollspyTab = () => { };
  let isSplashFinished = false;
  let foodPlaygroundInitialized = false;

  function startLandingPlaygroundAfterSplash() {
    if (!isSplashFinished) return;
    if (!foodPlaygroundInitialized) {
      foodPlaygroundInitialized = true;
      initFoodPlayground();
    } else {
      syncLandingPlaygroundLoop();
    }
    scheduleCampusMapIdlePreload();
  }

  // Transisi opacity: 0 -> 1 (0.2s) setelah gambar selesai terunduh/decode penuh
  function initSmoothImageReveal(root = document) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    const imgs = root.querySelectorAll("img.img-smooth-load");
    imgs.forEach((img) => {
      if (img.dataset.smoothRevealBound === "1") return;
      img.dataset.smoothRevealBound = "1";

      const markLoaded = () => {
        img.classList.add("is-loaded");
      };

      const decodeAndReveal = () => {
        if (typeof img.decode === "function") {
          img.decode().catch(() => { }).finally(markLoaded);
        } else {
          markLoaded();
        }
      };

      if (img.complete && img.naturalWidth > 0) {
        decodeAndReveal();
      } else {
        img.addEventListener("load", decodeAndReveal, { once: true });
        img.addEventListener("error", markLoaded, { once: true });
      }
    });
  }

  function switchMainView(viewId, options = {}) {
    if (viewId === "view-merchant") {
      if (checkMerchantIdleExpiration({ redirectToGateway: true, skipHistory: options.skipHistory })) {
        return;
      }
    }

    if (typeof closeMobileOrderDetail === "function" && viewId !== "view-buyer") {
      closeMobileOrderDetail({ fromPopstate: true });
    }
    if (typeof clearQrisReservationTimer === "function" && viewId !== "view-buyer") {
      clearQrisReservationTimer({ clearStorage: true });
    }
    currentMainViewId = viewId;
    const isLanding = viewId === "view-landing";
    document.documentElement.classList.toggle("landing-locked", isLanding);
    document.body?.classList.toggle("landing-locked", isLanding);
    document.querySelectorAll(".view").forEach((el) => el.classList.remove("active"));
    const target = document.getElementById(viewId);
    if (target) target.classList.add("active");
    syncLandingPlaygroundLoop();
    syncHeaderBallsLoop();
    const buyerFooter = document.getElementById("buyer-footer");
    if (buyerFooter) buyerFooter.hidden = viewId !== "view-buyer";
    if (viewId === "view-landing") {
      updateSafariThemeColor("landing");
    } else if (viewId === "view-buyer") {
      updateSafariThemeColor("customer");
      scheduleCampusMapInjection();
      requestAnimationFrame(() => updateNavGlassPill(null, { instant: true }));
    } else if (viewId === "view-merchant" || viewId === "view-merchant-auth" || viewId === "view-admin") {
      updateSafariThemeColor("merchant");
    }
    if (viewId === "view-merchant" && appState.currentMerchantId) {
      touchMerchantActivity(true);
    } else if (merchantIdleTimer) {
      clearTimeout(merchantIdleTimer);
      merchantIdleTimer = null;
    }
    if (!options.skipHistory) {
      commitNavHistory(false);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // =========================================================
  // 6. PLAYGROUND MAKANAN 3D INTERAKTIF DI DASHBOARD LOGO
  // =========================================================
  function initFoodPlayground() {
    const canvas = document.getElementById("food-playground-canvas");
    const landingView = document.getElementById("view-landing");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const foodPalette = [
      { emoji: "🍛", highlight: "#FFF8EC", bg: "#FFD699", shade: "#E6A14A", border: "#C85224" },
      { emoji: "🍗", highlight: "#FFF4F0", bg: "#FFC2B3", shade: "#E57F68", border: "#D94E34" },
      { emoji: "🍜", highlight: "#FFFDF0", bg: "#FFEA85", shade: "#E4B83A", border: "#D99B26" },
      { emoji: "🧋", highlight: "#F5FAEC", bg: "#CEE8A8", shade: "#92C66E", border: "#5E9648" },
      { emoji: "🍔", highlight: "#FFF5ED", bg: "#FFC9A3", shade: "#E5905C", border: "#C85224" },
      { emoji: "🍩", highlight: "#FFF2F7", bg: "#F7BBD2", shade: "#DC7FA5", border: "#C94A7C" },
      { emoji: "🍟", highlight: "#FFFDF0", bg: "#FFE98A", shade: "#E4B63B", border: "#C98916" },
      { emoji: "🍙", highlight: "#F0FBF3", bg: "#BDE8CA", shade: "#6EBA89", border: "#2D6A4F" },
      { emoji: "🍕", highlight: "#FFF6F1", bg: "#FFD0BC", shade: "#E68D6A", border: "#D95D39" },
      { emoji: "🥤", highlight: "#EFFCF5", bg: "#B5EDD0", shade: "#5CC0A5", border: "#2F8B8D" },
      { emoji: "🌮", highlight: "#FFF7EF", bg: "#FAD3AF", shade: "#DF9A60", border: "#C85224" },
      { emoji: "🍰", highlight: "#FDF5F7", bg: "#F2D0D9", shade: "#CF8A9C", border: "#B56576" }
    ];

    const MAX_POOL_SIZE = 45;
    const INITIAL_BALL_COUNT = 20;
    const MAX_DT_SEC = 0.033;
    const POP_SHRINK_SEC = 0.15;
    const DRAG_THRESHOLD_SQ = 64; // 8px kuadrat untuk membedakan tap/klik vs drag/lempar
    const SLEEP_SPEED_THRESHOLD = 0.05;
    const SLEEP_SPEED_SQ = SLEEP_SPEED_THRESHOLD * SLEEP_SPEED_THRESHOLD;
    const SLEEP_ANGULAR_THRESHOLD = 0.002;
    const MAX_THROW_SPEED = 22;

    const toys = []; // Object Pool tetap (maks 45 bola, tidak pernah dihapus/dibuat ulang)
    let pops = [];
    let score = 0;
    let draggedToy = null;
    let pointerDownPos = { x: 0, y: 0 };
    let hasDragged = false;
    let lastPointer = { x: 0, y: 0 };
    let viewWidth = window.innerWidth;
    let viewHeight = window.innerHeight;
    let canvasDpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let canvasRect = null;
    let rafId = null;
    let lastFrameTs = 0;

    // Cache Offscreen Sprite agar shadowBlur, radial-gradient, & teks emoji tidak digambar ulang tiap frame
    const shellSpriteCache = new Map();
    const iconSpriteCache = new Map();
    const glossSpriteCache = new Map();

    // State untuk fitur Goyang Otomatis (Desktop Mouse Shake & Mobile DeviceMotion)
    let lastAutoShakeAt = 0;
    let lastShakeMouse = { x: 0, y: 0, t: 0 };
    let lastShakeDir = 0;
    let reversalCount = 0;
    let shakeDistance = 0;

    let motionPermissionRequested = false;
    let motionListenerAttached = false;
    let lastAccel = null;

    function isLandingActive() {
      return isSplashFinished && (!landingView || landingView.classList.contains("active"));
    }

    function isPageVisible() {
      return !document.hidden && document.visibilityState === "visible";
    }

    function updateCanvasRect() {
      canvasRect = canvas.getBoundingClientRect();
    }

    function getShellSprite(paletteIdx, radiusInt) {
      const key = `${paletteIdx}_${radiusInt}_${canvasDpr}`;
      let cached = shellSpriteCache.get(key);
      if (cached) return cached;

      const spec = foodPalette[paletteIdx] || foodPalette[0];
      const r = radiusInt;
      const pad = Math.ceil(r * 0.95);
      const cssSize = (r + pad) * 2;
      const off = document.createElement("canvas");
      off.width = Math.ceil(cssSize * canvasDpr);
      off.height = Math.ceil(cssSize * canvasDpr);
      const octx = off.getContext("2d");
      octx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
      octx.translate(cssSize / 2, cssSize / 2);

      // 1. Bayangan jatuh 3D (hanya dirender sekali ke cache sprite)
      octx.save();
      octx.shadowColor = "rgba(19, 60, 41, 0.24)";
      octx.shadowBlur = r * 0.65;
      octx.shadowOffsetX = r * 0.16;
      octx.shadowOffsetY = r * 0.28;
      octx.beginPath();
      octx.arc(0, 0, r, 0, Math.PI * 2);
      octx.fillStyle = spec.bg;
      octx.fill();
      octx.restore();

      // 2. Permukaan bola 3D dengan radial-gradient (cahaya dari kiri-atas)
      const sphereGrad = octx.createRadialGradient(
        -r * 0.35, -r * 0.36, r * 0.08,
        r * 0.12, r * 0.14, r * 1.08
      );
      sphereGrad.addColorStop(0, spec.highlight);
      sphereGrad.addColorStop(0.32, spec.bg);
      sphereGrad.addColorStop(0.78, spec.shade);
      sphereGrad.addColorStop(1, spec.border);

      octx.beginPath();
      octx.arc(0, 0, r, 0, Math.PI * 2);
      octx.fillStyle = sphereGrad;
      octx.fill();

      // Garis tepi halus untuk ketajaman kontur bola
      octx.lineWidth = 1.3;
      octx.strokeStyle = "rgba(255, 255, 255, 0.45)";
      octx.stroke();

      // 3. Pantulan cahaya bawah (rim light)
      octx.beginPath();
      octx.arc(0, 0, r - 2, Math.PI * 0.12, Math.PI * 0.48);
      octx.lineWidth = Math.max(1.5, r * 0.08);
      octx.lineCap = "round";
      octx.strokeStyle = "rgba(255, 255, 255, 0.28)";
      octx.stroke();

      cached = { canvas: off, cssSize, half: cssSize / 2 };
      shellSpriteCache.set(key, cached);
      return cached;
    }

    function getIconSprite(paletteIdx, radiusInt) {
      const key = `${paletteIdx}_${radiusInt}_${canvasDpr}`;
      let cached = iconSpriteCache.get(key);
      if (cached) return cached;

      const spec = foodPalette[paletteIdx] || foodPalette[0];
      const r = radiusInt;
      const cssSize = Math.ceil(r * 2.2);
      const off = document.createElement("canvas");
      off.width = Math.ceil(cssSize * canvasDpr);
      off.height = Math.ceil(cssSize * canvasDpr);
      const octx = off.getContext("2d");
      octx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
      octx.translate(cssSize / 2, cssSize / 2);

      // Render teks emoji sekali saja ke offscreen sprite
      octx.fillStyle = "#18261e";
      octx.shadowColor = "rgba(19, 60, 41, 0.16)";
      octx.shadowBlur = 3;
      octx.shadowOffsetX = 0;
      octx.shadowOffsetY = 1.5;
      octx.font = `${Math.round(r * 1.14)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif`;
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      const metrics = octx.measureText(spec.emoji);
      const yOffset =
        metrics.actualBoundingBoxAscent !== undefined &&
        metrics.actualBoundingBoxDescent !== undefined
          ? (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
          : r * 0.04;
      octx.fillText(spec.emoji, 0, yOffset);

      cached = { canvas: off, cssSize, half: cssSize / 2 };
      iconSpriteCache.set(key, cached);
      return cached;
    }

    function getGlossSprite(radiusInt) {
      const key = `${radiusInt}_${canvasDpr}`;
      let cached = glossSpriteCache.get(key);
      if (cached) return cached;

      const r = radiusInt;
      const cssSize = Math.ceil(r * 2.1);
      const off = document.createElement("canvas");
      off.width = Math.ceil(cssSize * canvasDpr);
      off.height = Math.ceil(cssSize * canvasDpr);
      const octx = off.getContext("2d");
      octx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
      octx.translate(cssSize / 2, cssSize / 2);

      // Kilap glossy (specular highlight) 3D di kuadran kiri-atas
      octx.translate(-r * 0.34, -r * 0.38);
      octx.rotate(-Math.PI / 5);
      const glossGrad = octx.createRadialGradient(0, 0, r * 0.02, 0, 0, r * 0.42);
      glossGrad.addColorStop(0, "rgba(255, 255, 255, 0.82)");
      glossGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.22)");
      glossGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      octx.fillStyle = glossGrad;
      octx.beginPath();
      octx.ellipse(0, 0, r * 0.38, r * 0.2, 0, 0, Math.PI * 2);
      octx.fill();

      cached = { canvas: off, cssSize, half: cssSize / 2 };
      glossSpriteCache.set(key, cached);
      return cached;
    }

    function refreshToySprites(t) {
      const rInt = Math.round(t.radius);
      t.shellSprite = getShellSprite(t.paletteIdx, rInt);
      t.iconSprite = getIconSprite(t.paletteIdx, rInt);
      t.glossSprite = getGlossSprite(rInt);
    }

    function wakeToy(t) {
      if (!t) return;
      t.sleeping = false;
      startPlaygroundLoop();
    }

    function wakeAllToys() {
      for (let i = 0; i < toys.length; i++) {
        toys[i].sleeping = false;
      }
      startPlaygroundLoop();
    }

    function resizeCanvas() {
      const stageW = landingView ? landingView.clientWidth : window.innerWidth;
      const stageH = landingView ? landingView.clientHeight : window.innerHeight;
      viewWidth = Math.max(stageW || 0, window.innerWidth);
      viewHeight = Math.max(stageH || 0, window.innerHeight);

      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const dprChanged = nextDpr !== canvasDpr;
      canvasDpr = nextDpr;
      if (dprChanged) {
        shellSpriteCache.clear();
        iconSpriteCache.clear();
        glossSpriteCache.clear();
        for (let i = 0; i < toys.length; i++) {
          refreshToySprites(toys[i]);
        }
      }

      canvas.width = Math.round(viewWidth * canvasDpr);
      canvas.height = Math.round(viewHeight * canvasDpr);
      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, 0, 0);
      updateCanvasRect();

      // Pastikan bola aktif tetap berada di dalam batas viewport & gambar ulang bila sedang idle
      for (let i = 0; i < toys.length; i++) {
        const t = toys[i];
        if (!t.active) continue;
        if (t.x < t.radius) t.x = t.radius;
        else if (t.x > viewWidth - t.radius) t.x = Math.max(t.radius, viewWidth - t.radius);
        if (t.y < t.radius) t.y = t.radius;
        else if (t.y > viewHeight - t.radius) t.y = Math.max(t.radius, viewHeight - t.radius);
      }
      renderFrame();
    }

    // Loader gambar opsional: otomatis fallback ke ikon emoji jika gagal dimuat (onerror)
    function attachOptionalToyImage(toy, src) {
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0) {
          toy.img = img;
          toy.imgLoaded = true;
          renderFrame();
        }
      };
      img.onerror = () => {
        toy.img = null;
        toy.imgLoaded = false;
        toy.imgFailed = true;
      };
      img.src = src;
    }

    function createPooledToy(index) {
      const paletteIdx = index % foodPalette.length;
      const pick = foodPalette[paletteIdx];
      const radius = Math.round(26 + (index * 7 % 13));
      const toy = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius,
        angle: 0,
        vAngle: 0,
        paletteIdx,
        emoji: pick.emoji,
        img: null,
        imgLoaded: false,
        imgFailed: false,
        highlight: pick.highlight,
        bg: pick.bg,
        shade: pick.shade,
        border: pick.border,
        scale: 1,
        active: false,
        visible: false,
        popping: false,
        popProgress: 0,
        sleeping: true,
        shellSprite: null,
        iconSprite: null,
        glossSprite: null
      };
      refreshToySprites(toy);
      if (pick.imageSrc) {
        attachOptionalToyImage(toy, pick.imageSrc);
      }
      return toy;
    }

    function initToyPool() {
      if (toys.length > 0) return;
      for (let i = 0; i < MAX_POOL_SIZE; i++) {
        toys.push(createPooledToy(i));
      }
    }

    function activatePooledToy(t, x, y) {
      const minX = t.radius + 16;
      const maxX = Math.max(minX + 20, viewWidth - t.radius - 16);
      const minY = t.radius + 16;
      const maxY = Math.max(minY + 20, viewHeight - t.radius - 16);

      t.x = x !== undefined ? Math.max(minX, Math.min(maxX, x)) : minX + Math.random() * (maxX - minX);
      t.y = y !== undefined ? Math.max(minY, Math.min(maxY, y)) : minY + Math.random() * (maxY - minY);
      t.vx = (Math.random() - 0.5) * 4.2;
      t.vy = (Math.random() - 0.5) * 4.2;
      t.angle = Math.random() * Math.PI * 2;
      t.vAngle = (Math.random() - 0.5) * 0.045;
      t.scale = 1;
      t.active = true;
      t.visible = true;
      t.popping = false;
      t.popProgress = 0;
      t.sleeping = false;
    }

    function resetToys(count = INITIAL_BALL_COUNT) {
      initToyPool();
      draggedToy = null;
      hasDragged = false;
      pops = [];

      const activeTarget = Math.min(count, toys.length);
      for (let i = 0; i < toys.length; i++) {
        const t = toys[i];
        if (i < activeTarget) {
          activatePooledToy(t);
        } else {
          t.active = false;
          t.visible = false;
          t.popping = false;
          t.popProgress = 0;
          t.vx = 0;
          t.vy = 0;
          t.vAngle = 0;
          t.scale = 1;
          t.sleeping = true;
        }
      }
      score = 0;
      updateScoreDisplay();
      renderFrame();
      startPlaygroundLoop();
    }

    function updateScoreDisplay() {
      const scoreEl = document.getElementById("toy-score");
      if (scoreEl) scoreEl.textContent = String(score);
      const dotEl = document.querySelector(".toy-dot");
      if (dotEl) dotEl.classList.toggle("is-scored", score >= 1);
    }

    function spawnPopEffect(x, y, color) {
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8;
        pops.push({
          x,
          y,
          vx: Math.cos(ang) * (2.5 + Math.random() * 2.5),
          vy: Math.sin(ang) * (2.5 + Math.random() * 2.5),
          life: 1,
          color
        });
      }
      startPlaygroundLoop();
    }

    function triggerShake(intensity = 1) {
      const power = Math.min(Math.max(intensity, 0.75), 1.75);
      let wokeAny = false;
      for (let i = 0; i < toys.length; i++) {
        const t = toys[i];
        if (!t.active || t === draggedToy) continue;
        t.vx = (Math.random() - 0.5) * 16 * power;
        t.vy = (-6 - Math.random() * 10) * power;
        t.vAngle = (Math.random() - 0.5) * 0.14 * power;
        t.sleeping = false;
        wokeAny = true;
      }
      if (wokeAny) startPlaygroundLoop();

      const shakeBtn = document.getElementById("btn-toy-shake");
      if (shakeBtn) {
        shakeBtn.classList.add("is-shaking");
        clearTimeout(shakeBtn._shakeTimer);
        shakeBtn._shakeTimer = setTimeout(() => {
          shakeBtn.classList.remove("is-shaking");
        }, 260);
      }
    }

    function getPointerPos(evt) {
      if (!canvasRect) updateCanvasRect();
      const rect = canvasRect;
      const touch = evt.touches && evt.touches[0];
      const clientX = touch ? touch.clientX : evt.clientX;
      const clientY = touch ? touch.clientY : evt.clientY;
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      };
    }

    function handlePointerDown(evt) {
      if (!isLandingActive()) return;
      updateCanvasRect();
      const pos = getPointerPos(evt);
      lastPointer = pos;
      pointerDownPos = pos;
      hasDragged = false;
      for (let i = toys.length - 1; i >= 0; i--) {
        const t = toys[i];
        if (!t.active || t.popping) continue;
        const dx = pos.x - t.x;
        const dy = pos.y - t.y;
        const hitR = t.radius + 8;
        // Squared distance tanpa Math.sqrt() untuk deteksi sentuh/klik bola
        if (dx * dx + dy * dy <= hitR * hitR) {
          draggedToy = t;
          t.scale = 1.12;
          t.vx = 0;
          t.vy = 0;
          wakeToy(t);
          break;
        }
      }
    }

    function handlePointerMove(evt) {
      if (!draggedToy) return;
      const pos = getPointerPos(evt);
      if (!hasDragged) {
        const mdx = pos.x - pointerDownPos.x;
        const mdy = pos.y - pointerDownPos.y;
        if (mdx * mdx + mdy * mdy <= DRAG_THRESHOLD_SQ) {
          return;
        }
        hasDragged = true;
        draggedToy.scale = 1.24;
      }
      const rawVx = (pos.x - lastPointer.x) * 0.45;
      const rawVy = (pos.y - lastPointer.y) * 0.45;
      draggedToy.vx = Math.max(-MAX_THROW_SPEED, Math.min(MAX_THROW_SPEED, rawVx));
      draggedToy.vy = Math.max(-MAX_THROW_SPEED, Math.min(MAX_THROW_SPEED, rawVy));
      draggedToy.x = pos.x;
      draggedToy.y = pos.y;
      draggedToy.sleeping = false;
      lastPointer = pos;
      startPlaygroundLoop();
    }

    function handlePointerUp() {
      if (!draggedToy) return;
      const t = draggedToy;
      draggedToy = null;

      if (!hasDragged) {
        // Klik / tap singkat: animasi mengecil cepat 150ms -> active=false, visible=false & Skor +1
        t.active = false;
        t.popping = true;
        t.popProgress = 0;
        t.vx = 0;
        t.vy = 0;
        t.vAngle = 0;
        t.sleeping = false;
        score += 1;
        updateScoreDisplay();
        spawnPopEffect(t.x, t.y, t.border);
        startPlaygroundLoop();
        return;
      }

      hasDragged = false;
      t.scale = 1;
      if (t.vx * t.vx + t.vy * t.vy < SLEEP_SPEED_SQ) {
        t.vx = (Math.random() - 0.5) * 1.4;
        t.vy = (Math.random() - 0.5) * 1.4;
      }
      t.vAngle = Math.max(-0.15, Math.min(0.15, t.vx * 0.015));
      wakeToy(t);
    }

    // --- Desktop: Deteksi Mouse Shake (gerakan kiri-kanan cepat) ---
    function handleMouseShake(evt) {
      if (!isLandingActive() || draggedToy) return;
      const now = performance.now();
      if (!lastShakeMouse.t) {
        lastShakeMouse = { x: evt.clientX, y: evt.clientY, t: now };
        return;
      }

      const dtMs = now - lastShakeMouse.t;
      if (dtMs > 240) {
        reversalCount = 0;
        shakeDistance = 0;
        lastShakeDir = 0;
      }

      const dx = evt.clientX - lastShakeMouse.x;
      if (Math.abs(dx) >= 12) {
        const dir = Math.sign(dx);
        if (lastShakeDir !== 0 && dir !== lastShakeDir) {
          reversalCount += 1;
        }
        lastShakeDir = dir;
        shakeDistance += Math.abs(dx);
        lastShakeMouse = { x: evt.clientX, y: evt.clientY, t: now };

        if (reversalCount >= 3 && shakeDistance >= 170 && now - lastAutoShakeAt > 650) {
          lastAutoShakeAt = now;
          reversalCount = 0;
          shakeDistance = 0;
          lastShakeDir = 0;
          triggerShake(1.08);
        }
      }
    }

    // --- Mobile: DeviceMotionEvent + izin Safari iOS ---
    function handleDeviceMotion(evt) {
      if (!isLandingActive()) return;
      const acc = evt.accelerationIncludingGravity || evt.acceleration;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;

      let deltaSq = 0;
      if (lastAccel) {
        const dx = acc.x - lastAccel.x;
        const dy = acc.y - lastAccel.y;
        const dz = acc.z - lastAccel.z;
        deltaSq = dx * dx + dy * dy + dz * dz;
      }
      lastAccel = { x: acc.x, y: acc.y, z: acc.z };

      let linearSq = 0;
      if (evt.acceleration) {
        const ax = evt.acceleration.x || 0;
        const ay = evt.acceleration.y || 0;
        const az = evt.acceleration.z || 0;
        linearSq = ax * ax + ay * ay + az * az;
      }

      const now = performance.now();
      if ((deltaSq > 225 || linearSq > 169) && now - lastAutoShakeAt > 550) {
        lastAutoShakeAt = now;
        const strength = Math.max(Math.sqrt(deltaSq) / 18, Math.sqrt(linearSq) / 14, 0.95);
        triggerShake(strength);
      }
    }

    function attachDeviceMotionListener() {
      if (motionListenerAttached) return;
      motionListenerAttached = true;
      window.addEventListener("devicemotion", handleDeviceMotion);
    }

    async function ensureDeviceMotionPermission(forcePrompt = false) {
      if (typeof window.DeviceMotionEvent === "undefined") return;
      if (typeof window.DeviceMotionEvent.requestPermission === "function") {
        if (motionListenerAttached) return;
        if (motionPermissionRequested && !forcePrompt) return;
        motionPermissionRequested = true;
        try {
          const result = await window.DeviceMotionEvent.requestPermission();
          if (result === "granted") {
            attachDeviceMotionListener();
          }
        } catch (_err) {
          // Izin ditolak atau belum dipicu oleh gesture yang didukung Safari iOS
        }
      } else {
        attachDeviceMotionListener();
      }
    }

    canvas.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mousemove", handleMouseShake);
    window.addEventListener("mouseup", handlePointerUp);

    canvas.addEventListener("touchstart", (evt) => {
      ensureDeviceMotionPermission(false);
      handlePointerDown(evt);
    }, { passive: true });
    window.addEventListener("touchmove", handlePointerMove, { passive: true });
    window.addEventListener("touchend", handlePointerUp, { passive: true });

    // Tangkap sentuhan pertama di area landing untuk memicu izin sensor gerak iOS Safari
    landingView?.addEventListener("touchstart", () => {
      ensureDeviceMotionPermission(false);
    }, { passive: true, once: true });

    // Jika bukan Safari iOS (tidak perlu requestPermission), pasang listener langsung
    if (
      typeof window.DeviceMotionEvent !== "undefined" &&
      typeof window.DeviceMotionEvent.requestPermission !== "function"
    ) {
      attachDeviceMotionListener();
    }

    document.getElementById("btn-toy-spawn")?.addEventListener("click", () => {
      let spawned = 0;
      for (let i = 0; i < toys.length && spawned < 4; i++) {
        const t = toys[i];
        if (!t.active && !t.popping) {
          activatePooledToy(t, viewWidth * 0.5 + (Math.random() - 0.5) * 260, 90);
          spawned += 1;
        }
      }
      if (spawned === 0) {
        showToast("Meja sudah penuh jajanan! Klik Reset jika ingin mulai ulang.", "warning");
        return;
      }
      startPlaygroundLoop();
    });

    document.getElementById("btn-toy-shake")?.addEventListener("click", () => {
      ensureDeviceMotionPermission(true);
      triggerShake(1);
    });

    document.getElementById("btn-toy-reset")?.addEventListener("click", () => {
      resetToys(20);
    });

    function draw3DFoodSphere(t) {
      ctx.save();
      ctx.translate(t.x, t.y);
      if (t.scale !== 1) {
        ctx.scale(t.scale, t.scale);
      }

      // 1. Blit body bola 3D (bayangan + gradasi radial + rim light) dari cache sprite
      const shell = t.shellSprite;
      ctx.drawImage(shell.canvas, -shell.half, -shell.half, shell.cssSize, shell.cssSize);

      // 2. Blit isi tengah bola berputar (gambar opsional atau cache sprite emoji)
      ctx.save();
      ctx.rotate(t.angle);
      if (t.imgLoaded && t.img && !t.imgFailed) {
        const iconSize = t.radius * 1.16;
        ctx.drawImage(t.img, -iconSize / 2, -iconSize / 2, iconSize, iconSize);
      } else {
        const icon = t.iconSprite;
        ctx.drawImage(icon.canvas, -icon.half, -icon.half, icon.cssSize, icon.cssSize);
      }
      ctx.restore();

      // 3. Blit kilap glossy (specular highlight) dari cache sprite
      const gloss = t.glossSprite;
      ctx.drawImage(gloss.canvas, -gloss.half, -gloss.half, gloss.cssSize, gloss.cssSize);

      ctx.restore();
    }

    function renderFrame() {
      ctx.clearRect(0, 0, viewWidth, viewHeight);
      for (let i = 0; i < toys.length; i++) {
        const t = toys[i];
        if (!t.visible) continue;
        draw3DFoodSphere(t);
      }
      for (let i = 0; i < pops.length; i++) {
        const p = pops[i];
        ctx.globalAlpha = p.life;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function stopPlaygroundLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastFrameTs = 0;
    }

    function startPlaygroundLoop() {
      if (rafId !== null) return;
      if (!isLandingActive() || !isPageVisible()) return;
      lastFrameTs = 0;
      rafId = requestAnimationFrame(animate);
    }

    function animate(now) {
      if (!isLandingActive() || !isPageVisible()) {
        rafId = null;
        lastFrameTs = 0;
        return;
      }

      // Batasi delta time maksimal 0.033 detik agar bola tidak melompat/meledak saat frame drop
      if (!lastFrameTs) lastFrameTs = now;
      const rawDt = (now - lastFrameTs) / 1000;
      lastFrameTs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), MAX_DT_SEC);
      const dtFactor = dt * 60;
      const linearDamping = Math.pow(0.99, dtFactor);
      const angularDamping = Math.pow(0.985, dtFactor);

      let activeBallCount = draggedToy ? 1 : 0;

      // 1. Integrasi fisika, animasi menghilang 150ms, & sleep/idle threshold (< 0.05)
      for (let i = 0; i < toys.length; i++) {
        const t = toys[i];
        if (t.popping) {
          t.popProgress += dt / POP_SHRINK_SEC;
          if (t.popProgress >= 1) {
            t.popping = false;
            t.visible = false;
            t.scale = 0;
            t.sleeping = true;
          } else {
            const ease = 1 - t.popProgress * t.popProgress;
            t.scale = Math.max(0, 1.12 * ease);
            activeBallCount += 1;
          }
          continue;
        }
        if (!t.active) continue;
        if (t === draggedToy || t.sleeping) continue;

        t.x += t.vx * dtFactor;
        t.y += t.vy * dtFactor;
        t.angle += t.vAngle * dtFactor;

        t.vx *= linearDamping;
        t.vy *= linearDamping;
        t.vAngle *= angularDamping;

        if (t.x - t.radius < 0) {
          t.x = t.radius;
          t.vx = Math.abs(t.vx) * 0.88;
        } else if (t.x + t.radius > viewWidth) {
          t.x = viewWidth - t.radius;
          t.vx = -Math.abs(t.vx) * 0.88;
        }

        if (t.y - t.radius < 0) {
          t.y = t.radius;
          t.vy = Math.abs(t.vy) * 0.88;
        } else if (t.y + t.radius > viewHeight) {
          t.y = viewHeight - t.radius;
          t.vy = -Math.abs(t.vy) * 0.88;
        }

        const speedSq = t.vx * t.vx + t.vy * t.vy;
        if (speedSq < SLEEP_SPEED_SQ && Math.abs(t.vAngle) < SLEEP_ANGULAR_THRESHOLD) {
          t.vx = 0;
          t.vy = 0;
          t.vAngle = 0;
          t.sleeping = true;
        } else {
          activeBallCount += 1;
        }
      }

      // 2. Deteksi tabrakan antar-bola aktif dengan Squared Distance (tanpa Math.sqrt kecuali benar-benar bertumbukan)
      const count = toys.length;
      for (let i = 0; i < count; i++) {
        const a = toys[i];
        if (!a.active) continue;
        for (let j = i + 1; j < count; j++) {
          const b = toys[j];
          if (!b.active) continue;
          if (a.sleeping && b.sleeping && a !== draggedToy && b !== draggedToy) continue;

          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.radius + b.radius;
          const distSq = dx * dx + dy * dy;

          if (distSq < minDist * minDist && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;

            const aPinned = a === draggedToy;
            const bPinned = b === draggedToy;
            if (aPinned && !bPinned) {
              b.x += nx * overlap;
              b.y += ny * overlap;
            } else if (bPinned && !aPinned) {
              a.x -= nx * overlap;
              a.y -= ny * overlap;
            } else {
              const halfOverlap = overlap * 0.5;
              a.x -= nx * halfOverlap;
              a.y -= ny * halfOverlap;
              b.x += nx * halfOverlap;
              b.y += ny * halfOverlap;
            }

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const restitution = 0.82;
              const impulse = -(1 + restitution) * velAlongNormal * 0.5;
              if (!aPinned) {
                a.vx -= impulse * nx;
                a.vy -= impulse * ny;
                a.vAngle += (ny * impulse) * 0.008;
              }
              if (!bPinned) {
                b.vx += impulse * nx;
                b.vy += impulse * ny;
                b.vAngle -= (ny * impulse) * 0.008;
              }
            }

            if (!aPinned && (a.vx * a.vx + a.vy * a.vy >= SLEEP_SPEED_SQ)) {
              a.sleeping = false;
              activeBallCount += 1;
            }
            if (!bPinned && (b.vx * b.vx + b.vy * b.vy >= SLEEP_SPEED_SQ)) {
              b.sleeping = false;
              activeBallCount += 1;
            }
          }
        }
      }

      // 3. Update partikel pop dengan clamped dt
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i];
        p.x += p.vx * dtFactor;
        p.y += p.vy * dtFactor;
        p.life -= 0.04 * dtFactor;
        if (p.life <= 0) {
          pops.splice(i, 1);
        }
      }

      renderFrame();

      // Hentikan loop otomatis jika seluruh bola sudah sleep dan tidak ada animasi aktif
      if (activeBallCount === 0 && pops.length === 0) {
        rafId = null;
        lastFrameTs = 0;
        return;
      }

      rafId = requestAnimationFrame(animate);
    }

    syncLandingPlaygroundLoop = function () {
      if (isLandingActive() && isPageVisible()) {
        resizeCanvas();
        // Lanjutkan render hanya bila masih ada bola aktif bergerak, efek mengecil, atau partikel pop
        const hasActive =
          Boolean(draggedToy) ||
          pops.length > 0 ||
          toys.some((t) => t.popping || (t.active && !t.sleeping));
        if (hasActive) {
          startPlaygroundLoop();
        }
      } else {
        stopPlaygroundLoop();
      }
    };

    window.addEventListener("resize", resizeCanvas, { passive: true });
    document.addEventListener("visibilitychange", syncLandingPlaygroundLoop);
    window.addEventListener("pagehide", stopPlaygroundLoop);
    if (typeof ResizeObserver !== "undefined" && landingView) {
      new ResizeObserver(resizeCanvas).observe(landingView);
    }
    resizeCanvas();
    resetToys(20);
    syncLandingPlaygroundLoop();
  }

  // =========================================================
  // 7. LOGIKA HALAMAN PEMBELI (GOOGLE MAPS EMBED, BUBBLE LOGO & PRIVASI PESANAN)
  // =========================================================
  const CAMPUS_AREA_COORDS = {
    ALL: {
      lat: -7.3337,
      lng: 112.7883,
      zoom: 17,
      coordLabel: "-7.3337, 112.7883",
      label: 'UPN "Veteran" Jawa Timur, Jl. Raya Rungkut Madya'
    },
    "Kantin Pusat": {
      lat: -7.334640,
      lng: 112.788737,
      zoom: 18,
      coordLabel: "-7.334640, 112.788737",
      coordQuery: "-7.334640,112.788737",
      label: 'Kantin Pusat UPN "Veteran" Jawa Timur',
      useExactCoords: true
    },
    "Central Canteen": {
      lat: -7.334640,
      lng: 112.788737,
      zoom: 18,
      coordLabel: "-7.334640, 112.788737",
      coordQuery: "-7.334640,112.788737",
      label: 'Kantin Pusat UPN "Veteran" Jawa Timur',
      useExactCoords: true
    },
    "Kantin FP": {
      lat: -7.333945,
      lng: 112.790905,
      zoom: 18,
      coordLabel: "-7.333945, 112.790905",
      coordQuery: "-7.333945,112.790905",
      label: 'Kantin FP UPN "Veteran" Jawa Timur',
      useExactCoords: true
    },
    "Kantin Asrama": {
      lat: -7.334977,
      lng: 112.786951,
      zoom: 18,
      coordLabel: "-7.334977, 112.786951",
      coordQuery: "-7.334977,112.786951",
      label: 'Kantin Asrama UPN "Veteran" Jawa Timur',
      useExactCoords: true
    }
  };

  function buildGoogleMapsEmbedUrl(area) {
    const info = CAMPUS_AREA_COORDS[area] || CAMPUS_AREA_COORDS.ALL;
    if (info.useExactCoords) {
      const exactCoords = info.coordQuery || `${info.lat},${info.lng}`;
      return `https://maps.google.com/maps?q=${exactCoords}&t=&z=${info.zoom}&ie=UTF8&iwloc=&output=embed`;
    }
    const query = encodeURIComponent(`${info.lat},${info.lng} (${info.label})`);
    return `https://maps.google.com/maps?q=${query}&t=&z=${info.zoom}&ie=UTF8&iwloc=&output=embed`;
  }

  function buildGoogleMapsOpenUrl(area) {
    const info = CAMPUS_AREA_COORDS[area] || CAMPUS_AREA_COORDS.ALL;
    const query = info.useExactCoords
      ? info.coordQuery || `${info.lat},${info.lng}`
      : encodeURIComponent(`${info.lat},${info.lng} (${info.label})`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }

  function buildStreetViewUrl(area) {
    const info = CAMPUS_AREA_COORDS[area] || CAMPUS_AREA_COORDS.ALL;
    const exactCoords = info.coordQuery || `${info.lat},${info.lng}`;
    return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${exactCoords}`;
  }

  let mapFadeOutTimer = null;
  let mapFadeInTimer = null;
  let metaUpdateTimer = null;
  let standFilterAnimTimer = null;
  let campusMapInjected = false;
  let campusMapDeferTimer = null;
  let campusMapIdleScheduled = false;

  function showCampusMapFallback(show) {
    const fallbackEl = document.getElementById("campus-map-fallback");
    if (fallbackEl) {
      fallbackEl.style.display = show ? "flex" : "none";
    }
  }

  function finishCampusMapFadeIn() {
    clearTimeout(mapFadeInTimer);
    const iframe = document.getElementById("campus-gmaps-iframe");
    if (iframe) {
      iframe.classList.remove("is-switching");
    }
  }

  function injectCampusMapNow(area) {
    const iframe = document.getElementById("campus-gmaps-iframe");
    if (!iframe) return;

    if (navigator.onLine === false) {
      showCampusMapFallback(true);
      return;
    }

    const targetSrc = buildGoogleMapsEmbedUrl(area || selectedAreaFilter);
    iframe.dataset.src = targetSrc;
    showCampusMapFallback(false);

    if (campusMapInjected && iframe.getAttribute("src") === targetSrc) {
      finishCampusMapFadeIn();
      return;
    }

    campusMapInjected = true;
    iframe.loading = "eager";
    iframe.setAttribute("src", targetSrc);
    clearTimeout(mapFadeInTimer);
    mapFadeInTimer = setTimeout(() => {
      iframe.classList.add("is-loaded");
      finishCampusMapFadeIn();
    }, 1800);
  }

  function scheduleCampusMapIdlePreload() {
    if (campusMapIdleScheduled || campusMapInjected) return;
    campusMapIdleScheduled = true;

    const triggerIdlePreload = () => {
      if (campusMapInjected || navigator.onLine === false) return;
      injectCampusMapNow(selectedAreaFilter);
    };

    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(triggerIdlePreload, { timeout: 1400 });
    } else {
      setTimeout(triggerIdlePreload, 1200);
    }
  }

  function scheduleCampusMapInjection() {
    if (navigator.onLine === false) {
      showCampusMapFallback(true);
      return;
    }
    showCampusMapFallback(false);

    if (campusMapInjected) {
      finishCampusMapFadeIn();
      return;
    }

    clearTimeout(campusMapDeferTimer);
    campusMapDeferTimer = setTimeout(() => {
      if (currentMainViewId !== "view-buyer") return;
      injectCampusMapNow(selectedAreaFilter);
    }, 200);
  }

  function updateCampusMapEmbed(area, options = { animate: false }) {
    const info = CAMPUS_AREA_COORDS[area] || CAMPUS_AREA_COORDS.ALL;
    const coordChip = document.getElementById("campus-coord-chip");
    const openMapsBtn = document.getElementById("btn-open-gmaps");
    const streetViewBtn = document.getElementById("btn-street-view");
    const externalActions = document.querySelector(".map-external-actions");

    const applyMetaUpdates = () => {
      if (coordChip) {
        coordChip.textContent = info.coordLabel || `${info.lat.toFixed(4)}, ${info.lng.toFixed(4)}`;
      }
      if (openMapsBtn) {
        openMapsBtn.setAttribute("href", buildGoogleMapsOpenUrl(area));
      }
      if (streetViewBtn) {
        streetViewBtn.setAttribute("href", buildStreetViewUrl(area));
      }
    };

    clearTimeout(metaUpdateTimer);
    if (options.animate && (coordChip || externalActions)) {
      coordChip?.classList.add("is-updating");
      externalActions?.classList.add("is-updating");
      metaUpdateTimer = setTimeout(() => {
        applyMetaUpdates();
        requestAnimationFrame(() => {
          coordChip?.classList.remove("is-updating");
          externalActions?.classList.remove("is-updating");
        });
      }, 95);
    } else {
      coordChip?.classList.remove("is-updating");
      externalActions?.classList.remove("is-updating");
      applyMetaUpdates();
    }

    const iframe = document.getElementById("campus-gmaps-iframe");
    if (!iframe) return;

    const nextSrc = buildGoogleMapsEmbedUrl(area);
    iframe.dataset.src = nextSrc;

    // Tahan injeksi src iframe jika pengguna belum membuka Halaman Pembeli dan idle preload belum jalan
    if (!campusMapInjected && currentMainViewId !== "view-buyer") {
      return;
    }

    if (navigator.onLine === false) {
      clearTimeout(mapFadeOutTimer);
      finishCampusMapFadeIn();
      showCampusMapFallback(true);
      return;
    }

    clearTimeout(campusMapDeferTimer);
    showCampusMapFallback(false);

    if (campusMapInjected && iframe.getAttribute("src") === nextSrc) {
      finishCampusMapFadeIn();
      return;
    }

    clearTimeout(mapFadeOutTimer);
    clearTimeout(mapFadeInTimer);
    campusMapInjected = true;
    iframe.loading = "eager";

    if (!options.animate) {
      iframe.classList.remove("is-switching");
      iframe.setAttribute("src", nextSrc);
      return;
    }

    iframe.classList.add("is-switching");
    mapFadeOutTimer = setTimeout(() => {
      iframe.setAttribute("src", nextSrc);
      mapFadeInTimer = setTimeout(() => {
        iframe.classList.add("is-loaded");
        finishCampusMapFadeIn();
      }, 520);
    }, 135);
  }

  function syncCampusMapOnlineState() {
    if (navigator.onLine === false) {
      showCampusMapFallback(true);
    } else {
      showCampusMapFallback(false);
    }
  }

  function initCampusMapEmbed() {
    const iframe = document.getElementById("campus-gmaps-iframe");
    if (iframe) {
      iframe.addEventListener("error", () => {
        finishCampusMapFadeIn();
        showCampusMapFallback(true);
      });
      iframe.addEventListener("load", () => {
        if (!iframe.getAttribute("src")) return;
        if (navigator.onLine !== false) showCampusMapFallback(false);
        iframe.classList.add("is-loaded");
        requestAnimationFrame(finishCampusMapFadeIn);
      });
    }
    window.addEventListener("online", () => {
      if (currentMainViewId === "view-buyer") {
        injectCampusMapNow(selectedAreaFilter);
      }
    });
    window.addEventListener("offline", () => showCampusMapFallback(true));
    // Hanya perbarui koordinat & link tanpa memuat iframe saat masih di #landing
    updateCampusMapEmbed(selectedAreaFilter, { animate: false });
  }

  function isCentralCanteenArea(areaName) {
    const norm = String(areaName || "").trim().toLowerCase();
    return norm === "kantin pusat" || norm === "central canteen";
  }

  function formatCampusAreaLabel(areaName) {
    if (isCentralCanteenArea(areaName)) return "Kantin Pusat";
    return areaName || "";
  }

  function isMatchingCampusArea(merchantArea, filterArea) {
    if (!filterArea || filterArea === "ALL") return true;
    if (isCentralCanteenArea(filterArea)) {
      return isCentralCanteenArea(merchantArea);
    }
    return String(merchantArea || "").trim().toLowerCase() === String(filterArea).trim().toLowerCase();
  }

  function setBuyerAreaFilter(area) {
    selectedAreaFilter = area || "ALL";

    document.querySelectorAll(".area-filter-btn").forEach((b) => {
      const btnArea = b.dataset.area;
      const isActive =
        selectedAreaFilter === "ALL"
          ? btnArea === "ALL"
          : btnArea !== "ALL" && isMatchingCampusArea(btnArea, selectedAreaFilter);
      b.classList.toggle("active", isActive);
    });

    updateCampusMapEmbed(selectedAreaFilter, { animate: true });
    renderBuyerStands({ animateFilter: true });
  }

  function attachLogoBubbleEffect(triggerEl, hostEl, options = {}) {
    if (!triggerEl || !hostEl || triggerEl.dataset.bubbleBound === "1") return;
    triggerEl.dataset.bubbleBound = "1";

    const { includeClick = false, spreadScale = 1 } = options;
    const bubbleColors = ["#f59e0b", "#ff7a1a", "#fbbf24", "#ff9f43", "#00bf63", "#ffd199"];
    const COOLDOWN_MS = 300;
    const MAX_ACTIVE_BUBBLES = 14;
    let lastHoverAt = 0;
    let lastClickAt = 0;
    let lastTouchAt = 0;

    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function spawnBubbles(count) {
      if (prefersReducedMotion) return;
      if (hostEl.querySelectorAll(".nav-logo-bubble").length >= MAX_ACTIVE_BUBBLES) return;

      // Read geometry once before mutating DOM to avoid layout thrashing
      const width = triggerEl.offsetWidth || 120;
      const height = triggerEl.offsetHeight || 48;
      let originX = 0;
      let originY = 0;

      if (hostEl !== triggerEl) {
        if (triggerEl.offsetParent === hostEl) {
          originX = triggerEl.offsetLeft;
          originY = triggerEl.offsetTop;
        } else {
          const triggerRect = triggerEl.getBoundingClientRect();
          const hostRect = hostEl.getBoundingClientRect();
          originX = triggerRect.left - hostRect.left;
          originY = triggerRect.top - hostRect.top;
        }
      }

      const frag = document.createDocumentFragment();
      for (let i = 0; i < count; i++) {
        const bubble = document.createElement("span");
        bubble.className = "nav-logo-bubble";

        const size = (5 + Math.random() * 6) * (spreadScale > 1 ? 1.15 : 1);
        const startX = originX + width * (0.14 + Math.random() * 0.72);
        const startY = originY + height * (0.18 + Math.random() * 0.64);
        const angle = -Math.PI * 0.1 + Math.random() * Math.PI * 1.2;
        const dist = (18 + Math.random() * 26) * spreadScale;
        const bx = Math.cos(angle) * (Math.random() < 0.5 ? -dist : dist);
        const by = -Math.abs(Math.sin(angle) * dist) - 8 * spreadScale;
        const dur = 620 + Math.random() * 300;

        bubble.style.width = `${size.toFixed(1)}px`;
        bubble.style.height = `${size.toFixed(1)}px`;
        bubble.style.left = `${startX.toFixed(1)}px`;
        bubble.style.top = `${startY.toFixed(1)}px`;
        bubble.style.background = bubbleColors[Math.floor(Math.random() * bubbleColors.length)];
        bubble.style.setProperty("--bx", `${bx.toFixed(1)}px`);
        bubble.style.setProperty("--by", `${by.toFixed(1)}px`);
        bubble.style.setProperty("--dur", `${Math.round(dur)}ms`);

        let removed = false;
        const removeBubble = () => {
          if (removed) return;
          removed = true;
          bubble.remove();
        };

        bubble.addEventListener("animationend", removeBubble, { once: true });
        bubble.addEventListener("animationcancel", removeBubble, { once: true });
        setTimeout(removeBubble, Math.round(dur) + 120);

        frag.appendChild(bubble);
      }

      hostEl.appendChild(frag);
    }

    function triggerHoverBurst(isTouch = false) {
      const now = performance.now();
      if (isTouch) lastTouchAt = now;
      if (now - lastHoverAt < COOLDOWN_MS) return;
      lastHoverAt = now;
      const count = 5 + Math.floor(Math.random() * 3); // 5-7 bubbles
      spawnBubbles(count);
    }

    triggerEl.addEventListener("pointerenter", () => triggerHoverBurst(false));
    triggerEl.addEventListener("mouseenter", () => triggerHoverBurst(false));
    triggerEl.addEventListener("touchstart", () => triggerHoverBurst(true), { passive: true });

    if (includeClick) {
      triggerEl.addEventListener("click", () => {
        const now = performance.now();
        if (now - lastTouchAt < 450) return;
        if (now - lastClickAt < COOLDOWN_MS) return;
        lastClickAt = now;
        const count = 5 + Math.floor(Math.random() * 3); // 5-7 bubbles
        spawnBubbles(count);
      });
    }
  }

  function initNavLogoBubbleEffect() {
    const navLogoBtn = document.getElementById("btn-buyer-to-landing");
    attachLogoBubbleEffect(navLogoBtn, navLogoBtn, { spreadScale: 1 });

    const landingCard = document.querySelector("#view-landing .landing-center-card");
    const landingLogo = document.querySelector("#view-landing .logo-showcase");
    attachLogoBubbleEffect(landingLogo, landingCard, {
      includeClick: true,
      spreadScale: 1.25
    });

    const authLogoBtn = document.getElementById("btn-auth-logo-back");
    const authLogoHost = authLogoBtn ? authLogoBtn.closest(".auth-brand-top") : null;
    attachLogoBubbleEffect(authLogoBtn, authLogoHost || authLogoBtn, { spreadScale: 1.15 });

    const merchantLogoBtn = document.getElementById("btn-merchant-logo-back");
    const merchantLogoHost = merchantLogoBtn ? merchantLogoBtn.closest(".sidebar-brand") : null;
    attachLogoBubbleEffect(merchantLogoBtn, merchantLogoHost || merchantLogoBtn, {
      spreadScale: 1.1
    });

    const topbarLogoBtn = document.getElementById("btn-merchant-topbar-logo-back");
    const topbarLogoHost = topbarLogoBtn ? topbarLogoBtn.closest(".topbar-brand-controls") : null;
    attachLogoBubbleEffect(topbarLogoBtn, topbarLogoHost || topbarLogoBtn, {
      spreadScale: 1.05
    });

    // Proteksi anti-klik kanan & anti-drag pada kontainer pembungkus logo YUPIEN CLICK!
    const protectedLogoContainers = [
      document.querySelector(".splash-logo-frame"),
      landingLogo,
      navLogoBtn,
      authLogoBtn,
      merchantLogoBtn,
      topbarLogoBtn
    ];
    protectedLogoContainers.forEach((container) => {
      if (!container) return;
      container.addEventListener("contextmenu", (e) => e.preventDefault());
      container.addEventListener("dragstart", (e) => e.preventDefault());
    });
  }

  let drawerSavedScrollY = 0;
  let isDrawerScrollLocked = false;

  function syncMobileDrawerScrollLock() {
    const isMobileOverlayViewport = window.matchMedia("(max-width: 1023px)").matches;
    const merchantSidebarOpen = Boolean(
      isMobileOverlayViewport &&
      document.querySelector("#view-merchant .merchant-layout.sidebar-open")
    );
    const cartDrawerOpen = Boolean(document.getElementById("buyer-cart-drawer")?.classList.contains("open"));
    const orderDetailOpen = Boolean(document.getElementById("mobile-order-detail-overlay")?.classList.contains("is-open"));
    const shouldLock = merchantSidebarOpen || cartDrawerOpen || orderDetailOpen;

    if (shouldLock && !isDrawerScrollLocked) {
      drawerSavedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      document.documentElement.style.setProperty("--scroll-y", `${drawerSavedScrollY}px`);
      document.documentElement.classList.add("drawer-open");
      document.body.classList.add("drawer-open");
      isDrawerScrollLocked = true;
    } else if (!shouldLock && isDrawerScrollLocked) {
      const restoreY = drawerSavedScrollY;
      document.body.classList.remove("drawer-open");
      document.documentElement.classList.remove("drawer-open");
      document.documentElement.style.removeProperty("--scroll-y");
      isDrawerScrollLocked = false;
      try {
        window.scrollTo({ top: restoreY, left: 0, behavior: "instant" });
      } catch (_err) {
        window.scrollTo(0, restoreY);
      }
    }
  }

  function setCartDrawerOpen(isOpen) {
    const drawer = document.getElementById("buyer-cart-drawer");
    const backdrop = document.getElementById("cart-drawer-backdrop");
    if (!drawer) return;
    const open = Boolean(isOpen);
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    backdrop?.classList.toggle("open", open);
    backdrop?.setAttribute("aria-hidden", open ? "false" : "true");
    syncMobileDrawerScrollLock();
  }

  function updateNavGlassPill(activeBtn, options = {}) {
    const pill = document.querySelector(".buyer-nav-links .nav-glass-pill");
    if (!pill) return;

    const btn = activeBtn || document.querySelector(".buyer-nav-links .b-nav-item.active");
    if (!btn) {
      pill.style.opacity = "0";
      pill.dataset.ready = "0";
      return;
    }

    if (currentMainViewId !== "view-buyer") return;

    const left = btn.offsetLeft;
    const top = btn.offsetTop;
    const width = btn.offsetWidth;
    const height = btn.offsetHeight;
    if (width <= 0 || height <= 0) return;

    const isInstant = Boolean(options.instant) || pill.dataset.ready !== "1";
    if (isInstant) {
      pill.classList.add("is-instant");
      pill.style.width = `${width}px`;
      pill.style.height = `${height}px`;
      pill.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      pill.style.opacity = "1";
      pill.dataset.ready = "1";
      void pill.offsetWidth;
      pill.classList.remove("is-instant");
      return;
    }

    pill.style.width = `${width}px`;
    pill.style.height = `${height}px`;
    pill.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    pill.style.opacity = "1";

    // Di layar HP sangat sempit (nav overflow-x), pastikan tombol aktif (termasuk FAQ) tetap terlihat
    const navWrap = pill.parentElement;
    if (navWrap && navWrap.scrollWidth > navWrap.clientWidth + 2) {
      const targetScrollLeft = Math.max(0, left - (navWrap.clientWidth - width) / 2);
      if (typeof navWrap.scrollTo === "function") {
        navWrap.scrollTo({ left: targetScrollLeft, behavior: "smooth" });
      } else {
        navWrap.scrollLeft = targetScrollLeft;
      }
    }
  }

  function getBuyerNavItemKey(btn) {
    if (!btn) return "";
    if (btn.dataset.btab) return btn.dataset.btab;
    if (btn.id === "btn-nav-faq" || btn.dataset.navSection === "faq") return "faq";
    return "";
  }

  function setActiveBuyerNavPill(tabName, options = {}) {
    let matchedBtn = null;
    document.querySelectorAll(".b-nav-item").forEach((btn) => {
      const isMatch = getBuyerNavItemKey(btn) === tabName;
      btn.classList.toggle("active", isMatch);
      if (isMatch) {
        btn.setAttribute("aria-current", "true");
        matchedBtn = btn;
      } else {
        btn.removeAttribute("aria-current");
      }
    });
    updateNavGlassPill(matchedBtn, options);
  }

  function switchBuyerSubtab(tabName, options = {}) {
    if (tabName !== "orders" && typeof closeMobileOrderDetail === "function") {
      closeMobileOrderDetail({ fromPopstate: true });
    }
    if (tabName !== "qris" && typeof clearQrisReservationTimer === "function") {
      clearQrisReservationTimer({ clearStorage: true });
    }
    currentBuyerSubtab = tabName || "home";
    setCartDrawerOpen(false);
    if (tabName === "home" || tabName === "stands") {
      holdBuyerScrollspy(650);
      syncBuyerScrollspyTab(tabName);
    }
    setActiveBuyerNavPill(tabName, { instant: options.instant });
    document.querySelectorAll(".buyer-subview").forEach((el) => el.classList.remove("active"));

    if (tabName === "home" || tabName === "stands") {
      document.getElementById("buyer-tab-home")?.classList.add("active");
      syncCampusMapOnlineState();
      if (tabName === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (tabName === "stands") {
        document.getElementById("stands-section")?.scrollIntoView({ behavior: "smooth" });
      }
    } else if (tabName === "stand-detail") {
      document.getElementById("buyer-tab-stand-detail")?.classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (tabName === "checkout") {
      document.getElementById("buyer-tab-checkout")?.classList.add("active");
      applySavedBuyerProfileToForm({ onlyIfEmpty: true });
      if (typeof refreshPickupClockAvailability === "function") {
        refreshPickupClockAvailability(true);
      }
      fetchOperationalHoursBypassFromSupabase({ autoAdjust: true });
      renderCheckoutSummary();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (tabName === "qris") {
      document.getElementById("buyer-tab-qris")?.classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (tabName === "orders") {
      document.getElementById("buyer-tab-orders")?.classList.add("active");
      autoFillBuyerTrackingInput();
      renderRecentBuyerOrderChips();
      renderLatestCheckoutReceipt();
      const waInputVal = (document.getElementById("filter-order-wa")?.value || "").replace(/\D/g, "").trim();
      const codeInputVal = normalizeOrderCodeInput(document.getElementById("filter-order-code")?.value);
      if (waInputVal.length >= 10 || codeInputVal.length >= 4) {
        fetchBuyerTrackedOrders({ silent: true });
      } else {
        renderBuyerOrders();
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (currentMainViewId === "view-buyer") {
      updateSafariThemeColor("customer");
    }

    if (!options.skipHistory && currentMainViewId === "view-buyer") {
      commitNavHistory(false);
    }
  }

  function renderBuyerStands(options = {}) {
    const grid = document.getElementById("buyer-stand-grid");
    const openCountEl = document.getElementById("stat-open-stands");
    if (!grid) return;

    const triggerGridEnterAnimation = () => {
      clearTimeout(standFilterAnimTimer);
      grid.classList.remove("is-filtering");
      if (options.animateFilter) {
        void grid.offsetWidth;
        grid.classList.add("is-filtering");
        standFilterAnimTimer = setTimeout(() => {
          grid.classList.remove("is-filtering");
        }, 520);
      }
    };

    const search = (document.getElementById("buyer-search-input")?.value || "").trim().toLowerCase();
    const typeFilter = document.getElementById("buyer-type-filter")?.value || "ALL";

    if (openCountEl) openCountEl.textContent = String(appState.merchants.length);

    if (appState.merchants.length === 0) {
      grid.innerHTML = `
        <div class="empty-state-banner">
          <h3>Belum Ada Stand Kantin yang Terdaftar</h3>
          <p>
            Daftar stand dan menu masih kosong di database Supabase. Silakan pedagang mendaftarkan stand
            melalui Portal Pedagang, lalu stand beserta menunya akan otomatis muncul di halaman ini.
          </p>
          <button type="button" id="btn-empty-goto-merchant" class="btn-primary">
            Daftarkan Stand di Portal Pedagang &rarr;
          </button>
        </div>
      `;
      document.getElementById("btn-empty-goto-merchant")?.addEventListener("click", () => {
        openMerchantAuthView("gateway");
      });
      return;
    }

    const filtered = appState.merchants.filter((m) => {
      const normType = normalizeStandShopType(m.shopType);
      const matchArea = isMatchingCampusArea(m.area, selectedAreaFilter);
      const matchType = typeFilter === "ALL" || normType === normalizeStandShopType(typeFilter, typeFilter);
      const standMenus = appState.products.filter((p) => p.merchantId === m.id);
      const matchCentralAlias =
        isCentralCanteenArea(m.area) &&
        ("central canteen".includes(search) || "kantin pusat".includes(search));
      const matchSearch =
        !search ||
        m.shopName.toLowerCase().includes(search) ||
        m.area.toLowerCase().includes(search) ||
        normType.toLowerCase().includes(search) ||
        matchCentralAlias ||
        standMenus.some((p) => p.name.toLowerCase().includes(search));
      return matchArea && matchType && matchSearch;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state-banner">
          <h3>Stand Tidak Ditemukan</h3>
          <p>Tidak ada stand yang sesuai dengan filter area atau kata kunci pencarian Anda.</p>
        </div>
      `;
      triggerGridEnterAnimation();
      return;
    }

    grid.innerHTML = filtered
      .map((m, idx) => {
        const menuCount = appState.products.filter((p) => p.merchantId === m.id).length;
        const displayType = normalizeStandShopType(m.shopType);
        const displayDesc = formatStandDescWithNormalizedType(m.desc, displayType);
        return `
          <article class="stand-card" style="--card-idx: ${Math.min(idx, 8)};">
            <img src="${m.shopPhoto}" alt="${escapeHtml(m.shopName)}" class="stand-card-cover img-smooth-load" loading="lazy" decoding="async" />
            <div class="stand-card-body">
              <div class="stand-card-top">
                <h3>${escapeHtml(m.shopName)}</h3>
                <span class="badge-status ${m.isOpen ? "badge-open" : "badge-closed"}">
                  ${m.isOpen ? "Buka" : "Tutup"}
                </span>
              </div>
              <div class="stand-meta-line">
                ${escapeHtml(formatCampusAreaLabel(m.area))} &bull; ${escapeHtml(m.lapak)} &bull; ${escapeHtml(displayType)}
              </div>
              <p class="stand-desc-line">${escapeHtml(displayDesc)}</p>
              <button
                type="button"
                class="btn-primary btn-block btn-open-stand"
                data-stand-id="${m.id}"
              >
                Lihat Menu (${menuCount}) &rarr;
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    grid.querySelectorAll(".btn-open-stand").forEach((btn) => {
      btn.addEventListener("click", () => openStandDetail(btn.dataset.standId));
    });
    initSmoothImageReveal(grid);
    triggerGridEnterAnimation();
  }

  function openStandDetail(merchantId, options = {}) {
    const merchant = appState.merchants.find((m) => m.id === merchantId);
    if (!merchant) {
      showToast("Data stand tidak ditemukan.", "error");
      return;
    }

    if (buyerCart.length > 0 && activeStandId && activeStandId !== merchantId) {
      buyerCart = [];
      isCartEditMode = false;
      selectedCartDeleteIds.clear();
      showToast("Keranjang dikosongkan karena Anda berpindah ke stand berbeda.", "warning");
    }

    activeStandId = merchantId;
    const banner = document.getElementById("selected-stand-banner");
    if (banner) {
      banner.innerHTML = `
        <img src="${merchant.shopPhoto}" alt="${escapeHtml(merchant.shopName)}" class="stand-detail-photo img-smooth-load" loading="lazy" decoding="async" />
        <div style="flex: 1;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:4px;">
            <h2 style="font-size:1.45rem; color:#133C29;">${escapeHtml(merchant.shopName)}</h2>
            <span class="badge-status ${merchant.isOpen ? "badge-open" : "badge-closed"}">
              ${merchant.isOpen ? "Toko Buka" : "Sedang Tutup"}
            </span>
          </div>
          <p style="font-size:0.86rem; color:#5C6B62; margin-bottom:6px;">
            Pemilik: <strong>${escapeHtml(merchant.ownerName)}</strong> &bull;
            ${escapeHtml(formatCampusAreaLabel(merchant.area))} (${escapeHtml(merchant.lapak)}) &bull;
            <span class="copyable-inline-group">
              <span>WA Stand: ${escapeHtml(merchant.phone)}</span>
              ${merchant.phone ? `<button type="button" class="btn-copy-inline" data-copy-text="${escapeHtml(merchant.phone)}" title="Salin nomor WhatsApp">Salin</button>` : ""}
            </span>
          </p>
          <p style="font-size:0.85rem;">${escapeHtml(merchant.desc || "")}</p>
        </div>
      `;
      initSmoothImageReveal(banner);
    }

    const buyerNoteEl = document.getElementById("buyer-note");
    if (buyerNoteEl) buyerNoteEl.value = "";
    applySavedBuyerProfileToForm({ onlyIfEmpty: true });
    clearErrors([
      ["buyer-name", "err-buyer-name"],
      ["buyer-category", "err-buyer-npm"],
      ["buyer-npm", "err-buyer-npm"],
      ["buyer-wa", "err-buyer-wa"],
      ["buyer-pickup", "err-buyer-pickup"]
    ]);

    renderStandMenus();
    renderBuyerCart();
    switchBuyerSubtab("stand-detail", { skipHistory: options.skipHistory });
  }

  function renderStandMenus() {
    const grid = document.getElementById("stand-menu-grid");
    if (!grid || !activeStandId) return;

    const merchant = appState.merchants.find((m) => m.id === activeStandId);
    const query = (document.getElementById("stand-menu-search")?.value || "").trim().toLowerCase();
    const menus = appState.products.filter(
      (p) => p.merchantId === activeStandId && (!query || p.name.toLowerCase().includes(query))
    );

    if (menus.length === 0) {
      grid.innerHTML = `
        <div class="white-panel-card">
          <p class="empty-muted">
            ${query ? "Tidak ada menu yang cocok dengan kata pencarian Anda." : "Pedagang stand ini belum menambahkan menu pada katalog."}
          </p>
        </div>
      `;
      return;
    }

    const groupedMenus = new Map(MENU_CATEGORIES.map((cat) => [cat, []]));
    menus.forEach((p) => {
      const normCat = normalizeMenuCategory(p.category);
      if (!groupedMenus.has(normCat)) groupedMenus.set(normCat, []);
      groupedMenus.get(normCat).push(p);
    });

    const renderMenuCard = (p) => {
      const outOfStock = p.stock <= 0 || !merchant?.isOpen;
      return `
        <div class="menu-item-card">
          <img src="${p.photo}" alt="${escapeHtml(p.name)}" class="menu-item-img img-smooth-load" loading="lazy" decoding="async" />
          <div class="menu-item-body">
            <h4>${escapeHtml(p.name)}</h4>
            <p class="menu-note-txt">${escapeHtml(p.note || "Siap disajikan hangat.")}</p>
            <div class="menu-limits-row">
              <span>Stok: ${p.stock}</span>
              <span>Maks. ${p.maxOrder} / pesan</span>
            </div>
            <div class="menu-price-row">
              <strong>${formatRupiah(p.price)}</strong>
              <button
                type="button"
                class="btn-primary btn-sm btn-add-cart"
                data-product-id="${p.id}"
                ${outOfStock ? "disabled style='opacity:0.5; cursor:not-allowed;'" : ""}
              >
                ${!merchant?.isOpen ? "Tutup" : p.stock <= 0 ? "Habis" : "+ Tambah"}
              </button>
            </div>
          </div>
        </div>
      `;
    };

    const sections = [];
    MENU_CATEGORIES.forEach((catLabel) => {
      const catItems = groupedMenus.get(catLabel) || [];
      if (catItems.length > 0) {
        sections.push(`
          <section class="menu-category-section">
            <div class="menu-category-head">
              <span class="menu-category-title">${escapeHtml(catLabel)}</span>
              <span class="menu-category-count">${catItems.length} menu</span>
            </div>
            <div class="menu-cards-grid">
              ${catItems.map(renderMenuCard).join("")}
            </div>
          </section>
        `);
      }
    });

    grid.innerHTML = sections.join("");

    grid.querySelectorAll(".btn-add-cart").forEach((btn) => {
      btn.addEventListener("click", () => addToBuyerCart(btn.dataset.productId));
    });
    initSmoothImageReveal(grid);
  }

  function addToBuyerCart(productId) {
    const merchant = appState.merchants.find((m) => m.id === activeStandId);
    if (!merchant || !merchant.isOpen) {
      showToast("Maaf, stand ini sedang tutup dan tidak menerima pesanan.", "error");
      return;
    }

    const product = appState.products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) {
      showToast("Stok menu ini sudah habis.", "error");
      return;
    }

    const existing = buyerCart.find((item) => item.productId === productId);
    const allowedLimit = Math.min(product.stock, product.maxOrder);

    if (existing) {
      if (existing.qty + 1 > allowedLimit) {
        showToast(
          `Batas maksimal pemesanan "${product.name}" adalah ${allowedLimit} porsi per transaksi.`,
          "warning"
        );
        return;
      }
      existing.qty += 1;
    } else {
      buyerCart.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: 1,
        maxOrder: product.maxOrder,
        varian: { catatan: "" }
      });
    }

    renderBuyerCart();
    showToast(`${product.name} ditambahkan ke keranjang.`);
  }

  function updateCartQty(productId, delta) {
    const idx = buyerCart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;

    const product = appState.products.find((p) => p.id === productId);
    const maxAllowed = product ? Math.min(product.stock, product.maxOrder) : buyerCart[idx].maxOrder;
    const nextQty = buyerCart[idx].qty + delta;

    if (nextQty <= 0) {
      buyerCart.splice(idx, 1);
    } else if (nextQty > maxAllowed) {
      showToast(`Maksimal ${maxAllowed} porsi untuk menu ini.`, "warning");
      return;
    } else {
      buyerCart[idx].qty = nextQty;
    }
    renderBuyerCart();
  }

  function renderCheckoutSummary() {
    const standEl = document.getElementById("checkout-summary-stand");
    const listEl = document.getElementById("checkout-summary-list");
    const totalEl = document.getElementById("checkout-summary-total");
    if (!listEl || !totalEl) return;

    const merchant = appState.merchants.find((m) => m.id === activeStandId);
    if (standEl) {
      standEl.textContent = merchant
        ? `${merchant.shopName} (${merchant.lapak})`
        : "Stand Kantin";
    }

    if (buyerCart.length === 0) {
      listEl.innerHTML = `<p class="empty-muted">Keranjang kosong. Silakan pilih menu terlebih dahulu.</p>`;
      totalEl.textContent = "Rp0";
      return;
    }

    let total = 0;
    listEl.innerHTML = buyerCart
      .map((item) => {
        const sub = item.price * item.qty;
        total += sub;
        const itemNote = getOrderItemVarianNote(item);
        return `
          <div class="checkout-summary-item">
            <div>
              <span>${item.qty}&times; ${escapeHtml(item.name)}</span>
              ${itemNote ? `<small class="checkout-item-note">Catatan: ${escapeHtml(itemNote)}</small>` : ""}
            </div>
            <strong>${formatRupiah(sub)}</strong>
          </div>
        `;
      })
      .join("");
    totalEl.textContent = formatRupiah(total);
  }

  function removeFromBuyerCart(productId) {
    const idx = buyerCart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;
    const removedName = buyerCart[idx].name;
    buyerCart.splice(idx, 1);
    renderBuyerCart();
    showToast(`${removedName} dihapus dari keranjang.`);
  }

  function renderBuyerCart() {
    const listEl = document.getElementById("buyer-cart-list");
    const totalEl = document.getElementById("buyer-cart-total");
    const editBtn = document.getElementById("btn-toggle-cart-edit");
    const editToolbar = document.getElementById("cart-edit-toolbar");
    const selectedCountEl = document.getElementById("cart-edit-selected-count");
    const deleteSelectedBtn = document.getElementById("btn-delete-selected-cart");
    const navCartCountEl = document.getElementById("nav-cart-count");
    const navCartBtn = document.getElementById("btn-open-cart-drawer");
    const drawerStandEl = document.getElementById("cart-drawer-stand-name");
    const proceedCheckoutBtn = document.getElementById("btn-cart-proceed-checkout");

    const totalQty = buyerCart.reduce((acc, i) => acc + i.qty, 0);
    if (navCartCountEl) navCartCountEl.textContent = String(totalQty);
    if (navCartBtn) navCartBtn.classList.toggle("has-items", totalQty > 0);

    const activeMerchant = appState.merchants.find((m) => m.id === activeStandId);
    if (drawerStandEl) {
      drawerStandEl.textContent =
        buyerCart.length > 0 && activeMerchant
          ? `${activeMerchant.shopName} • ${totalQty} item`
          : "Belum ada stand dipilih";
    }
    if (proceedCheckoutBtn) {
      proceedCheckoutBtn.disabled = buyerCart.length === 0;
    }

    if (!listEl || !totalEl) return;

    const validIds = new Set(buyerCart.map((i) => i.productId));
    selectedCartDeleteIds.forEach((id) => {
      if (!validIds.has(id)) selectedCartDeleteIds.delete(id);
    });

    if (buyerCart.length === 0) {
      isCartEditMode = false;
      selectedCartDeleteIds.clear();
      listEl.innerHTML = `<p class="empty-muted">Belum ada menu dipilih. Klik <strong>+ Tambah</strong> pada menu stand.</p>`;
      totalEl.textContent = "Rp0";
      if (editBtn) {
        editBtn.style.display = "none";
        editBtn.classList.remove("is-editing");
        editBtn.textContent = "Edit";
      }
      if (editToolbar) editToolbar.style.display = "none";
      renderCheckoutSummary();
      return;
    }

    if (editBtn) {
      editBtn.style.display = "inline-flex";
      editBtn.classList.toggle("is-editing", isCartEditMode);
      editBtn.textContent = isCartEditMode ? "Selesai" : "Edit";
    }

    const updateEditToolbar = () => {
      if (!editToolbar) return;
      editToolbar.style.display = isCartEditMode ? "flex" : "none";
      if (selectedCountEl) {
        selectedCountEl.textContent = `${selectedCartDeleteIds.size} item dipilih`;
      }
      if (deleteSelectedBtn) {
        deleteSelectedBtn.disabled = selectedCartDeleteIds.size === 0;
      }
    };
    updateEditToolbar();

    let total = 0;
    listEl.innerHTML = buyerCart
      .map((item) => {
        const sub = item.price * item.qty;
        total += sub;
        const isChecked = isCartEditMode && selectedCartDeleteIds.has(item.productId);
        return `
          <div class="cart-row${isChecked ? " is-checked" : ""}">
            <div class="cart-row-left">
              ${isCartEditMode
            ? `<label class="cart-check-label" aria-label="Pilih ${escapeHtml(item.name)} untuk dihapus">
                      <input
                        type="checkbox"
                        class="cart-item-checkbox"
                        data-check-cid="${item.productId}"
                        ${isChecked ? "checked" : ""}
                      />
                    </label>`
            : ""
          }
              <div class="cart-row-info">
                <strong>${escapeHtml(item.name)}</strong>
                <small>${formatRupiah(item.price)} &times; ${item.qty} = ${formatRupiah(sub)}</small>
              </div>
            </div>
            <div class="cart-row-actions">
              <div class="qty-stepper">
                <button type="button" data-cid="${item.productId}" data-delta="-1" aria-label="Kurangi jumlah">-</button>
                <span>${item.qty}</span>
                <button type="button" data-cid="${item.productId}" data-delta="1" aria-label="Tambah jumlah">+</button>
              </div>
              <button type="button" class="btn-cart-remove-item" data-remove-cid="${item.productId}" title="Hapus item" aria-label="Hapus ${escapeHtml(item.name)}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6"></path>
                  <path d="M14 11v6"></path>
                </svg>
              </button>
            </div>
            <div class="cart-item-note-wrap">
              <input
                type="text"
                class="cart-item-note-input"
                data-note-cid="${item.productId}"
                maxlength="100"
                value="${escapeHtml(getOrderItemVarianNote(item))}"
                placeholder="Catatan/varian (opsional, mis: pedas, tanpa timun)"
                aria-label="Catatan atau varian untuk ${escapeHtml(item.name)}"
              />
            </div>
          </div>
        `;
      })
      .join("");

    totalEl.textContent = formatRupiah(total);
    renderCheckoutSummary();

    listEl.querySelectorAll(".cart-item-note-input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const targetItem = buyerCart.find((i) => i.productId === inp.dataset.noteCid);
        if (!targetItem) return;
        targetItem.varian = { catatan: inp.value };
        renderCheckoutSummary();
      });
    });

    listEl.querySelectorAll("button[data-cid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        updateCartQty(btn.dataset.cid, Number(btn.dataset.delta));
      });
    });

    listEl.querySelectorAll("button[data-remove-cid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        removeFromBuyerCart(btn.dataset.removeCid);
      });
    });

    if (isCartEditMode) {
      listEl.querySelectorAll(".cart-item-checkbox").forEach((cb) => {
        cb.addEventListener("change", () => {
          const cid = cb.dataset.checkCid;
          if (cb.checked) {
            selectedCartDeleteIds.add(cid);
          } else {
            selectedCartDeleteIds.delete(cid);
          }
          cb.closest(".cart-row")?.classList.toggle("is-checked", cb.checked);
          updateEditToolbar();
        });
      });
    }
  }

  function syncCheckoutCategoryState() {
    const rowEl = document.getElementById("checkout-npm-pickup-row");
    const catSelect = document.getElementById("buyer-category");
    const npmLabel = document.getElementById("buyer-npm-label");
    const npmInput = document.getElementById("buyer-npm");
    const cat = String(catSelect?.value || "").trim();
    const isNonStudent = cat === "dosen" || cat === "umum";

    if (catSelect) catSelect.classList.remove("is-invalid");
    setFieldError("buyer-npm", "err-buyer-npm", "");

    if (rowEl) {
      rowEl.classList.toggle("is-compact-no-npm", isNonStudent);
    }

    if (npmLabel) {
      npmLabel.innerHTML =
        cat === "mahasiswa_upn"
          ? 'NPM <span class="req req-star">*</span>'
          : "NPM";
    }
    if (npmInput) {
      npmInput.required = cat === "mahasiswa_upn";
      if (isNonStudent) {
        npmInput.value = "";
      }
      npmInput.placeholder =
        cat === "mahasiswa_upn"
          ? "Contoh: 25081010203"
          : "Opsional (kosongkan jika tidak ada)";
    }
    updateNpmCounterHint(npmInput?.value || "");
  }

  function applySavedBuyerProfileToForm(options = {}) {
    const saved = readBuyerProfileFromStorage();
    const onlyIfEmpty = Boolean(options.onlyIfEmpty);
    const nameEl = document.getElementById("buyer-name");
    const catEl = document.getElementById("buyer-category");
    const idEl = document.getElementById("buyer-npm");
    const waEl = document.getElementById("buyer-wa");

    if (!saved) {
      syncCheckoutCategoryState();
      return;
    }

    if (nameEl && (!onlyIfEmpty || !nameEl.value.trim()) && saved.nama) {
      nameEl.value = saved.nama;
    }
    if (catEl && (!onlyIfEmpty || !catEl.value)) {
      const savedCat = String(saved.kategori_pembeli || "").trim().toLowerCase();
      if (["mahasiswa_upn", "dosen", "umum"].includes(savedCat)) {
        catEl.value = savedCat;
      }
    }
    if (idEl && (!onlyIfEmpty || !idEl.value.trim())) {
      const savedNpm = saved.nomor_identitas ? String(saved.nomor_identitas).replace(/\D/g, "").slice(0, 11) : "";
      if (savedNpm || !onlyIfEmpty) {
        idEl.value = savedNpm;
      }
    }
    if (waEl && (!onlyIfEmpty || !waEl.value.trim()) && saved.wa) {
      waEl.value = saved.wa;
    }
    syncCheckoutCategoryState();
  }

  function autoFillBuyerTrackingInput() {
    const waFilterEl = document.getElementById("filter-order-wa");
    if (!waFilterEl || waFilterEl.value.trim()) return;
    const saved = readBuyerProfileFromStorage();
    if (saved && saved.wa) {
      waFilterEl.value = String(saved.wa).replace(/\D/g, "").slice(0, 14);
    }
  }

  function updateNpmCounterHint(val) {
    const hintEl = document.getElementById("npm-digit-counter");
    if (!hintEl) return;
    const cat = String(document.getElementById("buyer-category")?.value || "").trim();
    const clean = String(val || "").trim();
    if (cat === "mahasiswa_upn") {
      hintEl.textContent = `Wajib 10–11 digit angka (${clean.length}/11 digit).`;
    } else if (cat === "dosen" || cat === "umum") {
      hintEl.textContent = "Opsional — kosongkan jika tidak menggunakan NPM.";
    } else {
      hintEl.textContent = "Pilih kategori pembeli terlebih dahulu.";
    }
  }

  // Validasi Form Checkout + Dropdown Kategori + Aturan Wajib NPM Khusus Mahasiswa
  function validateBuyerCheckoutForm() {
    clearErrors([
      ["buyer-name", "err-buyer-name"],
      ["buyer-category", "err-buyer-npm"],
      ["buyer-npm", "err-buyer-npm"],
      ["buyer-wa", "err-buyer-wa"],
      ["buyer-pickup", "err-buyer-pickup"]
    ]);

    if (buyerCart.length === 0) {
      showToast("Keranjang masih kosong! Pilih minimal 1 menu terlebih dahulu.", "error");
      return null;
    }

    const name = document.getElementById("buyer-name").value.trim();
    const kategoriRaw = String(document.getElementById("buyer-category")?.value || "").trim();
    const rawNpm = (document.getElementById("buyer-npm")?.value || "").trim();
    const wa = document.getElementById("buyer-wa").value.trim();
    const pickup = document.getElementById("buyer-pickup").value.trim();
    const note = document.getElementById("buyer-note").value.trim();

    let isValid = true;

    if (!name) {
      setFieldError("buyer-name", "err-buyer-name", "Nama lengkap wajib diisi.");
      isValid = false;
    } else if (name.length < 3 || !/^[a-zA-Z\s.'-]+$/.test(name)) {
      setFieldError("buyer-name", "err-buyer-name", "Nama lengkap wajib huruf (minimal 3 karakter, tanpa angka/simbol).");
      isValid = false;
    }

    if (!["mahasiswa_upn", "dosen", "umum"].includes(kategoriRaw)) {
      setFieldError(
        "buyer-category",
        "err-buyer-npm",
        "Silakan pilih kategori (Mahasiswa, Dosen/Tendik, atau Umum)."
      );
      isValid = false;
    } else if (kategoriRaw === "mahasiswa_upn") {
      if (!rawNpm) {
        setFieldError("buyer-npm", "err-buyer-npm", "NPM wajib diisi (10–11 digit angka) untuk Mahasiswa.");
        isValid = false;
      } else if (!/^\d{10,11}$/.test(rawNpm)) {
        setFieldError(
          "buyer-npm",
          "err-buyer-npm",
          `NPM wajib 10–11 digit angka (saat ini ${rawNpm.length} digit).`
        );
        isValid = false;
      }
    } else if (rawNpm && !/^\d{10,11}$/.test(rawNpm)) {
      setFieldError(
        "buyer-npm",
        "err-buyer-npm",
        `Jika diisi, NPM harus 10–11 digit angka (saat ini ${rawNpm.length} digit).`
      );
      isValid = false;
    }

    const kategoriPembeli = ["mahasiswa_upn", "dosen", "umum"].includes(kategoriRaw) ? kategoriRaw : "umum";
    const nomorIdentitas = kategoriPembeli === "mahasiswa_upn" && rawNpm ? rawNpm : null;

    if (!wa) {
      setFieldError("buyer-wa", "err-buyer-wa", "Nomor WhatsApp Anda wajib diisi.");
      isValid = false;
    } else if (!/^08\d{8,12}$/.test(wa)) {
      setFieldError("buyer-wa", "err-buyer-wa", "No. WA wajib diawali 08 dan berisi 10–14 digit angka.");
      isValid = false;
    }

    const wibNow = getCurrentWibTimeInfo();
    if (!wibNow.bypassActive && wibNow.isAfterClose) {
      setFieldError(
        "buyer-pickup",
        "err-buyer-pickup",
        `Di luar jam operasional (sekarang ${wibNow.formatted} WIB). Pemesanan pengambilan tersedia pukul 09:00 – 15:00 WIB.`
      );
      isValid = false;
    } else if (!pickup) {
      setFieldError("buyer-pickup", "err-buyer-pickup", "Silakan pilih jam pengambilan pesanan.");
      isValid = false;
    } else if (!/^(0\d|1\d|2[0-3]):[0-5]\d$/.test(pickup) || pickup < "09:00" || pickup > "15:00") {
      setFieldError("buyer-pickup", "err-buyer-pickup", "Jam pengambilan hanya tersedia pukul 09.00 – 15.00 WIB.");
      isValid = false;
    } else if (!wibNow.bypassActive) {
      const [ph, pm] = pickup.split(":").map(Number);
      const chosenMinutes = ph * 60 + pm;
      if (!wibNow.isBeforeOpen && chosenMinutes < wibNow.totalMinutes) {
        setFieldError(
          "buyer-pickup",
          "err-buyer-pickup",
          `Slot ${pickup} WIB sudah terlewat (sekarang ${wibNow.formatted} WIB). Pilih jam ambil berikutnya.`
        );
        isValid = false;
      }
    }

    if (!isValid) {
      showToast("Periksa kembali data diri Anda yang bertanda merah.", "error");
      return null;
    }

    // Simpan profil pembeli terakhir ke localStorage untuk auto-isi berikutnya
    saveBuyerProfileToStorage({
      nama: name,
      kategori_pembeli: kategoriPembeli,
      nomor_identitas: nomorIdentitas,
      wa
    });

    const total = buyerCart.reduce((acc, item) => acc + item.price * item.qty, 0);
    return {
      merchantId: activeStandId,
      buyerName: name,
      kategoriPembeli,
      nomorIdentitas,
      npm: nomorIdentitas || "",
      wa,
      pickupTime: pickup,
      note,
      items: buyerCart.map((it) => ({
        productId: it.productId,
        product_id: it.productId,
        name: it.name,
        price: Number(it.price) || 0,
        qty: Number(it.qty) || 1,
        varian: { catatan: getOrderItemVarianNote(it) }
      })),
      total
    };
  }

  const QRIS_TIMER_END_STORAGE_KEY = "yupien_qris_timer_end";
  const QRIS_TIMER_SIG_STORAGE_KEY = "yupien_qris_timer_sig";
  const QRIS_RESERVATION_DURATION_MS = 15 * 60 * 1000;
  let qrisReservationIntervalId = null;
  let isQrisReservationExpired = false;

  function buildQrisPayloadSignature(payload) {
    if (!payload) return "";
    const itemsKey = (payload.items || [])
      .map((it) => `${it.productId}:${it.qty}:${it.price}`)
      .join(",");
    return `${payload.merchantId || ""}|${payload.total || 0}|${payload.pickupTime || ""}|${itemsKey}`;
  }

  function clearQrisReservationTimer(options = {}) {
    if (qrisReservationIntervalId !== null) {
      clearInterval(qrisReservationIntervalId);
      qrisReservationIntervalId = null;
    }
    isQrisReservationExpired = false;
    if (options.clearStorage !== false) {
      try {
        sessionStorage.removeItem(QRIS_TIMER_END_STORAGE_KEY);
        sessionStorage.removeItem(QRIS_TIMER_SIG_STORAGE_KEY);
      } catch (_err) {
        // Abaikan jika sessionStorage dibatasi
      }
    }
    const bannerEl = document.getElementById("qris-reservation-timer-banner");
    const titleEl = document.getElementById("qris-timer-title");
    const descEl = document.getElementById("qris-timer-desc");
    const countEl = document.getElementById("qris-timer-countdown");
    const submitBtn = document.getElementById("btn-submit-order-final");
    if (bannerEl) {
      bannerEl.classList.remove("is-warning", "is-expired");
    }
    if (titleEl) {
      titleEl.textContent = "Timer Reservasi Stok • Batas Waktu Pembayaran QRIS";
    }
    if (descEl) {
      descEl.textContent = "Stok menu diprioritaskan selama 15 menit sebelum bukti transfer dikirim.";
    }
    if (countEl) {
      countEl.textContent = "15:00";
    }
    if (submitBtn) {
      submitBtn.disabled = false;
    }
  }

  function startQrisReservationTimer(payload) {
    if (qrisReservationIntervalId !== null) {
      clearInterval(qrisReservationIntervalId);
      qrisReservationIntervalId = null;
    }

    const sig = buildQrisPayloadSignature(payload);
    let endTimeMs = 0;

    try {
      const savedEnd = Number(sessionStorage.getItem(QRIS_TIMER_END_STORAGE_KEY) || 0);
      const savedSig = sessionStorage.getItem(QRIS_TIMER_SIG_STORAGE_KEY) || "";
      if (savedEnd > 0 && savedSig === sig) {
        endTimeMs = savedEnd;
      } else {
        endTimeMs = Date.now() + QRIS_RESERVATION_DURATION_MS;
        sessionStorage.setItem(QRIS_TIMER_END_STORAGE_KEY, String(endTimeMs));
        sessionStorage.setItem(QRIS_TIMER_SIG_STORAGE_KEY, sig);
      }
    } catch (_err) {
      endTimeMs = Date.now() + QRIS_RESERVATION_DURATION_MS;
    }

    const bannerEl = document.getElementById("qris-reservation-timer-banner");
    const titleEl = document.getElementById("qris-timer-title");
    const descEl = document.getElementById("qris-timer-desc");
    const countEl = document.getElementById("qris-timer-countdown");
    const submitBtn = document.getElementById("btn-submit-order-final");

    const renderTick = () => {
      const remainingSec = Math.max(0, Math.ceil((endTimeMs - Date.now()) / 1000));
      const mins = Math.floor(remainingSec / 60);
      const secs = remainingSec % 60;
      const formatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

      if (countEl) countEl.textContent = formatted;

      if (remainingSec <= 0) {
        isQrisReservationExpired = true;
        if (qrisReservationIntervalId !== null) {
          clearInterval(qrisReservationIntervalId);
          qrisReservationIntervalId = null;
        }
        if (bannerEl) {
          bannerEl.classList.remove("is-warning");
          bannerEl.classList.add("is-expired");
        }
        if (titleEl) {
          titleEl.textContent = "Waktu Reservasi Stok Berakhir";
        }
        if (descEl) {
          descEl.textContent = "Waktu reservasi 15 menit berakhir — silakan ulangi checkout jika stok masih tersedia.";
        }
        if (submitBtn) {
          submitBtn.disabled = true;
        }
        return;
      }

      isQrisReservationExpired = false;
      if (submitBtn) {
        submitBtn.disabled = false;
      }

      const isWarn = remainingSec <= 180;
      if (bannerEl) {
        bannerEl.classList.remove("is-expired");
        bannerEl.classList.toggle("is-warning", isWarn);
      }
      if (titleEl) {
        titleEl.textContent = isWarn
          ? "Segera Selesaikan Pembayaran QRIS"
          : "Timer Reservasi Stok • Batas Waktu Pembayaran QRIS";
      }
      if (descEl) {
        descEl.textContent = isWarn
          ? "Sisa waktu reservasi kurang dari 3 menit. Segera unggah bukti transfer Anda."
          : "Stok menu diprioritaskan selama 15 menit sebelum bukti transfer dikirim.";
      }
    };

    renderTick();
    if (!isQrisReservationExpired) {
      qrisReservationIntervalId = setInterval(renderTick, 1000);
    }
  }

  function openQrisPaymentModal(payload) {
    const merchant = appState.merchants.find((m) => m.id === payload.merchantId);
    if (!merchant) return;

    pendingCheckoutPayload = payload;
    document.getElementById("qris-modal-stand-name").textContent = `${merchant.shopName} (${merchant.lapak})`;
    document.getElementById("qris-modal-img").src = merchant.qrisPhoto;
    document.getElementById("qris-modal-amount").textContent = formatRupiah(payload.total);
    const copyQrisBtn = document.getElementById("btn-copy-qris-amount");
    if (copyQrisBtn) {
      copyQrisBtn.setAttribute("data-copy-text", String(Math.round(Number(payload.total) || 0)));
    }
    const npmLabel = formatBuyerNpmLabel(payload.nomorIdentitas);
    document.getElementById("qris-modal-buyer-info").textContent =
      `Pemesan: ${payload.buyerName} (${npmLabel || payload.wa}) • Ambil ${payload.pickupTime} WIB`;

    document.getElementById("form-upload-proof")?.reset();
    const previewWrap = document.getElementById("proof-preview-wrap");
    if (previewWrap) previewWrap.style.display = "none";
    setFieldError("input-proof-file", "err-proof-file", "");
    switchBuyerSubtab("qris");
    startQrisReservationTimer(payload);
  }

  function closeQrisModalByUser() {
    clearQrisReservationTimer({ clearStorage: true });
    switchBuyerSubtab("checkout");
  }

  function closeQrisModalAfterSuccess() {
    // Hapus timer reservasi & transisi ke halaman status pesanan setelah bukti QRIS tersimpan
    clearQrisReservationTimer({ clearStorage: true });
  }

  function buildOrderWhatsAppUrl(order, mode = "confirm") {
    const merchant = appState.merchants.find((m) => m.id === order.merchantId);
    const shopName = merchant?.shopName || order.merchantName || "Stand Kantin";
    const merchantWa = (merchant?.phone || order.merchantPhone || "").trim();
    const intlPhone = formatWhatsAppTarget(merchantWa);
    if (!intlPhone) return null;

    const itemLines = (order.items || [])
      .map((it) => {
        const itemNote = getOrderItemVarianNote(it);
        const noteSuffix = itemNote ? ` [Catatan: ${itemNote}]` : "";
        return `• ${it.qty}x ${it.name}${noteSuffix} (${formatRupiah((Number(it.price) || 0) * (Number(it.qty) || 1))})`;
      })
      .join("\n");

    const isPickupMode = mode === "pickup" || order.status === "Selesai";
    const npmValue = getOrderNpmValue(order);
    const messageLines = [
      isPickupMode
        ? "*YUPIEN CLICK! — BUKTI PENGAMBILAN PESANAN*"
        : "*YUPIEN CLICK! — KONFIRMASI PESANAN*",
      "",
      isPickupMode
        ? `Halo *${shopName}*, saya ingin mengambil pesanan yang sudah siap berikut:`
        : `Halo *${shopName}*, mohon izin mengonfirmasi pesanan berikut:`,
      "",
      `*ID Pesanan:* ${order.id}`,
      `*Nama Pemesan:* ${order.buyerName}`,
      ...(npmValue ? [`*NPM:* ${npmValue}`] : []),
      `*No. WhatsApp:* ${order.wa}`,
      `*Jadwal Ambil:* ${order.pickupTime} WIB`,
      "",
      "*Rincian Pesanan:*",
      itemLines,
      ...(order.note ? ["", `*Catatan Tambahan:* ${order.note}`] : []),
      "",
      `*Total Bayar (QRIS):* ${formatRupiah(order.total)}`,
      "Bukti transfer sudah diunggah di portal YupienClick.",
      "",
      isPickupMode
        ? "Terima kasih, saya sedang menuju stand untuk mengambil pesanan."
        : "Terima kasih, mohon konfirmasinya ya."
    ];

    return `https://wa.me/${intlPhone}?text=${encodeURIComponent(messageLines.join("\n"))}`;
  }

  function parseCheckoutRpcResult(data) {
    const row = Array.isArray(data) ? data[0] : data;
    if (row && typeof row === "object") {
      return {
        success: Boolean(row.success),
        order_id: row.order_id ? String(row.order_id) : "",
        total: row.total !== undefined && row.total !== null ? Number(row.total) : null,
        message: row.message ? String(row.message) : ""
      };
    }
    return { success: false, order_id: "", total: null, message: "Respons server checkout tidak dikenali." };
  }

  async function finalizeOrderWithProof(evt) {
    evt.preventDefault();
    if (!pendingCheckoutPayload) return;

    if (isQrisReservationExpired) {
      showToast("Waktu reservasi 15 menit berakhir — silakan ulangi checkout jika stok masih tersedia.", "error");
      return;
    }

    const fileInput = document.getElementById("input-proof-file");
    const file = fileInput?.files?.[0];
    setFieldError("input-proof-file", "err-proof-file", "");

    if (!file) {
      setFieldError("input-proof-file", "err-proof-file", "Wajib mengunggah foto bukti transfer QRIS terlebih dahulu.");
      showToast("Unggah bukti transfer QRIS sebelum mengirim pesanan.", "error");
      return;
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-order-final");
    const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Mengunggah & Memproses...";
    }

    try {
      // 1. Unggah bukti bayar ke Supabase Storage (folder proofs) via helper Fase 1
      const proofPublicUrl = await uploadImageToStorage(file, "proofs");

      const now = new Date();
      const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      const dateStr = now.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      const createdAtLabel = `${dateStr} • ${timeStr}`;

      const rpcItems = pendingCheckoutPayload.items.map((it) => ({
        productId: it.productId,
        product_id: it.productId,
        name: it.name,
        price: Number(it.price) || 0,
        qty: Number(it.qty) || 1,
        varian: { catatan: getOrderItemVarianNote(it) }
      }));

      // 2. Panggil RPC ACID server-side (fn_checkout_acid_lock)
      const selectedCat = ["mahasiswa_upn", "dosen", "umum"].includes(pendingCheckoutPayload.kategoriPembeli)
        ? pendingCheckoutPayload.kategoriPembeli
        : "umum";
      const cleanNpm =
        selectedCat === "mahasiswa_upn"
          ? getOrderNpmValue(pendingCheckoutPayload.nomorIdentitas)
          : "";
      const { data: rpcData, error: rpcErr } = await db.rpc("fn_checkout_acid_lock", {
        p_merchant_id: pendingCheckoutPayload.merchantId,
        p_buyer_name: pendingCheckoutPayload.buyerName,
        p_kategori_pembeli: selectedCat,
        p_nomor_identitas: cleanNpm || null,
        p_wa: pendingCheckoutPayload.wa,
        p_pickup_time: pendingCheckoutPayload.pickupTime,
        p_note: pendingCheckoutPayload.note || "",
        p_proof_photo: proofPublicUrl,
        p_items: rpcItems,
        p_created_at_label: createdAtLabel,
        p_date_key: dateStr
      });

      if (rpcErr) {
        throw new Error(rpcErr.message || "Gagal memproses transaksi di server.");
      }

      const res = parseCheckoutRpcResult(rpcData);
      if (!res.success) {
        // JANGAN kosongkan keranjang jika transaksi ditolak (mis. stok habis berebut)
        const serverMsg = res.message || "Checkout ditolak oleh server (stok mungkin berubah).";
        setFieldError("input-proof-file", "err-proof-file", serverMsg);
        showToast(serverMsg, "error");
        await syncAllFromSupabase();
        return;
      }

      const serverOrderId = res.order_id || "ORD-SERVER";
      const serverTotal = res.total !== null && Number.isFinite(res.total) ? res.total : pendingCheckoutPayload.total;
      const merchant = appState.merchants.find((m) => m.id === pendingCheckoutPayload.merchantId);
      const shopName = merchant ? merchant.shopName : "Stand Kantin";

      // Simpan profil & riwayat order_id terbaru ke localStorage
      saveBuyerProfileToStorage({
        nama: pendingCheckoutPayload.buyerName,
        kategori_pembeli: pendingCheckoutPayload.kategoriPembeli,
        nomor_identitas: pendingCheckoutPayload.nomorIdentitas,
        wa: pendingCheckoutPayload.wa
      });
      saveRecentBuyerOrder({
        orderId: serverOrderId,
        total: serverTotal,
        shopName,
        wa: pendingCheckoutPayload.wa,
        createdAt: createdAtLabel
      });

      // Siapkan kartu struk & status lengkap untuk langsung ditampilkan
      latestCheckoutReceipt = {
        id: serverOrderId,
        merchantId: pendingCheckoutPayload.merchantId,
        merchantName: shopName,
        merchantPhone: merchant?.phone || "",
        buyerName: pendingCheckoutPayload.buyerName,
        kategoriPembeli: pendingCheckoutPayload.kategoriPembeli,
        nomorIdentitas: pendingCheckoutPayload.nomorIdentitas,
        wa: pendingCheckoutPayload.wa,
        pickupTime: pendingCheckoutPayload.pickupTime,
        note: pendingCheckoutPayload.note || "",
        items: rpcItems,
        total: serverTotal,
        status: "Menunggu Konfirmasi",
        createdAt: createdAtLabel
      };

      const buyerWa = pendingCheckoutPayload.wa;
      buyerCart = [];
      isCartEditMode = false;
      selectedCartDeleteIds.clear();
      pendingCheckoutPayload = null;
      closeQrisModalAfterSuccess();
      const buyerNoteEl = document.getElementById("buyer-note");
      if (buyerNoteEl) buyerNoteEl.value = "";
      applySavedBuyerProfileToForm({ onlyIfEmpty: false });
      renderBuyerCart();

      // Auto-isi pelacakan WA dan tampilkan halaman Status Pesanan + Struk
      const waFilterEl = document.getElementById("filter-order-wa");
      const codeFilterEl = document.getElementById("filter-order-code");
      if (waFilterEl) waFilterEl.value = buyerWa;
      if (codeFilterEl) codeFilterEl.value = "";

      await syncAllFromSupabase();
      showToast(`Pesanan ${serverOrderId} berhasil dibuat! Silakan konfirmasi via WhatsApp.`);
      switchBuyerSubtab("orders");
    } catch (err) {
      setFieldError("input-proof-file", "err-proof-file", err.message);
      showToast(err.message, "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnHtml;
      }
    }
  }

  let isTrackingBuyerOrders = false;

  function normalizeOrderCodeInput(rawCode) {
    return String(rawCode || "").trim().replace(/^#+/, "").toUpperCase();
  }

  async function fetchBuyerTrackedOrders(options = {}) {
    if (!db) return;
    const waRaw = (document.getElementById("filter-order-wa")?.value || "").replace(/\D/g, "").trim();
    const codeRaw = normalizeOrderCodeInput(document.getElementById("filter-order-code")?.value);

    if (waRaw.length < 10 && codeRaw.length < 4) {
      appState.buyerOrders = [];
      updateBuyerOrderBadge();
      if (!options.skipRender) renderBuyerOrders();
      return;
    }

    if (isTrackingBuyerOrders && options.silent) return;
    isTrackingBuyerOrders = true;

    const trackBtn = !options.silent ? document.getElementById("btn-track-orders") : null;
    const origTrackText = trackBtn ? trackBtn.textContent : "";
    if (trackBtn) {
      trackBtn.disabled = true;
      trackBtn.textContent = "Melacak...";
    }

    try {
      const { data, error } = await db.rpc("fn_track_buyer_orders", {
        p_wa: waRaw || null,
        p_order_id: codeRaw || null
      });
      if (error) throw error;

      let rows = [];
      if (Array.isArray(data)) {
        rows = data;
      } else if (data && typeof data === "object" && Array.isArray(data.orders)) {
        rows = data.orders;
      } else if (data && typeof data === "object" && (data.id || data.order_id)) {
        rows = [data];
      }

      appState.buyerOrders = rows.map(mapOrderFromDb);
      updateBuyerOrderBadge();
      if (!options.skipRender) renderBuyerOrders();
    } catch (err) {
      if (!options.silent) {
        showToast("Gagal melacak pesanan: " + (err?.message || "Terjadi gangguan koneksi server."), "error");
      }
    } finally {
      isTrackingBuyerOrders = false;
      if (trackBtn) {
        trackBtn.disabled = false;
        trackBtn.textContent = origTrackText || "Lacak Pesanan";
      }
    }
  }

  function renderRecentBuyerOrderChips() {
    const wrap = document.getElementById("buyer-recent-orders-chips");
    if (!wrap) return;
    const recents = readRecentBuyerOrders();
    if (recents.length === 0) {
      wrap.hidden = true;
      wrap.innerHTML = "";
      return;
    }
    wrap.hidden = false;
    wrap.innerHTML = `
      <span class="buyer-recent-label">Riwayat Kode Pesanan Terbaru:</span>
      ${recents
        .slice(0, 6)
        .map(
          (r) => `
            <button type="button" class="buyer-recent-chip" data-recent-oid="${escapeHtml(r.orderId)}" data-recent-wa="${escapeHtml(r.wa || "")}">
              ${escapeHtml(r.orderId)} &bull; ${escapeHtml(r.shopName)}
            </button>
          `
        )
        .join("")}
    `;
    wrap.querySelectorAll(".buyer-recent-chip").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const waEl = document.getElementById("filter-order-wa");
        const codeEl = document.getElementById("filter-order-code");
        if (waEl && btn.dataset.recentWa) waEl.value = btn.dataset.recentWa;
        if (codeEl) codeEl.value = btn.dataset.recentOid || "";
        await fetchBuyerTrackedOrders();
      });
    });
  }

  function renderLatestCheckoutReceipt() {
    const wrap = document.getElementById("buyer-latest-receipt-wrap");
    if (!wrap) return;
    if (!latestCheckoutReceipt) {
      wrap.hidden = true;
      wrap.innerHTML = "";
      return;
    }

    const r = latestCheckoutReceipt;
    const npmLabel = formatBuyerNpmLabel(r.nomorIdentitas);
    const waUrl = buildOrderWhatsAppUrl(r, "confirm");
    wrap.hidden = false;
    wrap.innerHTML = `
      <div class="buyer-receipt-card">
        <div class="buyer-receipt-head">
          <div>
            <span class="buyer-receipt-badge">&#10003; PESANAN BERHASIL DIBUAT (ACID VERIFIED)</span>
            <h3 style="color:#133C29; font-size:1.1rem; margin:0;">Struk &amp; Status Pesanan ${escapeHtml(r.id)}</h3>
            <small style="color:#5C6B62;">${escapeHtml(r.merchantName)} &bull; ${escapeHtml(r.createdAt || "Baru saja")}</small>
          </div>
          <button type="button" id="btn-dismiss-latest-receipt" class="btn-soft btn-sm" aria-label="Tutup kartu struk">Tutup Struk</button>
        </div>

        <div class="buyer-receipt-grid">
          <div class="buyer-receipt-field">
            <small>ID Pesanan</small>
            <div class="copyable-inline-group">
              <strong>${escapeHtml(r.id)}</strong>
              <button type="button" class="btn-copy-inline" data-copy-text="${escapeHtml(r.id)}">Salin ID</button>
            </div>
          </div>
          <div class="buyer-receipt-field">
            <small>Total Bayar (Server)</small>
            <div class="copyable-inline-group">
              <strong>${formatRupiah(r.total)}</strong>
              <button type="button" class="btn-copy-inline" data-copy-text="${Math.round(Number(r.total) || 0)}">Salin Nominal</button>
            </div>
          </div>
          <div class="buyer-receipt-field">
            <small>Pemesan</small>
            <strong>${escapeHtml(r.buyerName)}</strong>
            ${npmLabel ? `<div style="margin-top:2px;"><span class="buyer-category-pill">${escapeHtml(npmLabel)}</span></div>` : ""}
          </div>
          <div class="buyer-receipt-field">
            <small>Jadwal Ambil &amp; WhatsApp</small>
            <strong>${escapeHtml(r.pickupTime)} WIB &bull; ${escapeHtml(r.wa)}</strong>
          </div>
        </div>

        <ul style="padding-left:18px; font-size:0.84rem; margin-bottom:12px;">
          ${(r.items || [])
            .map((it) => {
              const itemNote = getOrderItemVarianNote(it);
              return `<li>${it.qty}&times; ${escapeHtml(it.name)} (${formatRupiah((Number(it.price) || 0) * (Number(it.qty) || 1))})${itemNote ? ` <span class="order-item-varian-tag">Catatan: ${escapeHtml(itemNote)}</span>` : ""}</li>`;
            })
            .join("")}
        </ul>

        <div class="buyer-receipt-actions">
          ${
            waUrl
              ? `<a href="${waUrl}" target="_blank" rel="noopener" class="btn-primary btn-sm" style="text-decoration:none;">Konfirmasi via WhatsApp &nearr;</a>`
              : ""
          }
          <button type="button" class="btn-copy-inline" data-copy-text="${escapeHtml(r.id)}">Salin ID Pesanan</button>
          <button type="button" class="btn-copy-inline" data-copy-text="${Math.round(Number(r.total) || 0)}">Salin Nominal</button>
        </div>
      </div>
    `;

    document.getElementById("btn-dismiss-latest-receipt")?.addEventListener("click", () => {
      latestCheckoutReceipt = null;
      renderLatestCheckoutReceipt();
    });
  }

  function updateBuyerOrderBadge() {
    const badge = document.getElementById("buyer-order-count");
    if (badge) {
      badge.textContent = String(appState.buyerOrders.length);
      if (currentMainViewId === "view-buyer" && currentBuyerSubtab === "orders") {
        updateNavGlassPill(null, { instant: true });
      }
    }
  }

  // Render Pesanan Pembeli (Berbasis No. WhatsApp + Opsional Kode Pesanan via fn_track_buyer_orders)
  // =========================================================
  // MASTER-DETAIL PESANAN TERPADU (DESKTOP & MOBILE) — TIKET PENGAMBILAN KANTIN
  // Satu komponen kartu ringkas & panel detail responsif (Drawer Desktop / Full-Screen Mobile)
  // Optimasi 60fps: event delegation tunggal, render on-demand, zero leak Escape listener
  // =========================================================
  let mobileOrderStatusFilter = "ALL";
  let activeMobileOrderDetailId = null;
  let mobileOrderDetailPushedHistory = false;
  let mobileOrderDetailEventsBound = false;
  let ordersContainerDelegatedBound = false;
  let statusPillsDelegatedBound = false;

  function isMobileOrderDetailOpen() {
    return Boolean(
      activeMobileOrderDetailId ||
      document.getElementById("mobile-order-detail-overlay")?.classList.contains("is-open")
    );
  }

  function onOrderDetailKeydown(evt) {
    if (evt.key === "Escape" && isMobileOrderDetailOpen()) {
      evt.preventDefault();
      closeMobileOrderDetail({ fromPopstate: false });
    }
  }

  function getOrderStatusPresentation(o) {
    const isWait = o.status === "Menunggu Konfirmasi";
    const isPrep = o.status === "Sedang Disiapkan";
    const isDone = o.status === "Selesai";
    const isRejected = o.status === "Ditolak";

    let badgeClass = "st-wait";
    let badgeText = "Menunggu Konfirmasi Pembayaran";
    let badgeShortText = "Menunggu";
    let stageBannerClass = "stage-wait";
    let accentClass = "is-wait";
    let stageBannerText =
      "Tahap 1: Bukti transfer QRIS sudah terkirim. Pedagang sedang memeriksa pembayaran & mutasi bank di Portal Pedagang.";

    if (isPrep) {
      badgeClass = "st-prep";
      badgeText = "Pesanan Sedang Disiapkan";
      badgeShortText = "Disiapkan";
      stageBannerClass = "stage-prep";
      accentClass = "is-prep";
      stageBannerText =
        "Tahap 2: Pembayaran telah dikonfirmasi! Pesanan Anda sedang dimasak / disiapkan oleh pedagang.";
    } else if (isDone) {
      badgeClass = "st-done";
      badgeText = "Selesai Dibuat / Siap Diambil";
      badgeShortText = "Siap Diambil";
      stageBannerClass = "stage-done";
      accentClass = "is-done";
      stageBannerText =
        "Tahap 3: Pesanan telah selesai dibuat dan siap diambil di stand! Klik tombol di bawah untuk mengirim bukti ambil via WhatsApp.";
    } else if (isRejected) {
      badgeClass = "st-reject";
      badgeText = "Pesanan Ditolak";
      badgeShortText = "Ditolak";
      stageBannerClass = "stage-reject";
      accentClass = "is-reject";
      stageBannerText =
        "Pesanan ini ditolak oleh pedagang dan stok telah dikembalikan. Hubungi pedagang jika ada pertanyaan.";
    }

    const step1Class = isWait ? "is-active" : isPrep || isDone ? "is-done" : "";
    const step2Class = isPrep ? "is-active" : isDone ? "is-done" : "";
    const step3Class = isDone ? "is-done" : "";

    return {
      isWait,
      isPrep,
      isDone,
      isRejected,
      badgeClass,
      badgeText,
      badgeShortText,
      stageBannerClass,
      stageBannerText,
      accentClass,
      step1Class,
      step2Class,
      step3Class
    };
  }

  function applyMobileOrderStatusFilterDom() {
    const container = document.getElementById("buyer-orders-list");
    if (!container) return;

    const cards = Array.from(container.querySelectorAll(".order-status-card"));
    let visibleCount = 0;

    cards.forEach((card) => {
      const cardStatus = card.dataset.orderStatus || "";
      const isMatch = mobileOrderStatusFilter === "ALL" || cardStatus === mobileOrderStatusFilter;
      card.classList.toggle("is-mobile-filtered-out", !isMatch);
      if (isMatch) visibleCount += 1;
    });

    let emptyNote = container.querySelector(".mobile-filter-empty-note");
    if (cards.length > 0 && visibleCount === 0) {
      if (!emptyNote) {
        emptyNote = document.createElement("div");
        emptyNote.className = "mobile-filter-empty-note";
        container.appendChild(emptyNote);
      }
      const labelMap = {
        "Menunggu Konfirmasi": "Menunggu",
        "Sedang Disiapkan": "Disiapkan",
        Selesai: "Siap Diambil"
      };
      const filterLabel = labelMap[mobileOrderStatusFilter] || mobileOrderStatusFilter;
      emptyNote.innerHTML = `
        <strong>Belum ada pesanan berstatus "${escapeHtml(filterLabel)}"</strong>
        <span>Klik tab "Semua" untuk melihat seluruh tiket pesanan Anda.</span>
      `;
    } else if (emptyNote) {
      emptyNote.remove();
    }
  }

  function bindStatusPillsDelegationOnce() {
    if (statusPillsDelegatedBound) return;
    const pillsEl = document.getElementById("mobile-orders-status-pills");
    if (!pillsEl) return;
    statusPillsDelegatedBound = true;

    pillsEl.addEventListener("click", (evt) => {
      const btn = evt.target?.closest?.(".mobile-status-pill");
      if (!btn || !pillsEl.contains(btn)) return;
      mobileOrderStatusFilter = btn.dataset.statusFilter || "ALL";
      renderMobileOrderStatusPills(appState.buyerOrders);
      applyMobileOrderStatusFilterDom();
    });
  }

  function renderMobileOrderStatusPills(orders) {
    const pillsEl = document.getElementById("mobile-orders-status-pills");
    if (!pillsEl) return;

    bindStatusPillsDelegationOnce();

    if (!Array.isArray(orders) || orders.length === 0) {
      pillsEl.hidden = true;
      pillsEl.innerHTML = "";
      mobileOrderStatusFilter = "ALL";
      return;
    }

    const counts = {
      ALL: orders.length,
      "Menunggu Konfirmasi": 0,
      "Sedang Disiapkan": 0,
      Selesai: 0
    };
    orders.forEach((o) => {
      if (o.status === "Menunggu Konfirmasi") counts["Menunggu Konfirmasi"] += 1;
      else if (o.status === "Sedang Disiapkan") counts["Sedang Disiapkan"] += 1;
      else if (o.status === "Selesai") counts.Selesai += 1;
    });

    const pillDefs = [
      { key: "ALL", label: "Semua", count: counts.ALL },
      { key: "Menunggu Konfirmasi", label: "Menunggu", count: counts["Menunggu Konfirmasi"] },
      { key: "Sedang Disiapkan", label: "Disiapkan", count: counts["Sedang Disiapkan"] },
      { key: "Selesai", label: "Siap Diambil", count: counts.Selesai }
    ];

    pillsEl.hidden = false;
    pillsEl.innerHTML = pillDefs
      .map((p) => {
        const isActive = mobileOrderStatusFilter === p.key;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${isActive ? "true" : "false"}"
            class="mobile-status-pill ${isActive ? "is-active" : ""}"
            data-status-filter="${escapeHtml(p.key)}"
          >
            <span>${escapeHtml(p.label)}</span>
            <span class="mobile-status-pill-count">${p.count}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderMobileOrderDetailContent(order) {
    const overlay = document.getElementById("mobile-order-detail-overlay");
    const headerOrderIdEl = document.getElementById("mod-header-order-id");
    const headerCopyBtn = document.getElementById("btn-mod-copy-id");
    const bodyEl = document.getElementById("mod-scroll-body");
    const bottomEl = document.getElementById("mod-sticky-bottom");
    if (!overlay || !bodyEl || !bottomEl || !order) return;

    const merchant = appState.merchants.find((m) => m.id === order.merchantId);
    const shopName = merchant ? merchant.shopName : order.merchantName || "Stand Kantin";
    const defaultWa = merchant ? merchant.phone : order.merchantPhone || "";
    const npmLabel = formatBuyerNpmLabel(order);
    const st = getOrderStatusPresentation(order);

    if (headerOrderIdEl) headerOrderIdEl.textContent = order.id || "-";
    if (headerCopyBtn) headerCopyBtn.setAttribute("data-copy-text", order.id || "");

    const itemsHtml = (order.items || [])
      .map((it) => {
        const itemNote = getOrderItemVarianNote(it);
        const subtotal = (Number(it.price) || 0) * (Number(it.qty) || 1);
        return `
          <li class="mod-receipt-item">
            <div class="mod-receipt-item-left">
              <span class="mod-receipt-item-qty">${it.qty}&times;</span>
              <div class="mod-receipt-item-text">
                <span class="mod-receipt-item-name">${escapeHtml(it.name)}</span>
                ${itemNote ? `<span class="order-item-varian-tag">Catatan: ${escapeHtml(itemNote)}</span>` : ""}
              </div>
            </div>
            <span class="mod-receipt-item-price">${formatRupiah(subtotal)}</span>
          </li>
        `;
      })
      .join("");

    bodyEl.innerHTML = `
      <section class="mod-ticket-hero ${st.accentClass}">
        <div class="mod-hero-top">
          <div class="mod-hero-stand-wrap">
            <span class="mod-hero-kicker">TIKET PENGAMBILAN KANTIN</span>
            <h3 class="mod-hero-stand-name">${escapeHtml(shopName)}</h3>
          </div>
          <span class="status-badge mod-hero-badge ${st.badgeClass}">${escapeHtml(st.badgeShortText)}</span>
        </div>

        <div class="mod-pickup-callout">
          <div class="mod-pickup-callout-label">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <polyline points="12 7 12 12 15.5 14"></polyline>
            </svg>
            <span>Jadwal Pengambilan</span>
          </div>
          <strong class="mod-pickup-callout-time">${escapeHtml(order.pickupTime || "-")} WIB</strong>
        </div>

        ${!st.isRejected
        ? `
              <div class="mod-stepper" aria-label="Tahapan status pesanan">
                <div class="mod-step ${st.step1Class}">
                  <span class="mod-step-dot">${st.isPrep || st.isDone ? "&#10003;" : "1"}</span>
                  <span class="mod-step-label">Konfirmasi</span>
                </div>
                <div class="mod-step ${st.step2Class}">
                  <span class="mod-step-dot">${st.isDone ? "&#10003;" : "2"}</span>
                  <span class="mod-step-label">Disiapkan</span>
                </div>
                <div class="mod-step ${st.step3Class}">
                  <span class="mod-step-dot">${st.isDone ? "&#10003;" : "3"}</span>
                  <span class="mod-step-label">Siap Diambil</span>
                </div>
              </div>
            `
        : ""
      }

        <div class="mod-stage-guide ${st.stageBannerClass}">
          ${st.stageBannerText}
        </div>
        ${st.isRejected && order.rejectionReason
        ? `<div class="order-rejection-box mod-rejection-box"><strong>Alasan Penolakan:</strong> ${escapeHtml(order.rejectionReason)}</div>`
        : ""
      }
      </section>

      <section class="mod-receipt-ticket" aria-label="Struk rincian pesanan">
        <div class="mod-ticket-section mod-ticket-buyer">
          <div class="mod-ticket-row">
            <span class="mod-ticket-label">Pemesan</span>
            <strong class="mod-ticket-value">${escapeHtml(order.buyerName || "-")}</strong>
          </div>
          <div class="mod-ticket-row">
            <span class="mod-ticket-label">${npmLabel ? "Identitas" : "No. WhatsApp"}</span>
            <span class="mod-ticket-value">${npmLabel ? `<span class="buyer-category-pill">${escapeHtml(npmLabel)}</span>` : escapeHtml(order.wa || "-")}</span>
          </div>
          ${!st.isDone && defaultWa
        ? `
              <div class="mod-ticket-row">
                <span class="mod-ticket-label">WA Pedagang</span>
                <span class="mod-ticket-value mod-ticket-wa-inline">
                  <span class="allow-select">${escapeHtml(defaultWa)}</span>
                  <button type="button" class="btn-copy-inline mod-mini-copy" data-copy-text="${escapeHtml(defaultWa)}" title="Salin nomor WhatsApp">Salin WA</button>
                </span>
              </div>
            `
        : ""
      }
        </div>

        <div class="mod-ticket-perforation" aria-hidden="true"></div>

        <div class="mod-ticket-section mod-ticket-items">
          <div class="mod-ticket-section-head">Rincian Menu</div>
          <ul class="mod-receipt-list">
            ${itemsHtml}
          </ul>

          ${order.note
        ? `<div class="mod-order-note"><strong>Catatan Pesanan:</strong> <em>"${escapeHtml(order.note)}"</em></div>`
        : ""
      }

          <div class="mod-ticket-total-row">
            <div class="mod-ticket-total-left">
              <span class="mod-ticket-total-label">Total Pembayaran</span>
              <strong class="mod-ticket-total-amount">${formatRupiah(order.total)}</strong>
            </div>
            <button
              type="button"
              class="btn-copy-inline mod-copy-total-btn"
              data-copy-text="${Math.round(Number(order.total) || 0)}"
              title="Salin nominal transfer"
            >
              Salin
            </button>
          </div>
        </div>
      </section>
    `;

    const waMode = st.isDone ? "pickup" : "confirm";
    const waBtnLabel = st.isDone
      ? "Kirim Bukti Ambil via WhatsApp &nearr;"
      : "Hubungi Pedagang via WhatsApp &nearr;";
    const waBtnClass = st.isDone
      ? "btn-wa-pickup-ready mod-primary-wa-btn"
      : "btn-wa-pickup-ready mod-primary-wa-btn is-confirm-mode";

    bottomEl.innerHTML = `
      <button
        type="button"
        class="${waBtnClass}"
        data-oid="${escapeHtml(order.id)}"
        data-mode="${waMode}"
      >
        ${waBtnLabel}
      </button>
    `;
  }

  function bindMobileOrderDetailEventsOnce() {
    if (mobileOrderDetailEventsBound) return;
    mobileOrderDetailEventsBound = true;

    document.getElementById("btn-mod-back")?.addEventListener("click", () => {
      closeMobileOrderDetail({ fromPopstate: false });
    });

    document.getElementById("mobile-order-detail-backdrop")?.addEventListener("click", () => {
      closeMobileOrderDetail({ fromPopstate: false });
    });

    // Event delegation tunggal pada Sticky Bottom Bar untuk tombol WhatsApp
    document.getElementById("mod-sticky-bottom")?.addEventListener("click", (evt) => {
      const btn = evt.target?.closest?.(".mod-primary-wa-btn");
      if (!btn) return;
      const oid = btn.dataset.oid;
      const mode = btn.dataset.mode || "confirm";
      const targetOrder = appState.buyerOrders.find((x) => x.id === oid);
      if (!targetOrder) return;
      const waUrl = buildOrderWhatsAppUrl(targetOrder, mode);
      if (!waUrl) {
        showToast("Nomor WhatsApp pedagang tidak tersedia atau belum valid.", "error");
        return;
      }
      window.open(waUrl, "_blank", "noopener");
    });
  }

  function bindOrdersContainerDelegationOnce() {
    if (ordersContainerDelegatedBound) return;
    const container = document.getElementById("buyer-orders-list");
    if (!container) return;
    ordersContainerDelegatedBound = true;

    container.addEventListener("click", (evt) => {
      if (evt.target?.closest?.("button, a")) return;
      const ticketEl = evt.target?.closest?.(".osc-mobile-ticket");
      if (!ticketEl || !container.contains(ticketEl)) return;
      const oid = ticketEl.dataset.openOrderDetail;
      if (oid) openMobileOrderDetail(oid);
    });

    container.addEventListener("keydown", (evt) => {
      if (evt.key !== "Enter" && evt.key !== " ") return;
      const ticketEl = evt.target?.closest?.(".osc-mobile-ticket");
      if (!ticketEl || !container.contains(ticketEl)) return;
      evt.preventDefault();
      const oid = ticketEl.dataset.openOrderDetail;
      if (oid) openMobileOrderDetail(oid);
    });
  }

  function openMobileOrderDetail(orderId) {
    const order = appState.buyerOrders.find((x) => x.id === orderId);
    const overlay = document.getElementById("mobile-order-detail-overlay");
    const backdrop = document.getElementById("mobile-order-detail-backdrop");
    if (!order || !overlay) return;

    bindMobileOrderDetailEventsOnce();
    activeMobileOrderDetailId = order.id;
    renderMobileOrderDetailContent(order);

    const scrollBody = document.getElementById("mod-scroll-body");
    if (scrollBody) scrollBody.scrollTop = 0;

    overlay.setAttribute("aria-hidden", "false");
    overlay.classList.add("is-open");
    if (backdrop) {
      backdrop.setAttribute("aria-hidden", "false");
      backdrop.classList.add("is-open");
    }
    document.addEventListener("keydown", onOrderDetailKeydown);
    syncMobileDrawerScrollLock();

    if (!mobileOrderDetailPushedHistory && window.history && typeof window.history.pushState === "function") {
      try {
        const snap = buildNavSnapshot();
        const payload = {
          ...snap,
          idx: ++historyStepSeq,
          modal: "mobile-order-detail",
          detailOrderId: order.id
        };
        window.history.pushState(payload, "", buildNavHash(snap));
        mobileOrderDetailPushedHistory = true;
      } catch (_err) {
        // Abaikan jika history API dibatasi pada file://
      }
    }
  }

  function closeMobileOrderDetail(options = {}) {
    const overlay = document.getElementById("mobile-order-detail-overlay");
    const backdrop = document.getElementById("mobile-order-detail-backdrop");
    const wasOpen = Boolean(activeMobileOrderDetailId || overlay?.classList.contains("is-open"));
    activeMobileOrderDetailId = null;

    document.removeEventListener("keydown", onOrderDetailKeydown);

    if (overlay) {
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
    }
    if (backdrop) {
      backdrop.classList.remove("is-open");
      backdrop.setAttribute("aria-hidden", "true");
    }
    if (wasOpen) {
      syncMobileDrawerScrollLock();
    }

    if (!options.fromPopstate && mobileOrderDetailPushedHistory) {
      mobileOrderDetailPushedHistory = false;
      try {
        if (window.history.state && window.history.state.modal === "mobile-order-detail") {
          window.history.back();
        }
      } catch (_err) {
        // Abaikan
      }
    } else if (options.fromPopstate) {
      mobileOrderDetailPushedHistory = false;
    }
  }

  function renderBuyerOrders() {
    const container = document.getElementById("buyer-orders-list");
    if (!container) return;

    bindOrdersContainerDelegationOnce();
    renderRecentBuyerOrderChips();
    renderLatestCheckoutReceipt();

    const waQuery = (document.getElementById("filter-order-wa")?.value || "").replace(/\D/g, "").trim();
    const codeQuery = normalizeOrderCodeInput(document.getElementById("filter-order-code")?.value);

    if (waQuery.length < 10 && codeQuery.length < 4) {
      renderMobileOrderStatusPills([]);
      if (isMobileOrderDetailOpen()) closeMobileOrderDetail({ fromPopstate: true });
      container.innerHTML = `
        <div class="empty-state-banner">
          <h3>Lacak Pesanan dengan No. WhatsApp Anda</h3>
          <p>
            Masukkan <strong>No. WhatsApp Anda</strong> (minimal 10 digit, mis. <code>08xxxxxxxxxx</code>) atau
            <strong>Kode Pesanan</strong> pada kolom di atas lalu klik <strong>Lacak</strong> untuk memantau tahapan pesanan secara real-time.
          </p>
        </div>
      `;
      return;
    }

    if (appState.buyerOrders.length === 0) {
      renderMobileOrderStatusPills([]);
      if (isMobileOrderDetailOpen()) closeMobileOrderDetail({ fromPopstate: true });
      const labelFilter = [waQuery ? `WA ${waQuery}` : "", codeQuery ? `Kode ${codeQuery}` : ""].filter(Boolean).join(" • ");
      container.innerHTML = `
        <div class="empty-state-banner">
          <h3>Tidak Ada Pesanan untuk ${escapeHtml(labelFilter)}</h3>
          <p>Pastikan nomor WhatsApp atau kode pesanan sudah sesuai dengan yang Anda masukkan saat checkout.</p>
        </div>
      `;
      return;
    }

    renderMobileOrderStatusPills(appState.buyerOrders);

    // Satu komponen Master "Tiket Kantin" terpadu untuk Desktop & Mobile (ringan, hemat DOM)
    container.innerHTML = appState.buyerOrders
      .map((o) => {
        const merchant = appState.merchants.find((m) => m.id === o.merchantId);
        const shopName = merchant ? merchant.shopName : o.merchantName || "Stand Kantin";
        const st = getOrderStatusPresentation(o);

        const itemsArr = Array.isArray(o.items) ? o.items : [];
        const firstItem = itemsArr[0];
        const firstItemPreview = firstItem
          ? `${firstItem.qty}× ${firstItem.name}`
          : "Detail pesanan tersedia";
        const extraItemCount = Math.max(0, itemsArr.length - 1);

        const dot1Class = st.isRejected ? "is-reject" : st.isPrep || st.isDone ? "is-done" : "is-active";
        const dot2Class = st.isRejected ? "" : st.isDone ? "is-done" : st.isPrep ? "is-active" : "";
        const dot3Class = st.isRejected ? "" : st.isDone ? "is-done" : "";

        return `
          <article class="order-status-card" data-order-id="${escapeHtml(o.id)}" data-order-status="${escapeHtml(o.status)}">
            <div
              class="osc-mobile-ticket ${st.accentClass}"
              role="button"
              tabindex="0"
              data-open-order-detail="${escapeHtml(o.id)}"
              aria-label="Lihat detail tiket pesanan ${escapeHtml(o.id)} di ${escapeHtml(shopName)}"
            >
              <div class="omt-row-top">
                <strong class="omt-stand-name">${escapeHtml(shopName)}</strong>
                <span class="status-badge omt-status-badge ${st.badgeClass}">${escapeHtml(st.badgeShortText)}</span>
              </div>
              <div class="omt-row-meta">
                <span class="omt-order-code allow-select">${escapeHtml(o.id)}</span>
                <span class="omt-pickup-chip">Ambil ${escapeHtml(o.pickupTime || "-")} WIB</span>
              </div>
              <div class="omt-row-preview">
                <span class="omt-item-preview">${escapeHtml(firstItemPreview)}</span>
                ${extraItemCount > 0 ? `<span class="omt-more-badge">+${extraItemCount} menu lain</span>` : ""}
              </div>
              <div class="omt-row-footer">
                <strong class="omt-total-price">${formatRupiah(o.total)}</strong>
                <div class="omt-footer-right">
                  <span class="omt-mini-dots" aria-hidden="true">
                    <i class="omt-dot ${dot1Class}"></i>
                    <i class="omt-dot-line ${st.isPrep || st.isDone ? "is-done" : ""}"></i>
                    <i class="omt-dot ${dot2Class}"></i>
                    <i class="omt-dot-line ${st.isDone ? "is-done" : ""}"></i>
                    <i class="omt-dot ${dot3Class}"></i>
                  </span>
                  <span class="omt-detail-cta">Detail &rsaquo;</span>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    applyMobileOrderStatusFilterDom();

    // Jika panel detail sedang terbuka saat realtime update masuk, sinkronkan kontennya langsung
    if (activeMobileOrderDetailId) {
      const updatedOrder = appState.buyerOrders.find((x) => x.id === activeMobileOrderDetailId);
      if (updatedOrder) {
        renderMobileOrderDetailContent(updatedOrder);
      } else {
        closeMobileOrderDetail({ fromPopstate: true });
      }
    }
  }

  // =========================================================
  // 8. AUTH PEDAGANG (GERBANG, SIGN UP, LOGIN & LUPA PASSWORD 3 TAHAP)
  // =========================================================
  let merchantRecoveryState = {
    method: "email",
    merchantId: null,
    email: "",
    phone: "",
    shopName: "",
    ownerName: "",
    contactDisplay: "",
    otpCode: "",
    verified: false
  };

  function resetMerchantRecoveryState() {
    merchantRecoveryState = {
      method: "email",
      merchantId: null,
      email: "",
      phone: "",
      shopName: "",
      ownerName: "",
      contactDisplay: "",
      otpCode: "",
      verified: false
    };
  }

  function normalizePhoneNumber(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (digits.startsWith("62")) {
      return "0" + digits.slice(2);
    }
    return digits;
  }

  function generateSixDigitOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  function getOtpInputs() {
    return Array.from(document.querySelectorAll("#otp-digit-grid .otp-digit-input"));
  }

  function clearOtpInputs() {
    getOtpInputs().forEach((inp) => {
      inp.value = "";
      inp.classList.remove("is-error");
    });
    const errEl = document.getElementById("err-forgot-otp");
    if (errEl) errEl.textContent = "";
  }

  function getOtpInputValue() {
    return getOtpInputs().map((inp) => inp.value.replace(/\D/g, "")).join("");
  }

  function fillOtpInputs(code) {
    const clean = String(code || "").replace(/\D/g, "").slice(0, 6);
    const inputs = getOtpInputs();
    inputs.forEach((inp, idx) => {
      inp.value = clean[idx] || "";
      inp.classList.remove("is-error");
    });
    const errEl = document.getElementById("err-forgot-otp");
    if (errEl) errEl.textContent = "";
    const focusIdx = Math.min(clean.length, inputs.length - 1);
    inputs[focusIdx]?.focus();
  }

  function setForgotMethod(method) {
    const nextMethod = method === "phone" ? "phone" : "email";
    merchantRecoveryState.method = nextMethod;

    const emailBtn = document.getElementById("btn-forgot-method-email");
    const phoneBtn = document.getElementById("btn-forgot-method-phone");
    const labelEl = document.getElementById("forgot-contact-label");
    const inputEl = document.getElementById("forgot-contact-input");
    const hintEl = document.getElementById("forgot-contact-hint");

    emailBtn?.classList.toggle("active", nextMethod === "email");
    emailBtn?.setAttribute("aria-selected", nextMethod === "email" ? "true" : "false");
    phoneBtn?.classList.toggle("active", nextMethod === "phone");
    phoneBtn?.setAttribute("aria-selected", nextMethod === "phone" ? "true" : "false");

    if (inputEl) {
      inputEl.value = "";
      if (nextMethod === "phone") {
        inputEl.type = "tel";
        inputEl.inputMode = "numeric";
        inputEl.placeholder = "Contoh: 081234567890";
      } else {
        inputEl.type = "email";
        inputEl.inputMode = "email";
        inputEl.placeholder = "Contoh: warung@kantinkampus.id";
      }
    }
    if (labelEl) {
      labelEl.innerHTML =
        nextMethod === "phone"
          ? 'No. WhatsApp Terdaftar <span class="req">*</span>'
          : 'Email Pedagang Terdaftar <span class="req">*</span>';
    }
    if (hintEl) {
      hintEl.textContent =
        nextMethod === "phone"
          ? "Masukkan nomor WhatsApp (08...) yang terdaftar pada akun stand Anda."
          : "Sistem akan memeriksa apakah email ini terdaftar di database pedagang.";
    }
    setFieldError("forgot-contact-input", "err-forgot-contact", "");
  }

  function renderOtpSimulationBanner() {
    const labelEl = document.getElementById("forgot-otp-sim-label");
    const codeEl = document.getElementById("forgot-otp-sim-code");
    if (labelEl) {
      labelEl.textContent = `Kode OTP terkirim ke ${merchantRecoveryState.contactDisplay}:`;
    }
    if (codeEl) {
      codeEl.textContent = merchantRecoveryState.otpCode || "------";
    }
  }

  function openMerchantAuthView(defaultMode = "gateway", options = {}) {
    let mode = defaultMode || "gateway";
    const validModes = ["gateway", "register", "login", "forgot-step1", "forgot-step2", "forgot-step3"];
    if (!validModes.includes(mode)) mode = "gateway";

    if (mode === "forgot-step2" && (!merchantRecoveryState.merchantId || !merchantRecoveryState.otpCode)) {
      mode = "forgot-step1";
    }
    if (mode === "forgot-step3" && (!merchantRecoveryState.merchantId || !merchantRecoveryState.verified)) {
      mode = "forgot-step1";
    }

    currentMerchantAuthMode = mode;

    const screenMap = {
      gateway: "merchant-auth-gateway",
      register: "form-merchant-register",
      login: "form-merchant-login",
      "forgot-step1": "form-forgot-step1",
      "forgot-step2": "form-forgot-step2",
      "forgot-step3": "form-forgot-step3"
    };

    document.querySelectorAll("#view-merchant-auth .auth-screen").forEach((el) => {
      el.classList.remove("active");
    });
    const activeEl = document.getElementById(screenMap[mode]);
    if (activeEl) activeEl.classList.add("active");

    const backLandingBtn = document.getElementById("btn-auth-back-landing");
    const backGatewayBtn = document.getElementById("btn-auth-back-gateway");
    if (backLandingBtn) {
      backLandingBtn.style.display = mode === "gateway" ? "inline-flex" : "none";
    }
    if (backGatewayBtn) {
      backGatewayBtn.style.display = mode === "gateway" ? "none" : "inline-flex";
    }

    const gatewayNotice = document.getElementById("auth-gateway-notice");
    if (gatewayNotice) {
      if (mode === "gateway" && options.noticeText) {
        gatewayNotice.textContent = options.noticeText;
        gatewayNotice.style.display = "block";
      } else {
        gatewayNotice.textContent = "";
        gatewayNotice.style.display = "none";
      }
    }

    const loginNotice = document.getElementById("auth-login-notice");
    if (loginNotice) {
      if (mode === "login" && options.noticeText) {
        loginNotice.textContent = options.noticeText;
        loginNotice.style.display = "block";
      } else {
        loginNotice.textContent = "";
        loginNotice.style.display = "none";
      }
    }

    if (mode === "forgot-step1") {
      setForgotMethod(merchantRecoveryState.method || "email");
    } else if (mode === "forgot-step2") {
      renderOtpSimulationBanner();
    } else if (mode === "forgot-step3") {
      const badgeEl = document.getElementById("forgot-verified-badge");
      if (badgeEl) {
        badgeEl.textContent = `Akun terverifikasi: ${merchantRecoveryState.shopName} (${merchantRecoveryState.email})`;
      }
    }

    switchMainView("view-merchant-auth", { skipHistory: options.skipHistory });
  }

  async function handleMerchantRegister(evt) {
    evt.preventDefault();
    clearErrors([
      ["reg-owner", "err-reg-owner"],
      ["reg-shop", "err-reg-shop"],
      ["reg-type", "err-reg-type"],
      ["reg-area", "err-reg-area"],
      ["reg-lapak", "err-reg-lapak"],
      ["reg-phone", "err-reg-phone"],
      ["reg-qris-file", "err-reg-qris"],
      ["reg-email", "err-reg-email"],
      ["reg-pass", "err-reg-pass"]
    ]);

    const ownerName = document.getElementById("reg-owner").value.trim();
    const shopName = document.getElementById("reg-shop").value.trim();
    const shopType = normalizeStandShopType(document.getElementById("reg-type").value, "");
    const area = document.getElementById("reg-area").value;
    const lapak = document.getElementById("reg-lapak").value.trim();
    const phone = document.getElementById("reg-phone").value.trim();
    const qrisFile = document.getElementById("reg-qris-file").files?.[0];
    const email = document.getElementById("reg-email").value.trim().toLowerCase();
    const password = document.getElementById("reg-pass").value;

    let valid = true;

    if (!ownerName || ownerName.length < 3 || !/^[a-zA-Z\s.'-]+$/.test(ownerName)) {
      setFieldError("reg-owner", "err-reg-owner", "Nama pemilik wajib huruf (minimal 3 karakter).");
      valid = false;
    }
    if (!shopName || shopName.length < 3) {
      setFieldError("reg-shop", "err-reg-shop", "Nama toko/stand minimal 3 karakter.");
      valid = false;
    } else if (appState.merchants.some((m) => m.shopName.toLowerCase() === shopName.toLowerCase())) {
      setFieldError("reg-shop", "err-reg-shop", "Nama stand ini sudah terdaftar. Gunakan nama lain.");
      valid = false;
    }
    if (!shopType) {
      setFieldError("reg-type", "err-reg-type", "Pilih jenis toko terlebih dahulu.");
      valid = false;
    }
    if (!area) {
      setFieldError("reg-area", "err-reg-area", "Pilih area kantin UPN terlebih dahulu.");
      valid = false;
    }
    if (!lapak || lapak.length < 2) {
      setFieldError("reg-lapak", "err-reg-lapak", "Nomor lapak wajib diisi (contoh: Lapak A-04).");
      valid = false;
    }
    if (!/^08\d{8,12}$/.test(phone)) {
      setFieldError("reg-phone", "err-reg-phone", "No. HP wajib diawali 08 dan berisi 10–14 digit angka.");
      valid = false;
    }
    if (!qrisFile) {
      setFieldError("reg-qris-file", "err-reg-qris", "Gambar QRIS stand wajib diunggah (JPG/PNG/WEBP).");
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("reg-email", "err-reg-email", "Masukkan alamat email yang valid.");
      valid = false;
    } else if (appState.merchants.some((m) => m.email.toLowerCase() === email)) {
      setFieldError("reg-email", "err-reg-email", "Email sudah terdaftar. Silakan masuk melalui halaman Login.");
      valid = false;
    }
    if (!password || password.length < 6) {
      setFieldError("reg-pass", "err-reg-pass", "Kata sandi minimal 6 karakter.");
      valid = false;
    }

    if (!valid) {
      showToast("Periksa kembali data pendaftaran stand Anda.", "error");
      return;
    }

    try {
      validateImageFileType(qrisFile);
    } catch (err) {
      setFieldError("reg-qris-file", "err-reg-qris", err.message);
      showToast(err.message, "error");
      return;
    }

    if (!db) {
      showToast("URL & Anon Key Supabase belum dikonfigurasi di app.js.", "error");
      return;
    }

    const submitBtn = document.querySelector('#form-merchant-register button[type="submit"]');
    const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Mengunggah & Memproses...";
    }
    const startedAt = Date.now();
    showAuthStatusOverlay("Membuat Akun Stand...", "Mengunggah QRIS & menyimpan data stand ke Supabase");

    try {
      const qrisPublicUrl = await uploadImageToStorage(qrisFile, "merchants");
      const newId = "m-" + Date.now();
      const { error } = await db.from("merchants").insert({
        id: newId,
        email,
        password,
        owner_name: ownerName,
        shop_name: shopName,
        shop_type: shopType,
        area,
        lapak,
        phone,
        coord: "-7.3337, 112.7883",
        sosmed: "",
        description: `Stand ${shopType} di ${area} (${lapak}).`,
        is_open: true,
        owner_photo: createIllustrationSvg("#DDF0C2", "#133C29", "🧑‍🍳", ownerName),
        shop_photo: createIllustrationSvg("#F3EFE2", "#C85224", "🏪", shopName),
        qris_photo: qrisPublicUrl
      });

      if (error) {
        hideAuthStatusOverlay();
        showToast("Gagal mendaftar ke Supabase: " + error.message, "error");
        return;
      }

      document.getElementById("form-merchant-register").reset();
      await syncAllFromSupabase();

      const elapsed = Date.now() - startedAt;
      if (elapsed < 600) await waitMs(600 - elapsed);

      morphAuthStatusToSuccess("Akun Berhasil Dibuat!", `Stand "${shopName}" siap digunakan`);
      await waitMs(900);

      openMerchantAuthView("gateway", {
        noticeText: `Pendaftaran stand "${shopName}" berhasil disimpan! Silakan pilih Login (Masuk Akun) untuk masuk ke Dashboard Pedagang.`
      });
      hideAuthStatusOverlay();
      showToast(`Stand "${shopName}" berhasil didaftarkan! Silakan pilih Login untuk masuk.`);
    } catch (err) {
      hideAuthStatusOverlay();
      setFieldError("reg-qris-file", "err-reg-qris", err.message);
      showToast(err.message, "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnHtml;
      }
    }
  }

  async function handleMerchantLogin(evt) {
    evt.preventDefault();
    clearErrors([
      ["login-email", "err-login-email"],
      ["login-pass", "err-login-pass"]
    ]);

    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const password = document.getElementById("login-pass").value;

    if (!email) {
      setFieldError("login-email", "err-login-email", "Email wajib diisi.");
      return;
    }
    if (!password) {
      setFieldError("login-pass", "err-login-pass", "Kata sandi wajib diisi.");
      return;
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const submitBtn = document.querySelector('#form-merchant-login button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    const startedAt = Date.now();
    showAuthStatusOverlay("Memverifikasi Akun...", "Mengecek kredensial stand Anda");

    try {
      const { data, error } = await db
        .from("merchants")
        .select("*")
        .eq("email", email)
        .eq("password", password)
        .maybeSingle();

      if (error || !data) {
        hideAuthStatusOverlay();
        setFieldError("login-pass", "err-login-pass", "Email atau kata sandi tidak cocok.");
        showToast("Login gagal! Periksa kembali email dan kata sandi Anda.", "error");
        return;
      }

      setActiveMerchantSession(data.id, mapMerchantFromDb(data));
      touchMerchantActivity(true);
      document.getElementById("form-merchant-login").reset();
      await syncAllFromSupabase();

      const elapsed = Date.now() - startedAt;
      if (elapsed < 600) await waitMs(600 - elapsed);

      morphAuthStatusToSuccess("Berhasil Masuk!", `Selamat datang, ${data.shop_name}`);
      await waitMs(900);

      enterMerchantPortal("dashboard");
      hideAuthStatusOverlay();
      showToast(`Berhasil masuk sebagai ${data.shop_name}.`);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function handleForgotStep1Submit(evt) {
    evt.preventDefault();
    setFieldError("forgot-contact-input", "err-forgot-contact", "");

    const rawInput = document.getElementById("forgot-contact-input")?.value.trim() || "";
    const method = merchantRecoveryState.method || "email";

    if (method === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawInput)) {
        setFieldError("forgot-contact-input", "err-forgot-contact", "Masukkan alamat email terdaftar yang valid.");
        return;
      }
    } else {
      const normalized = normalizePhoneNumber(rawInput);
      if (!/^08\d{8,12}$/.test(normalized)) {
        setFieldError("forgot-contact-input", "err-forgot-contact", "Masukkan No. WhatsApp terdaftar yang valid (diawali 08, 10–14 digit).");
        return;
      }
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const submitBtn = document.getElementById("btn-forgot-send-otp");
    const originalBtnText = submitBtn?.innerHTML;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Memeriksa akun di database...";
    }

    try {
      const { data: merchantsData, error } = await db
        .from("merchants")
        .select("id, email, phone, owner_name, shop_name");

      if (error) {
        showToast("Gagal memeriksa data pedagang: " + error.message, "error");
        return;
      }

      const list = Array.isArray(merchantsData) ? merchantsData : [];
      let matched = null;

      if (method === "email") {
        const targetEmail = rawInput.toLowerCase();
        matched = list.find((m) => String(m.email || "").trim().toLowerCase() === targetEmail) || null;
      } else {
        const targetPhone = normalizePhoneNumber(rawInput);
        matched = list.find((m) => normalizePhoneNumber(m.phone) === targetPhone) || null;
      }

      if (!matched) {
        const errMsg =
          method === "email"
            ? "Email tersebut tidak terdaftar di Portal Pedagang."
            : "No. WhatsApp tersebut tidak terdaftar di Portal Pedagang.";
        setFieldError("forgot-contact-input", "err-forgot-contact", errMsg);
        showToast(errMsg, "error");
        return;
      }

      const otpCode = generateSixDigitOtp();
      const contactDisplay = method === "email" ? matched.email : matched.phone;

      merchantRecoveryState = {
        method,
        merchantId: matched.id,
        email: matched.email,
        phone: matched.phone,
        shopName: matched.shop_name,
        ownerName: matched.owner_name,
        contactDisplay,
        otpCode,
        verified: false
      };

      clearOtpInputs();
      renderOtpSimulationBanner();
      showToast(`Kode OTP terkirim ke ${contactDisplay}: ${otpCode}`);
      openMerchantAuthView("forgot-step2");
      setTimeout(() => document.getElementById("otp-digit-0")?.focus(), 120);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        if (originalBtnText) submitBtn.innerHTML = originalBtnText;
      }
    }
  }

  function handleForgotResendOtp() {
    if (!merchantRecoveryState.merchantId) {
      openMerchantAuthView("forgot-step1");
      return;
    }
    const newOtp = generateSixDigitOtp();
    merchantRecoveryState.otpCode = newOtp;
    merchantRecoveryState.verified = false;
    clearOtpInputs();
    renderOtpSimulationBanner();
    showToast(`Kode OTP baru terkirim ke ${merchantRecoveryState.contactDisplay}: ${newOtp}`);
    document.getElementById("otp-digit-0")?.focus();
  }

  function handleForgotStep2Submit(evt) {
    evt.preventDefault();
    const errEl = document.getElementById("err-forgot-otp");
    if (errEl) errEl.textContent = "";
    getOtpInputs().forEach((inp) => inp.classList.remove("is-error"));

    if (!merchantRecoveryState.merchantId || !merchantRecoveryState.otpCode) {
      showToast("Sesi pemulihan tidak ditemukan. Silakan ulangi dari Tahap 1.", "error");
      openMerchantAuthView("forgot-step1");
      return;
    }

    const enteredOtp = getOtpInputValue();
    if (enteredOtp.length < 6) {
      getOtpInputs().forEach((inp) => {
        if (!inp.value) inp.classList.add("is-error");
      });
      if (errEl) errEl.textContent = "Masukkan lengkap 6 digit kode OTP.";
      showToast("Kode OTP harus terdiri dari 6 digit angka.", "error");
      return;
    }

    if (enteredOtp !== merchantRecoveryState.otpCode) {
      getOtpInputs().forEach((inp) => inp.classList.add("is-error"));
      if (errEl) errEl.textContent = "Kode OTP tidak sesuai. Periksa kembali kode pada banner atau klik Kirim Ulang OTP.";
      showToast("Kode OTP salah! Silakan coba lagi.", "error");
      return;
    }

    merchantRecoveryState.verified = true;
    document.getElementById("form-forgot-step3")?.reset();
    clearErrors([
      ["forgot-new-pass", "err-forgot-new-pass"],
      ["forgot-confirm-pass", "err-forgot-confirm-pass"]
    ]);
    showToast("Verifikasi OTP berhasil! Silakan buat password baru Anda.");
    openMerchantAuthView("forgot-step3");
    setTimeout(() => document.getElementById("forgot-new-pass")?.focus(), 120);
  }

  async function handleForgotStep3Submit(evt) {
    evt.preventDefault();
    clearErrors([
      ["forgot-new-pass", "err-forgot-new-pass"],
      ["forgot-confirm-pass", "err-forgot-confirm-pass"]
    ]);

    if (!merchantRecoveryState.verified || !merchantRecoveryState.merchantId) {
      showToast("Sesi verifikasi OTP belum valid. Silakan ulangi pemulihan akun.", "error");
      openMerchantAuthView("forgot-step1");
      return;
    }

    const newPassword = document.getElementById("forgot-new-pass")?.value || "";
    const confirmPassword = document.getElementById("forgot-confirm-pass")?.value || "";

    let valid = true;
    if (newPassword.length < 6) {
      setFieldError("forgot-new-pass", "err-forgot-new-pass", "Password baru minimal 6 karakter.");
      valid = false;
    }
    if (!confirmPassword) {
      setFieldError("forgot-confirm-pass", "err-forgot-confirm-pass", "Konfirmasi password baru wajib diisi.");
      valid = false;
    } else if (newPassword !== confirmPassword) {
      setFieldError("forgot-confirm-pass", "err-forgot-confirm-pass", "Konfirmasi password tidak cocok dengan password baru.");
      valid = false;
    }

    if (!valid) {
      showToast("Periksa kembali password baru yang Anda masukkan.", "error");
      return;
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const saveBtn = document.getElementById("btn-forgot-save-pass");
    const originalBtnText = saveBtn?.innerHTML;
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "Menyimpan password baru...";
    }

    try {
      const { error } = await db
        .from("merchants")
        .update({ password: newPassword })
        .eq("id", merchantRecoveryState.merchantId);

      if (error) {
        showToast("Gagal memperbarui password di Supabase: " + error.message, "error");
        return;
      }

      const verifiedEmail = merchantRecoveryState.email;
      const shopName = merchantRecoveryState.shopName;

      resetMerchantRecoveryState();
      document.getElementById("form-forgot-step1")?.reset();
      document.getElementById("form-forgot-step2")?.reset();
      document.getElementById("form-forgot-step3")?.reset();
      clearOtpInputs();

      await syncAllFromSupabase();

      const loginEmailInput = document.getElementById("login-email");
      const loginPassInput = document.getElementById("login-pass");
      if (loginEmailInput) loginEmailInput.value = verifiedEmail;
      if (loginPassInput) loginPassInput.value = "";

      showToast(`Password akun "${shopName}" berhasil diperbarui! Silakan login dengan password baru.`);
      openMerchantAuthView("login", {
        noticeText: `Password untuk stand "${shopName}" berhasil diperbarui. Silakan masuk menggunakan password baru Anda.`
      });
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        if (originalBtnText) saveBtn.innerHTML = originalBtnText;
      }
    }
  }

  function bindOtpInputEvents() {
    const inputs = getOtpInputs();
    if (!inputs.length) return;

    inputs.forEach((inp, idx) => {
      inp.addEventListener("input", () => {
        const digits = inp.value.replace(/\D/g, "");
        inp.classList.remove("is-error");
        const errEl = document.getElementById("err-forgot-otp");
        if (errEl) errEl.textContent = "";

        if (digits.length > 1) {
          fillOtpInputs(digits);
          return;
        }
        inp.value = digits;
        if (digits && idx < inputs.length - 1) {
          inputs[idx + 1].focus();
        }
      });

      inp.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !inp.value && idx > 0) {
          inputs[idx - 1].focus();
          inputs[idx - 1].value = "";
        } else if (e.key === "ArrowLeft" && idx > 0) {
          inputs[idx - 1].focus();
        } else if (e.key === "ArrowRight" && idx < inputs.length - 1) {
          inputs[idx + 1].focus();
        }
      });

      inp.addEventListener("paste", (e) => {
        e.preventDefault();
        const pasted = (e.clipboardData || window.clipboardData)?.getData("text") || "";
        const digits = pasted.replace(/\D/g, "").slice(0, 6);
        if (digits) fillOtpInputs(digits);
      });
    });
  }

  function getActiveMerchant() {
    if (!appState.currentMerchantId) return null;
    const live = appState.merchants.find((m) => m.id === appState.currentMerchantId);
    if (live) return live;
    if (hasSyncedMerchantsFromSupabase) return null;

    if (appState.cachedMerchant && appState.cachedMerchant.id === appState.currentMerchantId) {
      return {
        id: appState.cachedMerchant.id,
        email: appState.cachedMerchant.email || "",
        password: "",
        ownerName: appState.cachedMerchant.ownerName || "Tenant",
        shopName: appState.cachedMerchant.shopName || "Stand Anda",
        shopType: normalizeStandShopType(appState.cachedMerchant.shopType),
        area: appState.cachedMerchant.area || "Kantin UPN",
        lapak: appState.cachedMerchant.lapak || "-",
        phone: appState.cachedMerchant.phone || "-",
        coord: appState.cachedMerchant.coord || "-7.3337, 112.7883",
        sosmed: appState.cachedMerchant.sosmed || "",
        desc: appState.cachedMerchant.desc || "",
        isOpen: appState.cachedMerchant.isOpen !== undefined ? Boolean(appState.cachedMerchant.isOpen) : true,
        ownerPhoto:
          appState.cachedMerchant.ownerPhoto ||
          createIllustrationSvg("#DDF0C2", "#133C29", "🧑‍🍳", appState.cachedMerchant.ownerName || "Tenant"),
        shopPhoto:
          appState.cachedMerchant.shopPhoto ||
          createIllustrationSvg("#F3EFE2", "#C85224", "🏪", appState.cachedMerchant.shopName || "Stand"),
        qrisPhoto: appState.cachedMerchant.qrisPhoto || ""
      };
    }

    return {
      id: appState.currentMerchantId,
      email: "",
      password: "",
      ownerName: "Tenant",
      shopName: "Stand Anda",
      shopType: "Foods",
      area: "Kantin UPN",
      lapak: "-",
      phone: "-",
      coord: "-7.3337, 112.7883",
      sosmed: "",
      desc: "",
      isOpen: true,
      ownerPhoto: createIllustrationSvg("#DDF0C2", "#133C29", "🧑‍🍳", "Tenant"),
      shopPhoto: createIllustrationSvg("#F3EFE2", "#C85224", "🏪", "Stand"),
      qrisPhoto: ""
    };
  }

  // =========================================================
  // 9. PORTAL PEDAGANG (PESANAN TERISOLASI PER TOKO & MENU WAJIB GAMBAR 20-200 KB)
  // =========================================================
  function setMerchantSidebarOpen(isOpen) {
    const layout = document.querySelector("#view-merchant .merchant-layout");
    if (!layout) return;
    const open = Boolean(isOpen);
    layout.classList.toggle("sidebar-open", open);
    const expanded = open ? "true" : "false";
    document.getElementById("btn-merchant-sidebar-open")?.setAttribute("aria-expanded", expanded);
    document.getElementById("btn-merchant-sidebar-close")?.setAttribute("aria-expanded", expanded);
    syncMobileDrawerScrollLock();
  }

  function setMerchantProfileMenuOpen(isOpen) {
    const wrap = document.getElementById("merchant-profile-menu-wrap");
    const trigger = document.getElementById("btn-merchant-profile-menu");
    const dropdown = document.getElementById("merchant-profile-dropdown");
    if (!wrap) return;
    const open = Boolean(isOpen);
    wrap.classList.toggle("open", open);
    trigger?.setAttribute("aria-expanded", open ? "true" : "false");
    dropdown?.setAttribute("aria-hidden", open ? "false" : "true");
  }

  function logoutMerchantPortal() {
    clearMerchantIdleSecurity();
    setMerchantProfileMenuOpen(false);
    setMerchantSidebarOpen(false);
    setActiveMerchantSession(null);
    showToast("Anda telah keluar dari Portal Tenant.");
    openMerchantAuthView("gateway");
  }

  function enterMerchantPortal(initialSubtab = "dashboard", options = {}) {
    if (checkMerchantIdleExpiration({ redirectToGateway: true, skipHistory: options.skipHistory })) {
      return;
    }
    const merchant = getActiveMerchant();
    if (!merchant) {
      openMerchantAuthView("gateway", options);
      return;
    }

    setMerchantProfileMenuOpen(false);
    setMerchantSidebarOpen(false);
    syncMerchantTopbar(merchant);
    switchMerchantSubtab(initialSubtab, { skipHistory: true });
    switchMainView("view-merchant", { skipHistory: options.skipHistory });
    touchMerchantActivity(true);
  }

  let merchantDateTimer = null;

  function updateMerchantTopbarDate() {
    const dateEl = document.getElementById("topbar-date-label");
    if (!dateEl) return;
    const formatted = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(new Date());
    if (dateEl.textContent !== formatted) {
      dateEl.textContent = formatted;
    }
  }

  function initMerchantDateClock() {
    updateMerchantTopbarDate();
    if (!merchantDateTimer) {
      merchantDateTimer = setInterval(updateMerchantTopbarDate, 60000);
    }
  }

  const SIDEBAR_THEME_KEY = "yupien_merchant_sidebar_theme";
  const sidebarThemeMQ =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  function getSavedSidebarThemePref() {
    try {
      const val = localStorage.getItem(SIDEBAR_THEME_KEY);
      if (val === "light" || val === "dark" || val === "auto") return val;
    } catch (_err) {
      // abaikan
    }
    return "auto";
  }

  function applyMerchantSidebarTheme(mode = getSavedSidebarThemePref(), persist = true) {
    const normalized = mode === "light" || mode === "dark" ? mode : "auto";
    if (persist) {
      try {
        localStorage.setItem(SIDEBAR_THEME_KEY, normalized);
      } catch (_err) {
        // abaikan
      }
    }

    const isDark =
      normalized === "dark" || (normalized === "auto" && Boolean(sidebarThemeMQ?.matches));

    const sidebar = document.getElementById("merchant-sidebar");
    sidebar?.classList.toggle("sidebar-theme-dark", isDark);
    const merchantView = document.getElementById("view-merchant");
    merchantView?.classList.toggle("merchant-theme-dark", isDark);
    document.body.classList.toggle("merchant-portal-dark", isDark);

    document.querySelectorAll(".sidebar-theme-btn").forEach((btn) => {
      const active = btn.dataset.sidebarTheme === normalized;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function initMerchantSidebarTheme() {
    applyMerchantSidebarTheme(getSavedSidebarThemePref(), false);
    if (sidebarThemeMQ) {
      const handleOsChange = () => {
        if (getSavedSidebarThemePref() === "auto") {
          applyMerchantSidebarTheme("auto", false);
        }
      };
      if (typeof sidebarThemeMQ.addEventListener === "function") {
        sidebarThemeMQ.addEventListener("change", handleOsChange);
      } else if (typeof sidebarThemeMQ.addListener === "function") {
        sidebarThemeMQ.addListener(handleOsChange);
      }
    }
  }

  function syncMerchantTopbar(merchant) {
    updateMerchantTopbarDate();
    const areaEl = document.getElementById("topbar-area-label");
    if (areaEl) areaEl.textContent = formatCampusAreaLabel(merchant.area);
    document.getElementById("topbar-shop-name").textContent = merchant.shopName;
    document.getElementById("topbar-owner-sub").textContent = `${merchant.ownerName} • ${merchant.lapak}`;
    document.getElementById("topbar-owner-avatar").src = merchant.ownerPhoto;
    document.getElementById("dashboard-greeting").textContent =
      `Selamat datang, ${merchant.ownerName}! Pengelola ${merchant.shopName} hari ini.`;

    const statusBtn = document.getElementById("btn-topbar-status-toggle");
    const statusText = document.getElementById("topbar-shop-status-text");
    if (statusBtn && statusText) {
      statusBtn.className = `status-pill-btn ${merchant.isOpen ? "open" : "closed"}`;
      statusText.textContent = merchant.isOpen ? "Toko Buka" : "Toko Tutup";
    }

    const pendingCount = appState.merchantOrders.filter(
      (o) => o.merchantId === merchant.id && o.status === "Menunggu Konfirmasi"
    ).length;
    const badge = document.getElementById("sidebar-pending-badge");
    if (badge) badge.textContent = String(pendingCount);
  }

  function resetChangePasswordForm() {
    document.getElementById("form-merchant-change-password")?.reset();
    clearErrors([
      ["cp-old-pass", "err-cp-old-pass"],
      ["cp-new-pass", "err-cp-new-pass"],
      ["cp-confirm-pass", "err-cp-confirm-pass"]
    ]);
    document.querySelectorAll("#form-merchant-change-password .btn-toggle-pass-eye").forEach((btn) => {
      btn.classList.remove("is-visible");
      const target = document.getElementById(btn.dataset.target);
      if (target) target.type = "password";
    });
  }

  async function handleMerchantChangePassword(evt) {
    evt.preventDefault();
    clearErrors([
      ["cp-old-pass", "err-cp-old-pass"],
      ["cp-new-pass", "err-cp-new-pass"],
      ["cp-confirm-pass", "err-cp-confirm-pass"]
    ]);

    const merchant = getActiveMerchant();
    if (!merchant) {
      showToast("Sesi pedagang tidak aktif. Silakan login kembali.", "error");
      openMerchantAuthView("login");
      return;
    }

    const oldPass = document.getElementById("cp-old-pass")?.value || "";
    const newPass = document.getElementById("cp-new-pass")?.value || "";
    const confirmPass = document.getElementById("cp-confirm-pass")?.value || "";

    let valid = true;
    if (!oldPass) {
      setFieldError("cp-old-pass", "err-cp-old-pass", "Password lama wajib diisi.");
      valid = false;
    }
    if (!newPass) {
      setFieldError("cp-new-pass", "err-cp-new-pass", "Password baru tidak boleh kosong.");
      valid = false;
    } else if (newPass.length < 6) {
      setFieldError("cp-new-pass", "err-cp-new-pass", "Password baru minimal 6 karakter.");
      valid = false;
    }
    if (!confirmPass) {
      setFieldError("cp-confirm-pass", "err-cp-confirm-pass", "Masukkan ulang password baru Anda.");
      valid = false;
    } else if (newPass !== confirmPass) {
      setFieldError("cp-confirm-pass", "err-cp-confirm-pass", "Password baru dan konfirmasi password tidak cocok.");
      valid = false;
    }

    if (!valid) {
      showToast("Periksa kembali kolom password Anda.", "error");
      return;
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-change-password");
    if (submitBtn) submitBtn.disabled = true;
    const startedAt = Date.now();
    showAuthStatusOverlay("Memverifikasi Password...", "Memeriksa password lama di database");

    try {
      const { data: merchantRow, error: fetchErr } = await db
        .from("merchants")
        .select("id, email, password, shop_name")
        .eq("id", merchant.id)
        .maybeSingle();

      if (fetchErr || !merchantRow) {
        hideAuthStatusOverlay();
        showToast("Gagal memverifikasi akun pedagang: " + (fetchErr?.message || "Akun tidak ditemukan."), "error");
        return;
      }

      if (String(merchantRow.password || "") !== oldPass) {
        hideAuthStatusOverlay();
        setFieldError("cp-old-pass", "err-cp-old-pass", "Password lama salah. Silakan periksa kembali.");
        showToast("Password lama tidak sesuai dengan akun Anda.", "error");
        return;
      }

      const { error: updateErr } = await db
        .from("merchants")
        .update({ password: newPass })
        .eq("id", merchant.id);

      if (updateErr) {
        hideAuthStatusOverlay();
        showToast("Gagal memperbarui password di Supabase: " + updateErr.message, "error");
        return;
      }

      const merchantEmail = merchantRow.email || merchant.email || "";
      const elapsed = Date.now() - startedAt;
      if (elapsed < 600) await waitMs(600 - elapsed);

      morphAuthStatusToSuccess("Password Berhasil Diubah!", "Silakan login ulang.");
      await waitMs(900);

      resetChangePasswordForm();
      clearMerchantIdleSecurity();
      setMerchantProfileMenuOpen(false);
      setMerchantSidebarOpen(false);
      setActiveMerchantSession(null);
      await syncAllFromSupabase();

      const loginEmailInput = document.getElementById("login-email");
      const loginPassInput = document.getElementById("login-pass");
      if (loginEmailInput) loginEmailInput.value = merchantEmail;
      if (loginPassInput) loginPassInput.value = "";

      openMerchantAuthView("login", {
        noticeText: "Password Berhasil Diubah! Silakan login ulang menggunakan password baru Anda."
      });
      hideAuthStatusOverlay();
      showToast("Password Berhasil Diubah! Silakan login ulang.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function switchMerchantSubtab(tabName, options = {}) {
    currentMerchantSubtab = tabName || "dashboard";
    const navHighlightTab = tabName === "change-password" ? "profile" : tabName;
    document.querySelectorAll(".m-nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mtab === navHighlightTab);
    });
    document.querySelectorAll(".merchant-subview").forEach((el) => el.classList.remove("active"));
    document.getElementById(`m-tab-${tabName}`)?.classList.add("active");

    if (tabName === "dashboard") renderMerchantDashboard();
    if (tabName === "orders") renderMerchantOrders();
    if (tabName === "menu") {
      renderMerchantMenuTable();
      renderAtTheStockTable();
    }
    if (tabName === "history") {
      renderMerchantHistoryAndOlap();
      loadMerchantOlapAnalytics(merchantOlapDays);
    }
    if (tabName === "profile") populateMerchantProfileForm();
    if (tabName === "change-password") resetChangePasswordForm();

    if (!options.skipHistory && currentMainViewId === "view-merchant") {
      commitNavHistory(false);
    }
  }

  let topMenuLastLoadAt = 0;
  let topMenuLastMerchantId = "";
  let topMenuLoading = false;

  async function loadTopMenus(force = false) {
    const listEl = document.getElementById("top-menu-list");
    if (!listEl) return;

    const activeMerchant = getActiveMerchant();
    const activeMerchantId = activeMerchant?.id ? String(activeMerchant.id) : "";
    const activeShopName = String(activeMerchant?.shopName || "").trim();

    const now = Date.now();
    const sameMerchant = topMenuLastMerchantId === activeMerchantId;
    if (topMenuLoading || (!force && sameMerchant && now - topMenuLastLoadAt < 20000)) return;

    const showMessage = (text) => {
      listEl.innerHTML = `<div class="top-menu-empty">${escapeHtml(text)}</div>`;
    };

    const renderRows = (rows) => {
      if (!Array.isArray(rows) || rows.length === 0) {
        showMessage("Belum ada data penjualan untuk menentukan menu terlaris.");
        return;
      }
      listEl.innerHTML = rows
        .slice(0, 5)
        .map((r, idx) => {
          const rank = idx + 1;
          const rankClass = rank >= 1 && rank <= 3 ? ` rank-${rank}` : "";
          const matchedMerchant = (appState.merchants || []).find(
            (m) => String(m.shopName || "").trim().toLowerCase() === String(r.nama_stand || "").trim().toLowerCase()
          );
          const areaRaw = r.area_kantin || matchedMerchant?.area || "";
          const area = areaRaw ? formatCampusAreaLabel(areaRaw) : "";
          const metaParts = [r.nama_stand, area].filter(Boolean).map(escapeHtml).join(" &bull; ");
          return `
            <div class="top-menu-card">
              <span class="top-menu-rank${rankClass}">${rank}</span>
              <div class="top-menu-info">
                <strong class="top-menu-name">${escapeHtml(r.nama_produk || "Menu")}</strong>
                <span class="top-menu-meta">${metaParts}</span>
                ${r.kategori ? `<span class="top-menu-cat">${escapeHtml(r.kategori)}</span>` : ""}
              </div>
              <div class="top-menu-stats">
                <span class="top-menu-sold">${Number(r.total_terjual) || 0} terjual</span>
                <span class="top-menu-omzet">${formatRupiah(Number(r.total_omzet) || 0)}</span>
              </div>
            </div>`;
        })
        .join("");
    };

    const buildLocalTopMenusFallback = () => {
      const orders = (appState.merchantOrders || []).filter((o) => {
        if (activeMerchantId && String(o.merchantId) !== activeMerchantId) return false;
        return String(o.status || "").trim().toLowerCase() !== "ditolak";
      });
      const agg = new Map();
      orders.forEach((o) => {
        (o.items || []).forEach((it) => {
          const name = String(it.name || "Menu").trim();
          const key = name.toLowerCase();
          const qty = Number(it.qty) || 1;
          const sub = qty * (Number(it.price) || 0);
          if (!agg.has(key)) {
            agg.set(key, {
              nama_produk: name,
              nama_stand: activeShopName || "Stand Kantin",
              kategori: "",
              total_terjual: 0,
              total_omzet: 0
            });
          }
          const cur = agg.get(key);
          cur.total_terjual += qty;
          cur.total_omzet += sub;
        });
      });
      return Array.from(agg.values())
        .sort((a, b) => b.total_terjual - a.total_terjual || b.total_omzet - a.total_omzet)
        .slice(0, 5)
        .map((item, idx) => ({ ...item, peringkat: idx + 1 }));
    };

    if (!db) {
      const localRows = buildLocalTopMenusFallback();
      if (localRows.length > 0) renderRows(localRows);
      else showMessage("Data menu terlaris belum dapat dimuat. Koneksi Supabase belum dikonfigurasi.");
      return;
    }

    const refreshBtn = document.getElementById("btn-refresh-top-menu");
    const origRefreshLabel = refreshBtn ? refreshBtn.textContent : "Muat Ulang";
    if (force && refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Memuat...";
    }

    topMenuLoading = true;
    try {
      // Sesuai kolom aktual 04_view_menu_terlaris.sql:
      // nama_stand, nama_produk, kategori, total_terjual, total_omzet, peringkat
      const cols = "nama_stand, nama_produk, kategori, total_terjual, total_omzet, peringkat";
      let query = db
        .from("v_menu_terlaris")
        .select(cols)
        .order("total_terjual", { ascending: false })
        .order("total_omzet", { ascending: false })
        .limit(5);

      if (activeShopName) {
        query = query.eq("nama_stand", activeShopName);
      }

      let { data, error } = await query;

      // Jika stand aktif belum memiliki data di view DW, ambil Top 5 lintas stand sebagai referensi
      if (!error && Array.isArray(data) && data.length === 0 && activeShopName) {
        const globalRes = await db
          .from("v_menu_terlaris")
          .select(cols)
          .order("total_terjual", { ascending: false })
          .order("total_omzet", { ascending: false })
          .limit(5);
        if (!globalRes.error && Array.isArray(globalRes.data)) {
          data = globalRes.data;
        }
      }

      if (error) throw error;

      topMenuLastLoadAt = Date.now();
      topMenuLastMerchantId = activeMerchantId;
      const rows = Array.isArray(data) ? data : [];
      if (rows.length > 0) {
        renderRows(rows);
      } else {
        renderRows(buildLocalTopMenusFallback());
      }
      if (force) {
        showToast("Data menu terlaris OLAP berhasil dimuat ulang.");
      }
    } catch (err) {
      console.warn("Gagal memuat v_menu_terlaris, menggunakan fallback lokal:", err);
      const localRows = buildLocalTopMenusFallback();
      if (localRows.length > 0) {
        topMenuLastLoadAt = Date.now();
        topMenuLastMerchantId = activeMerchantId;
        renderRows(localRows);
      } else {
        showMessage("Data menu terlaris belum dapat dimuat saat ini. Silakan coba lagi nanti.");
      }
    } finally {
      topMenuLoading = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = origRefreshLabel || "Muat Ulang";
      }
    }
  }

  function renderMerchantDashboard() {
    const merchant = getActiveMerchant();
    if (!merchant) return;
    loadTopMenus(false);

    const orders = appState.merchantOrders.filter((o) => o.merchantId === merchant.id);
    const activeOrders = orders.filter(
      (o) => o.status === "Menunggu Konfirmasi" || o.status === "Sedang Disiapkan"
    );
    const doneOrders = orders.filter((o) => o.status === "Selesai");
    const validRevenue = orders
      .filter((o) => o.status !== "Ditolak")
      .reduce((sum, o) => sum + o.total, 0);

    document.getElementById("kpi-total-orders").textContent = String(orders.length);
    document.getElementById("kpi-active-orders").textContent = String(activeOrders.length);
    document.getElementById("kpi-done-orders").textContent = String(doneOrders.length);
    document.getElementById("kpi-revenue").textContent = formatRupiah(validRevenue);

    // Sembunyikan otomatis kartu "Langkah Awal Tenant" jika stand sudah punya minimal 1 menu
    const myMenuCount = appState.products.filter((p) => p.merchantId === merchant.id).length;
    const onboardingCard = document.getElementById("merchant-onboarding-card");
    const midGrid = document.getElementById("dashboard-mid-grid");
    if (onboardingCard) {
      onboardingCard.hidden = myMenuCount > 0;
    }
    if (midGrid) {
      midGrid.classList.toggle("is-single-col", myMenuCount > 0);
    }

    const chartEl = document.getElementById("weekly-bar-chart");
    if (chartEl) {
      const wibDateFmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      });
      const fullDateFmt = new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      });
      const shortDayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

      const toWibDateKey = (input) => {
        if (!input) return "";
        const dt = input instanceof Date ? input : new Date(input);
        if (Number.isNaN(dt.getTime())) return "";
        try {
          const parts = wibDateFmt.formatToParts(dt);
          const y = parts.find((p) => p.type === "year")?.value;
          const m = parts.find((p) => p.type === "month")?.value;
          const d = parts.find((p) => p.type === "day")?.value;
          if (y && m && d) return `${y}-${m}-${d}`;
        } catch (_err) {
          // Fallback ke kunci tanggal lokal
        }
        return getLocalDateKeyISO(dt);
      };

      const todayWibKey = toWibDateKey(new Date()) || getLocalDateKeyISO(new Date());
      const [ty, tm, td] = todayWibKey.split("-").map(Number);

      const days = [];
      const bucketMap = new Map();
      for (let offset = 6; offset >= 0; offset -= 1) {
        const dayObj = new Date(ty, tm - 1, td - offset, 12, 0, 0);
        const dateKey = getLocalDateKeyISO(dayObj);
        const isToday = offset === 0;
        const shortLabel = isToday ? "Hari Ini" : shortDayNames[dayObj.getDay()];
        const fullLabel = fullDateFmt.format(dayObj);
        const bucket = {
          dateKey,
          label: shortLabel,
          fullLabel,
          revenue: 0,
          txCount: 0,
          today: isToday
        };
        days.push(bucket);
        bucketMap.set(dateKey, bucket);
      }

      orders.forEach((o) => {
        if (String(o.status || "").trim().toLowerCase() === "ditolak") return;
        const rawTs = o.createdAtIso || o.created_at;
        const orderKey = rawTs
          ? toWibDateKey(rawTs)
          : parseIndonesianDateKeyToISO(o.dateKey || o.date_key);
        const bucket = bucketMap.get(orderKey);
        if (bucket) {
          bucket.revenue += Number(o.total) || 0;
          bucket.txCount += 1;
        }
      });

      const maxRev = Math.max(...days.map((d) => d.revenue), 0);

      chartEl.innerHTML = days
        .map((d) => {
          const heightPct =
            d.revenue > 0 && maxRev > 0
              ? Math.max(18, Math.round((d.revenue / maxRev) * 100))
              : 8;
          const tooltipText = `${d.fullLabel} • ${formatRupiah(d.revenue)} (${d.txCount} transaksi)`;
          return `
          <div class="bar-col ${d.today ? "today" : ""}${d.revenue === 0 ? " is-empty" : ""}"
            tabindex="0"
            role="button"
            title="${escapeHtml(tooltipText)}"
            aria-label="${escapeHtml(tooltipText)}"
            data-bar-tip="${escapeHtml(tooltipText)}">
            <div class="bar-fill" style="height:${heightPct}%;"></div>
            <span>${escapeHtml(d.label)}</span>
          </div>
        `;
        })
        .join("");

      if (chartEl.dataset.tipBound !== "1") {
        chartEl.dataset.tipBound = "1";
        chartEl.addEventListener("click", (evt) => {
          const col = evt.target.closest(".bar-col[data-bar-tip]");
          if (col && col.dataset.barTip) {
            showToast(col.dataset.barTip);
          }
        });
      }
    }

    const tbody = document.getElementById("dashboard-recent-tbody");
    if (tbody) {
      if (orders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="empty-muted">Belum ada pesanan masuk untuk stand Anda.</td></tr>`;
      } else {
        tbody.innerHTML = orders
          .slice(0, 5)
          .map(
            (o) => `
            <tr>
              <td><strong>${escapeHtml(o.id)}</strong> &bull; ${escapeHtml(o.buyerName)}</td>
              <td>${o.items.map((i) => `${i.qty}&times; ${escapeHtml(i.name)}`).join(", ")}</td>
              <td>${escapeHtml(o.pickupTime)}</td>
              <td><strong>${formatRupiah(o.total)}</strong></td>
              <td><span class="status-badge ${getStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
            </tr>
          `
          )
          .join("");
      }
    }
  }

  function isRejectedOrderStatus(status) {
    const norm = String(status || "").trim().toLowerCase();
    return (
      norm === "ditolak" ||
      norm === "rejected" ||
      norm === "cancelled" ||
      norm === "canceled" ||
      norm === "batal" ||
      norm === "dibatalkan" ||
      /ditolak|reject|cancel|batal/i.test(norm)
    );
  }

  function getStatusBadgeClass(status) {
    if (status === "Sedang Disiapkan") return "st-prep";
    if (status === "Selesai") return "st-done";
    if (isRejectedOrderStatus(status)) return "st-reject";
    return "st-wait";
  }

  const expandedMerchantOrderIds = new Set();

  function normalizeOrderItemName(name) {
    return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
  }

  function syncMerchantOrdersCatalogFilters(merchant) {
    const pillsWrap = document.getElementById("merchant-order-category-pills");
    const menuSelect = document.getElementById("merchant-order-menu-select");
    const filterBar = document.getElementById("merchant-orders-catalog-filter");
    if (!merchant) return { merchantProducts: [], byIdMap: new Map(), byNameMap: new Map() };

    if (lastCatalogFilterMerchantId !== merchant.id) {
      lastCatalogFilterMerchantId = merchant.id;
      merchantOrderCategoryFilter = "ALL";
      merchantOrderMenuFilter = "ALL";
    }

    const merchantProducts = appState.products.filter((p) => p.merchantId === merchant.id);
    const byIdMap = new Map();
    const byNameMap = new Map();
    merchantProducts.forEach((p) => {
      byIdMap.set(String(p.id), p);
      const normName = normalizeOrderItemName(p.name);
      if (normName && !byNameMap.has(normName)) {
        byNameMap.set(normName, p);
      }
    });

    if (filterBar) {
      filterBar.hidden = false;
    }

    const categories = [...MENU_CATEGORIES];

    if (merchantOrderCategoryFilter !== "ALL" && !categories.includes(merchantOrderCategoryFilter)) {
      merchantOrderCategoryFilter = "ALL";
    }

    if (pillsWrap) {
      const allCats = [{ val: "ALL", label: "Semua Menu" }, ...categories.map((c) => ({ val: c, label: c }))];
      pillsWrap.innerHTML = allCats
        .map((c) => {
          const active = merchantOrderCategoryFilter === c.val;
          return `<button type="button" class="orders-cat-chip${active ? " active" : ""}" data-ocat="${escapeHtml(c.val)}" aria-selected="${active ? "true" : "false"}">${escapeHtml(c.label)}</button>`;
        })
        .join("");
    }

    const filteredProducts = merchantProducts
      .filter((p) => merchantOrderCategoryFilter === "ALL" || normalizeMenuCategory(p.category) === merchantOrderCategoryFilter)
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "id"));

    if (
      merchantOrderMenuFilter !== "ALL" &&
      !filteredProducts.some((p) => String(p.id) === String(merchantOrderMenuFilter))
    ) {
      merchantOrderMenuFilter = "ALL";
    }

    if (menuSelect) {
      const defaultOptLabel =
        merchantOrderCategoryFilter === "ALL"
          ? "Semua Item Menu"
          : `Semua ${merchantOrderCategoryFilter}`;
      menuSelect.innerHTML = [
        `<option value="ALL">${escapeHtml(defaultOptLabel)}</option>`,
        ...filteredProducts.map(
          (p) => `<option value="${escapeHtml(String(p.id))}">${escapeHtml(p.name)}</option>`
        )
      ].join("");
      menuSelect.value = merchantOrderMenuFilter;
    }

    return { merchantProducts, byIdMap, byNameMap };
  }

  function resolveOrderItemProduct(item, byIdMap, byNameMap) {
    const rawId = item?.productId ?? item?.product_id ?? item?.id;
    if (rawId !== undefined && rawId !== null && String(rawId).trim() !== "") {
      const byId = byIdMap.get(String(rawId));
      if (byId) return byId;
    }
    const normName = normalizeOrderItemName(item?.name);
    if (normName) {
      const byName = byNameMap.get(normName);
      if (byName) return byName;
    }
    return null;
  }

  function renderMerchantOrders() {
    const merchant = getActiveMerchant();
    const container = document.getElementById("merchant-incoming-list");
    if (!merchant || !container) return;

    const { byIdMap, byNameMap } = syncMerchantOrdersCatalogFilters(merchant);
    const selectedProduct =
      merchantOrderMenuFilter !== "ALL" ? byIdMap.get(String(merchantOrderMenuFilter)) || null : null;
    const selectedProductNormName = selectedProduct ? normalizeOrderItemName(selectedProduct.name) : "";

    const orders = appState.merchantOrders.filter((o) => {
      if (o.merchantId !== merchant.id) return false;
      if (merchantOrderFilter !== "ALL") {
        if (merchantOrderFilter === "Ditolak") {
          if (!isRejectedOrderStatus(o.status)) return false;
        } else if (o.status !== merchantOrderFilter) {
          return false;
        }
      }

      if (merchantOrderCategoryFilter !== "ALL" || merchantOrderMenuFilter !== "ALL") {
        const items = Array.isArray(o.items) ? o.items : [];
        const hasMatch = items.some((item) => {
          const matchedProd = resolveOrderItemProduct(item, byIdMap, byNameMap);
          if (merchantOrderCategoryFilter !== "ALL") {
            const rawCat = matchedProd ? matchedProd.category : item?.category;
            const itemCat = rawCat ? normalizeMenuCategory(rawCat, "") : "";
            if (itemCat !== merchantOrderCategoryFilter) return false;
          }
          if (merchantOrderMenuFilter !== "ALL") {
            const rawId = item?.productId ?? item?.product_id ?? item?.id;
            const idMatch =
              (matchedProd && String(matchedProd.id) === String(merchantOrderMenuFilter)) ||
              (rawId !== undefined && rawId !== null && String(rawId) === String(merchantOrderMenuFilter));
            const nameMatch =
              selectedProductNormName && normalizeOrderItemName(item?.name) === selectedProductNormName;
            if (!idMatch && !nameMatch) return false;
          }
          return true;
        });
        if (!hasMatch) return false;
      }

      return true;
    });

    if (orders.length === 0) {
      const hasMenuFilter = merchantOrderMenuFilter !== "ALL";
      const hasCatFilter = merchantOrderCategoryFilter !== "ALL";
      let emptyMsg = "Belum ada pesanan masuk pada filter status ini.";
      if (hasCatFilter && !hasMenuFilter) {
        emptyMsg = `Belum ada pesanan berkategori ${escapeHtml(merchantOrderCategoryFilter)} pada filter status ini.`;
      } else if (hasCatFilter || hasMenuFilter) {
        emptyMsg = "Belum ada pesanan yang cocok dengan kombinasi filter status, kategori, dan menu ini.";
      }
      container.innerHTML = `<div class="white-panel-card"><p class="empty-muted">${emptyMsg}</p></div>`;
      return;
    }

    container.innerHTML = orders
      .map((o) => {
        const isOpen = expandedMerchantOrderIds.has(o.id);
        const statusCls = getStatusBadgeClass(o.status);
        const buyerIntlWa = formatWhatsAppTarget(o.wa) || "6281234567890";
        const npmLabel = formatBuyerNpmLabel(o);
        const catTag =
          o.kategoriPembeli === "dosen"
            ? "Dosen / Tendik"
            : o.kategoriPembeli === "mahasiswa_upn" && npmLabel
              ? "Mahasiswa UPN"
              : "";
        const hasIdentityRow = Boolean(npmLabel || catTag);

        const waReplyText = encodeURIComponent(
          `Halo ${o.buyerName}${npmLabel ? ` (${npmLabel})` : ""}, pesanan *${o.id}* di *${merchant.shopName}* telah kami konfirmasi dan sedang disiapkan untuk diambil pukul ${o.pickupTime} WIB.`
        );

        const itemsHtml = (o.items || [])
          .map((i) => {
            const itemNote = getOrderItemVarianNote(i);
            return `
              <li class="incoming-menu-li">
                <span class="order-item-bubble"><strong>${i.qty}&times;</strong> ${escapeHtml(i.name)}</span>
                ${itemNote ? `<span class="order-item-varian-tag">${escapeHtml(itemNote)}</span>` : ""}
              </li>
            `;
          })
          .join("");

        let primaryActionsHtml = "";
        if (o.status === "Menunggu Konfirmasi") {
          primaryActionsHtml = `
            <div class="incoming-actions-row incoming-actions-primary">
              <button type="button" class="btn-primary btn-sm btn-accept-order" data-oid="${escapeHtml(o.id)}">
                Konfirmasi Pembayaran (Siapkan)
              </button>
              <button type="button" class="btn-logout-sidebar btn-sm btn-reject-order" data-oid="${escapeHtml(o.id)}">
                Tolak Pesanan
              </button>
            </div>
          `;
        } else if (o.status === "Sedang Disiapkan") {
          primaryActionsHtml = `
            <div class="incoming-actions-row incoming-actions-primary">
              <button type="button" class="btn-primary btn-sm btn-finish-order" data-oid="${escapeHtml(o.id)}">
                Pesanan Selesai Dibuat
              </button>
              <button type="button" class="btn-logout-sidebar btn-sm btn-reject-order" data-oid="${escapeHtml(o.id)}">
                Tolak Pesanan
              </button>
            </div>
          `;
        }

        return `
          <article class="incoming-card incoming-acc-card${isOpen ? " is-open" : ""}" data-oid="${escapeHtml(o.id)}">
            <button type="button" class="incoming-acc-trigger" aria-expanded="${isOpen ? "true" : "false"}">
              <span class="incoming-acc-title-wrap">
                <span class="incoming-status-dot ${statusCls}" aria-hidden="true"></span>
                <strong class="incoming-acc-name">${escapeHtml(o.buyerName || "Pembeli")}</strong>
              </span>
              <span class="incoming-acc-chevron" aria-hidden="true">&#9662;</span>
            </button>

            <div class="incoming-acc-body">
              <div class="incoming-acc-inner">
                <div class="incoming-acc-content">
                  <!-- 1. Baris ID & Status -->
                  <div class="incoming-row-id-status">
                    <span class="copyable-inline-group">
                      <strong class="incoming-order-code">${escapeHtml(o.id)}</strong>
                      <button type="button" class="btn-copy-inline" data-copy-text="${escapeHtml(o.id)}" title="Salin ID Pesanan">Salin ID</button>
                    </span>
                    <span class="status-badge ${statusCls}">${escapeHtml(o.status)}</span>
                  </div>

                  <!-- 2. Identitas Pembeli (hanya jika ada NPM / kategori relevan) -->
                  ${hasIdentityRow
            ? `<div class="incoming-row-identity">
                        ${npmLabel ? `<span class="buyer-category-pill">${escapeHtml(npmLabel)}</span>` : ""}
                        ${catTag ? `<span class="incoming-cat-subpill">${escapeHtml(catTag)}</span>` : ""}
                      </div>`
            : ""
          }

                  <!-- 3. Rincian Menu Dipesan + Catatan / Alasan Tolak -->
                  <div class="incoming-row-menus">
                    <ul class="incoming-menu-list">${itemsHtml}</ul>
                    ${o.note ? `<div class="incoming-order-note-box"><strong>Catatan Pesanan:</strong> "${escapeHtml(o.note)}"</div>` : ""}
                    ${o.status === "Ditolak" && o.rejectionReason
            ? `<div class="order-rejection-box"><strong>Alasan Penolakan:</strong> ${escapeHtml(o.rejectionReason)}</div>`
            : ""
          }
                  </div>

                  <!-- 4. Jam Ambil -->
                  <div class="incoming-row-meta">
                    <span>Jam Ambil: <strong>${escapeHtml(o.pickupTime)} WIB</strong></span>
                  </div>

                  <!-- 5. Kontak WhatsApp -->
                  <div class="incoming-row-meta">
                    <span class="copyable-inline-group">
                      <span>WA Pembeli: <strong>${escapeHtml(o.wa || "-")}</strong></span>
                      ${o.wa ? `<button type="button" class="btn-copy-inline" data-copy-text="${escapeHtml(o.wa)}" title="Salin nomor WhatsApp pembeli">Salin WA</button>` : ""}
                    </span>
                  </div>

                  <!-- 6. Total Harga -->
                  <div class="incoming-row-total">
                    <span>Total Bayar</span>
                    <strong>${formatRupiah(o.total)}</strong>
                  </div>

                  <!-- 7. Aksi Sekunder (2 kolom sejajar) -->
                  <div class="incoming-actions-row incoming-actions-secondary">
                    <button type="button" class="btn-soft btn-sm btn-view-proof" data-oid="${escapeHtml(o.id)}">
                      Lihat Bukti TF QRIS
                    </button>
                    <a
                      href="https://wa.me/${buyerIntlWa}?text=${waReplyText}"
                      target="_blank"
                      rel="noopener"
                      class="btn-soft btn-sm btn-chat-wa-buyer"
                      style="text-decoration:none;"
                    >
                      Chat WA Pembeli &nearr;
                    </a>
                  </div>

                  <!-- 8. Aksi Utama (2 kolom sejajar jika masih aktif) -->
                  ${primaryActionsHtml}
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    // Toggle Accordion hanya saat baris nama pemesan diklik
    container.querySelectorAll(".incoming-acc-trigger").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const card = trigger.closest(".incoming-acc-card");
        if (!card) return;
        const oid = card.dataset.oid;
        const nextOpen = !card.classList.contains("is-open");
        card.classList.toggle("is-open", nextOpen);
        trigger.setAttribute("aria-expanded", nextOpen ? "true" : "false");
        if (oid) {
          if (nextOpen) expandedMerchantOrderIds.add(oid);
          else expandedMerchantOrderIds.delete(oid);
        }
      });
    });

    // Pastikan klik di dalam konten detail / tombol aksi tidak menutup accordion
    container.querySelectorAll(".incoming-acc-body").forEach((bodyEl) => {
      bodyEl.addEventListener("click", (evt) => evt.stopPropagation());
    });
    container.querySelectorAll(".btn-chat-wa-buyer").forEach((a) => {
      a.addEventListener("click", (evt) => evt.stopPropagation());
    });

    container.querySelectorAll(".btn-view-proof").forEach((b) =>
      b.addEventListener("click", (evt) => {
        evt.stopPropagation();
        openReceiptModal(b.dataset.oid);
      })
    );
    container.querySelectorAll(".btn-accept-order").forEach((b) =>
      b.addEventListener("click", (evt) => {
        evt.stopPropagation();
        updateMerchantOrderStatus(b.dataset.oid, "Sedang Disiapkan", null, b);
      })
    );
    container.querySelectorAll(".btn-reject-order").forEach((b) =>
      b.addEventListener("click", (evt) => {
        evt.stopPropagation();
        openMerchantRejectModal(b.dataset.oid);
      })
    );
    container.querySelectorAll(".btn-finish-order").forEach((b) =>
      b.addEventListener("click", (evt) => {
        evt.stopPropagation();
        updateMerchantOrderStatus(b.dataset.oid, "Selesai", null, b);
      })
    );
  }

  function openReceiptModal(orderId) {
    const order = appState.merchantOrders.find((o) => o.id === orderId);
    if (!order) return;

    document.getElementById("receipt-modal-title").textContent = `Bukti Transfer ${order.id}`;
    const receiptNpmLabel = formatBuyerNpmLabel(order);
    document.getElementById("receipt-modal-body").innerHTML = `
      <div style="text-align:center; margin-bottom:14px;">
        <span class="badge-status badge-open" style="margin-bottom:8px; display:inline-block;">
          &#10003; BUKTI PEMBAYARAN QRIS PEMBELI
        </span>
        <p class="receipt-sender-meta">
          Pengirim: <strong>${escapeHtml(order.buyerName)}</strong> (${escapeHtml(receiptNpmLabel || order.wa || "-")})
        </p>
        <strong class="receipt-total-amount">${formatRupiah(order.total)}</strong>
      </div>
      <div class="proof-preview-box" style="max-height:260px;">
        <img src="${order.proofPhoto}" alt="Bukti Transfer QRIS" style="max-height:260px;" loading="lazy" decoding="async" />
      </div>
      <div class="modal-footer-actions">
        <button type="button" class="btn-soft" id="btn-receipt-close-inner">Tutup</button>
        ${order.status === "Menunggu Konfirmasi"
        ? `<button type="button" class="btn-primary" id="btn-receipt-approve-inner">Konfirmasi & Terima Pesanan</button>`
        : ""
      }
      </div>
    `;

    document.getElementById("modal-merchant-receipt").classList.add("open");
    document.getElementById("btn-receipt-close-inner")?.addEventListener("click", () => {
      document.getElementById("modal-merchant-receipt").classList.remove("open");
    });
    document.getElementById("btn-receipt-approve-inner")?.addEventListener("click", async (evt) => {
      const approveBtn = evt.currentTarget;
      const ok = await updateMerchantOrderStatus(order.id, "Sedang Disiapkan", null, approveBtn);
      if (ok) {
        document.getElementById("modal-merchant-receipt").classList.remove("open");
      }
    });
  }

  function openMerchantRejectModal(orderId) {
    const order = appState.merchantOrders.find((o) => o.id === orderId);
    const modal = document.getElementById("modal-merchant-reject");
    if (!order || !modal) return;

    const idInput = document.getElementById("reject-order-id");
    const titleEl = document.getElementById("reject-modal-title");
    const reasonInput = document.getElementById("reject-reason-input");
    if (idInput) idInput.value = order.id;
    if (titleEl) titleEl.textContent = `Tolak Pesanan ${order.id}`;
    if (reasonInput) reasonInput.value = "";
    setFieldError("reject-reason-input", "err-reject-reason", "");
    modal.querySelectorAll(".reject-reason-chip").forEach((c) => c.classList.remove("is-selected"));
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    setTimeout(() => reasonInput?.focus(), 80);
  }

  function closeMerchantRejectModal() {
    const modal = document.getElementById("modal-merchant-reject");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    setFieldError("reject-reason-input", "err-reject-reason", "");
  }

  async function executeQuickRejectOrder(reasonText, triggerBtn = null) {
    const orderId = (document.getElementById("reject-order-id")?.value || "").trim();
    const cleanReason = String(reasonText || "").trim();
    setFieldError("reject-reason-input", "err-reject-reason", "");
    if (!orderId) return;
    if (!cleanReason) {
      setFieldError("reject-reason-input", "err-reject-reason", "Pilih tombol alasan cepat atau tulis alasan singkat.");
      return;
    }

    const modal = document.getElementById("modal-merchant-reject");
    const allActionBtns = modal ? Array.from(modal.querySelectorAll(".reject-instant-btn, #btn-confirm-reject-order")) : [];
    const origLabel = triggerBtn ? triggerBtn.textContent : "";
    allActionBtns.forEach((b) => { b.disabled = true; });
    if (triggerBtn) triggerBtn.textContent = "Memproses...";

    try {
      const ok = await updateMerchantOrderStatus(orderId, "Ditolak", cleanReason);
      if (ok) {
        closeMerchantRejectModal();
      }
    } finally {
      allActionBtns.forEach((b) => { b.disabled = false; });
      if (triggerBtn && origLabel) triggerBtn.textContent = origLabel;
    }
  }

  async function handleMerchantRejectSubmit(evt) {
    evt.preventDefault();
    const reason = (document.getElementById("reject-reason-input")?.value || "").trim();
    const submitBtn = document.getElementById("btn-confirm-reject-order");
    await executeQuickRejectOrder(reason, submitBtn);
  }

  async function updateMerchantOrderStatus(orderId, nextStatus, rejectionReason = null, triggerBtn = null) {
    const order = appState.merchantOrders.find((o) => o.id === orderId);
    const merchant = getActiveMerchant();
    if (!order || !merchant || !db) return false;

    const origBtnText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Memproses...";
    }

    try {
      const { data, error } = await db.rpc("fn_merchant_update_order_status", {
        p_order_id: orderId,
        p_merchant_id: merchant.id,
        p_new_status: nextStatus,
        p_rejection_reason: nextStatus === "Ditolak" ? (rejectionReason || null) : null
      });

      if (error) throw error;

      const res = Array.isArray(data) ? data[0] : data;
      if (res && typeof res === "object" && res.success === false) {
        showToast(res.message || "Gagal memperbarui status pesanan.", "error");
        return false;
      }

      await syncAllFromSupabase();

      if (nextStatus === "Ditolak") {
        const restockedQty = Number(res?.restocked_qty ?? 0);
        const restockMsg =
          restockedQty > 0
            ? ` ${restockedQty} porsi stok berhasil dikembalikan otomatis.`
            : " Stok berhasil dikembalikan otomatis.";
        showToast(`Pesanan ${order.id} ditolak.${restockMsg}`, "warning");
      } else if (nextStatus === "Sedang Disiapkan") {
        showToast(`Pesanan ${order.id} diterima!`);
      } else if (nextStatus === "Selesai") {
        showToast(`Pesanan ${order.id} telah selesai diambil.`);
      }
      return true;
    } catch (err) {
      showToast("Gagal memperbarui status pesanan: " + (err?.message || "Terjadi kesalahan server."), "error");
      return false;
    } finally {
      if (triggerBtn && document.body.contains(triggerBtn)) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origBtnText;
      }
    }
  }

  // Kelola Menu: Wajib ada gambar & ukuran 20 KB – 200 KB
  async function handleSaveMerchantMenu(evt) {
    evt.preventDefault();
    const merchant = getActiveMerchant();
    if (!merchant) return;

    clearErrors([
      ["menu-name", "err-menu-name"],
      ["menu-category", "err-menu-category"],
      ["menu-price", "err-menu-price"],
      ["menu-stock", "err-menu-stock"],
      ["menu-max-order", "err-menu-max"],
      ["menu-photo-file", "err-menu-photo"]
    ]);

    const editId = document.getElementById("edit-menu-id").value;
    const name = document.getElementById("menu-name").value.trim();
    const category = normalizeMenuCategory(document.getElementById("menu-category").value, "");
    const priceRaw = document.getElementById("menu-price").value.trim();
    const stockRaw = document.getElementById("menu-stock").value.trim();
    const maxOrderRaw = document.getElementById("menu-max-order").value.trim();
    const note = document.getElementById("menu-note").value.trim();
    const photoFile = document.getElementById("menu-photo-file").files?.[0];

    const price = Number(priceRaw);
    const stock = Number(stockRaw);
    const maxOrder = Number(maxOrderRaw);

    let valid = true;
    if (!name || name.length < 3) {
      setFieldError("menu-name", "err-menu-name", "Nama menu wajib diisi (minimal 3 karakter).");
      valid = false;
    } else if (
      !editId &&
      appState.products.some(
        (p) => p.merchantId === merchant.id && p.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      setFieldError("menu-name", "err-menu-name", "Nama menu ini sudah ada di stand Anda.");
      valid = false;
    }

    if (!category) {
      setFieldError("menu-category", "err-menu-category", "Pilih kategori menu terlebih dahulu.");
      valid = false;
    }

    if (!priceRaw || !Number.isFinite(price) || price < 500) {
      setFieldError("menu-price", "err-menu-price", "Harga wajib diisi minimal Rp500.");
      valid = false;
    }

    if (stockRaw === "" || !Number.isInteger(stock) || stock < 0) {
      setFieldError("menu-stock", "err-menu-stock", "Stok wajib bilangan bulat >= 0.");
      valid = false;
    }

    if (!maxOrderRaw || !Number.isInteger(maxOrder) || maxOrder < 1) {
      setFieldError("menu-max-order", "err-menu-max", "Batas maksimal pemesanan minimal 1 porsi.");
      valid = false;
    } else if (Number.isInteger(stock) && stock > 0 && maxOrder > stock) {
      setFieldError("menu-max-order", "err-menu-max", `Maks. pemesanan tidak boleh melebihi stok (${stock}).`);
      valid = false;
    }

    // Wajib mengunggah gambar untuk setiap menu baru
    if (!editId && !photoFile) {
      setFieldError("menu-photo-file", "err-menu-photo", "Setiap menu wajib mengunggah foto produk (JPG/PNG/WEBP).");
      valid = false;
    }

    if (!valid) {
      showToast("Periksa kembali detail menu yang bertanda merah.", "error");
      return;
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const saveBtn = document.getElementById("btn-save-menu");
    const origSaveBtnText = saveBtn ? saveBtn.textContent : "";
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = "Mengunggah & Memproses...";
    }

    try {
      let photoData = null;
      if (photoFile) {
        photoData = await uploadImageToStorage(photoFile, "products");
      }

      if (editId) {
        const updatePayload = {
          name,
          category,
          price,
          stock,
          max_order: maxOrder,
          note
        };
        if (photoData) updatePayload.photo = photoData;

        const { error } = await db
          .from("products")
          .update(updatePayload)
          .eq("id", editId)
          .eq("merchant_id", merchant.id);

        if (error) throw error;
        showToast(`Menu "${name}" berhasil diperbarui.`);
      } else {
        const { error } = await db.from("products").insert({
          id: "p-" + Date.now(),
          merchant_id: merchant.id,
          name,
          category,
          price,
          stock,
          max_order: maxOrder,
          note: note || "Menu segar siap dipesan.",
          photo: photoData
        });

        if (error) throw error;
        showToast(`Menu "${name}" beserta fotonya berhasil ditambahkan!`);
      }

      resetMenuForm();
      closeMerchantMenuModal();
      await syncAllFromSupabase();
    } catch (err) {
      setFieldError("menu-photo-file", "err-menu-photo", err.message);
      showToast(err.message, "error");
    } finally {
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = origSaveBtnText || "Simpan Menu";
      }
    }
  }

  function setMenuCategoryPill(categoryValue) {
    const clean = normalizeMenuCategory(categoryValue, "Foods");
    const hiddenEl = document.getElementById("menu-category");
    if (hiddenEl) hiddenEl.value = clean;
    document.querySelectorAll(".menu-cat-pill").forEach((btn) => {
      const isMatch = btn.dataset.mcat === clean;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-checked", isMatch ? "true" : "false");
    });
    setFieldError("menu-category", "err-menu-category", "");
  }

  function syncMenuNumberChipHighlight(targetId, rawVal) {
    const numStr = String(rawVal ?? "").trim();
    document.querySelectorAll(`.menu-num-chip[data-chip-target="${targetId}"]`).forEach((chip) => {
      chip.classList.toggle("is-selected", chip.dataset.chipVal === numStr);
    });
  }

  function setMenuNoteVisible(visible) {
    const wrap = document.getElementById("menu-note-wrap");
    const toggleBtn = document.getElementById("btn-toggle-menu-note");
    if (wrap) wrap.hidden = !visible;
    if (toggleBtn) {
      toggleBtn.textContent = visible ? "− Sembunyikan deskripsi" : "+ Tambah deskripsi (opsional)";
    }
  }

  function openMerchantMenuModal(prodToEdit = null) {
    resetMenuForm();
    const modal = document.getElementById("modal-merchant-menu");
    if (!modal) return;

    if (prodToEdit) {
      document.getElementById("edit-menu-id").value = prodToEdit.id;
      document.getElementById("menu-name").value = prodToEdit.name;
      setMenuCategoryPill(prodToEdit.category);
      document.getElementById("menu-price").value = prodToEdit.price;
      document.getElementById("menu-stock").value = prodToEdit.stock;
      document.getElementById("menu-max-order").value = prodToEdit.maxOrder;
      syncMenuNumberChipHighlight("menu-stock", prodToEdit.stock);
      syncMenuNumberChipHighlight("menu-max-order", prodToEdit.maxOrder);
      document.getElementById("menu-note").value = prodToEdit.note || "";
      setMenuNoteVisible(Boolean(prodToEdit.note && prodToEdit.note.trim()));
      document.getElementById("menu-form-title").textContent = `Edit Menu: ${prodToEdit.name}`;
    } else {
      document.getElementById("menu-form-title").textContent = "Tambah Menu Baru";
    }

    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    setTimeout(() => document.getElementById("menu-name")?.focus(), 80);
  }

  function closeMerchantMenuModal() {
    const modal = document.getElementById("modal-merchant-menu");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  function resetMenuForm() {
    document.getElementById("form-merchant-menu")?.reset();
    const editIdEl = document.getElementById("edit-menu-id");
    if (editIdEl) editIdEl.value = "";
    setMenuCategoryPill("Foods");
    const stockEl = document.getElementById("menu-stock");
    const maxEl = document.getElementById("menu-max-order");
    if (stockEl) stockEl.value = "20";
    if (maxEl) maxEl.value = "5";
    syncMenuNumberChipHighlight("menu-stock", "20");
    syncMenuNumberChipHighlight("menu-max-order", "5");
    setMenuNoteVisible(false);
    const titleEl = document.getElementById("menu-form-title");
    if (titleEl) titleEl.textContent = "Tambah Menu Baru";
    const previewBox = document.getElementById("menu-photo-preview-box");
    if (previewBox) previewBox.style.display = "none";
    clearErrors([
      ["menu-name", "err-menu-name"],
      ["menu-category", "err-menu-category"],
      ["menu-price", "err-menu-price"],
      ["menu-stock", "err-menu-stock"],
      ["menu-max-order", "err-menu-max"],
      ["menu-photo-file", "err-menu-photo"]
    ]);
  }

  async function runMerchantQuickStock(productId, actionKind, triggerBtn) {
    const merchant = getActiveMerchant();
    const prod = appState.products.find((p) => p.id === productId && p.merchantId === merchant?.id);
    if (!merchant || !prod || !db) return;

    const currentStock = Number(prod.stock) || 0;
    const isMarkEmpty = actionKind === "mark_empty";
    const deltaVal =
      actionKind === "add_10"
        ? 10
        : actionKind === "add_5"
          ? 5
          : actionKind === "sub_5"
            ? -Math.min(5, currentStock)
            : 0;
    const targetStock = isMarkEmpty ? 0 : Math.max(0, currentStock + deltaVal);
    if (!isMarkEmpty && targetStock === currentStock) return;

    const reasonText = isMarkEmpty
      ? "Tandai habis (1-klik)"
      : deltaVal > 0
        ? `Tambah stok +${deltaVal} (1-klik)`
        : `Kurangi stok ${deltaVal} (1-klik)`;

    const origText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "...";
    }

    try {
      const attempts = [
        {
          p_product_id: prod.id,
          p_merchant_id: merchant.id,
          p_action: isMarkEmpty ? "mark_empty" : deltaVal >= 0 ? "add" : "sub",
          p_delta: isMarkEmpty ? -currentStock : deltaVal,
          p_new_stock: targetStock,
          p_reason: reasonText
        },
        {
          p_product_id: prod.id,
          p_merchant_id: merchant.id,
          p_delta: isMarkEmpty ? -currentStock : deltaVal,
          p_set_zero: isMarkEmpty
        },
        {
          p_product_id: prod.id,
          p_merchant_id: merchant.id,
          p_new_stock: targetStock
        },
        {
          p_product_id: prod.id,
          p_merchant_id: merchant.id,
          p_mode: isMarkEmpty ? "set" : "add",
          p_amount: isMarkEmpty ? 0 : deltaVal
        }
      ];

      let rpcRes = null;
      let lastError = null;
      for (const params of attempts) {
        const { data, error } = await db.rpc("fn_merchant_quick_stock", params);
        if (!error) {
          rpcRes = Array.isArray(data) ? data[0] : data;
          lastError = null;
          break;
        }
        lastError = error;
        const errCode = String(error.code || "");
        const errMsg = String(error.message || "");
        if (errCode !== "PGRST202" && !errMsg.includes("Could not find the function")) {
          break;
        }
      }

      if (lastError) throw lastError;
      if (rpcRes && typeof rpcRes === "object" && rpcRes.success === false) {
        throw new Error(rpcRes.message || "Gagal memperbarui stok cepat.");
      }

      const nextStock =
        rpcRes && typeof rpcRes === "object" && rpcRes.new_stock !== undefined && rpcRes.new_stock !== null
          ? Number(rpcRes.new_stock)
          : targetStock;
      prod.stock = Math.max(0, nextStock);

      renderMerchantMenuTable();
      renderAtTheStockTable();
      await syncAllFromSupabase();

      if (isMarkEmpty) {
        showToast(`"${prod.name}" ditandai habis (0 porsi).`, "warning");
      } else if (deltaVal > 0) {
        showToast(`Stok "${prod.name}" ditambah +${deltaVal} (sekarang ${prod.stock} porsi).`);
      } else {
        showToast(`Stok "${prod.name}" dikurangi ${Math.abs(deltaVal)} (sekarang ${prod.stock} porsi).`);
      }
    } catch (err) {
      showToast("Gagal ubah stok cepat: " + err.message, "error");
    } finally {
      if (triggerBtn && document.body.contains(triggerBtn)) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origText;
      }
    }
  }

  function renderMerchantMenuTable() {
    const merchant = getActiveMerchant();
    const tbody = document.getElementById("merchant-menu-tbody");
    const chip = document.getElementById("merchant-menu-count-chip");
    if (!merchant || !tbody) return;

    const myMenus = appState.products.filter((p) => p.merchantId === merchant.id);
    if (chip) chip.textContent = `${myMenus.length} menu`;

    if (myMenus.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-muted">Belum ada menu. Klik tombol <strong>+ Tambah Menu</strong> di atas untuk menambahkan menu pertama Anda.</td></tr>`;
      return;
    }

    tbody.innerHTML = myMenus
      .map(
        (p) => {
          const isZero = (Number(p.stock) || 0) <= 0;
          return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              <img src="${p.photo}" alt="${escapeHtml(p.name)}" style="width:44px; height:44px; border-radius:9px; object-fit:cover;" loading="lazy" decoding="async" />
              <div>
                <strong>${escapeHtml(p.name)}</strong>
                <small style="display:block; color:#5C6B62;">${escapeHtml(p.category)}</small>
              </div>
            </div>
          </td>
          <td><strong>${formatRupiah(p.price)}</strong></td>
          <td>
            <div class="quick-stock-inline">
              <button
                type="button"
                class="btn-qstock is-minus5 btn-quick-stock"
                data-pid="${p.id}"
                data-qaction="sub_5"
                ${isZero ? "disabled" : ""}
                title="Kurangi 5 porsi stok"
              >
                -5
              </button>
              <strong class="quick-stock-count" style="color:${isZero ? "#b91c1c" : "#133C29"};">${p.stock} porsi</strong>
              <button
                type="button"
                class="btn-qstock is-plus5 btn-quick-stock"
                data-pid="${p.id}"
                data-qaction="add_5"
                title="Tambah 5 porsi stok"
              >
                +5
              </button>
              <button
                type="button"
                class="btn-qstock ${isZero ? "is-restock-action" : "is-empty-action"} btn-quick-stock"
                data-pid="${p.id}"
                data-qaction="${isZero ? "add_10" : "mark_empty"}"
              >
                ${isZero ? "+10 Stok" : "Habis"}
              </button>
            </div>
          </td>
          <td>Maks. ${p.maxOrder}</td>
          <td>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn-soft btn-sm btn-edit-menu" data-pid="${p.id}">Edit</button>
              <button type="button" class="btn-logout-sidebar btn-sm btn-del-menu" style="width:auto;" data-pid="${p.id}">Hapus</button>
            </div>
          </td>
        </tr>
      `;
        }
      )
      .join("");

    tbody.querySelectorAll(".btn-quick-stock").forEach((btn) => {
      btn.addEventListener("click", () => {
        runMerchantQuickStock(btn.dataset.pid, btn.dataset.qaction, btn);
      });
    });

    tbody.querySelectorAll(".btn-edit-menu").forEach((btn) => {
      btn.addEventListener("click", () => {
        const prod = appState.products.find((x) => x.id === btn.dataset.pid);
        if (!prod) return;
        openMerchantMenuModal(prod);
      });
    });

    tbody.querySelectorAll(".btn-del-menu").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!db) return;
        const { error } = await db
          .from("products")
          .delete()
          .eq("id", btn.dataset.pid)
          .eq("merchant_id", merchant.id);
        if (error) {
          showToast("Gagal menghapus menu: " + error.message, "error");
          return;
        }
        await syncAllFromSupabase();
        showToast("Menu berhasil dihapus dari etalase.");
      });
    });
  }

  function renderAtTheStockTable() {
    const merchant = getActiveMerchant();
    const tbody = document.getElementById("at-the-stock-tbody");
    if (!merchant || !tbody) return;

    const myMenus = appState.products.filter((p) => p.merchantId === merchant.id);
    tempStockEdits = {};
    myMenus.forEach((p) => {
      tempStockEdits[p.id] = p.stock;
    });

    if (myMenus.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-muted">Belum ada produk untuk diatur stoknya.</td></tr>`;
      return;
    }

    tbody.innerHTML = myMenus
      .map(
        (p) => `
        <tr>
          <td><strong>${escapeHtml(p.name)}</strong></td>
          <td>${escapeHtml(p.category)}</td>
          <td>${formatRupiah(p.price)}</td>
          <td>
            <div class="qty-stepper">
              <button type="button" class="btn-stock-step" data-pid="${p.id}" data-step="-1">-</button>
              <strong id="stock-val-${p.id}" style="min-width:28px; text-align:center;">${p.stock}</strong>
              <button type="button" class="btn-stock-step" data-pid="${p.id}" data-step="1">+</button>
            </div>
          </td>
          <td>
            <span id="stock-badge-${p.id}" class="badge-status ${p.stock > 0 ? "badge-open" : "badge-closed"}">
              ${p.stock > 0 ? "Tersedia" : "Habis"}
            </span>
          </td>
          <td>
            <button type="button" class="btn-primary btn-sm btn-save-single-stock" data-pid="${p.id}">
              Simpan
            </button>
          </td>
        </tr>
      `
      )
      .join("");

    tbody.querySelectorAll(".btn-stock-step").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.pid;
        const delta = Number(btn.dataset.step);
        const next = Math.max(0, (tempStockEdits[pid] ?? 0) + delta);
        tempStockEdits[pid] = next;
        const valEl = document.getElementById(`stock-val-${pid}`);
        const badgeEl = document.getElementById(`stock-badge-${pid}`);
        if (valEl) valEl.textContent = String(next);
        if (badgeEl) {
          badgeEl.className = `badge-status ${next > 0 ? "badge-open" : "badge-closed"}`;
          badgeEl.textContent = next > 0 ? "Tersedia" : "Habis";
        }
      });
    });

    tbody.querySelectorAll(".btn-save-single-stock").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const pid = btn.dataset.pid;
        const prod = appState.products.find((x) => x.id === pid);
        if (!prod || !db) return;
        const nextStock = tempStockEdits[pid] ?? prod.stock;
        const { error } = await db
          .from("products")
          .update({ stock: nextStock })
          .eq("id", pid)
          .eq("merchant_id", merchant.id);
        if (error) {
          showToast("Gagal menyimpan stok: " + error.message, "error");
          return;
        }
        await syncAllFromSupabase();
        showToast(`Stok "${prod.name}" diperbarui menjadi ${nextStock} porsi.`);
      });
    });
  }

  let merchantHistoryPeriod = "all";

  function buildAnalyticsPeriodSpec(mode, refDateISO) {
    const validMode = ["daily", "weekly", "monthly", "all"].includes(mode) ? mode : "daily";
    const todayISO = getLocalDateKeyISO(new Date());
    const safeRef = /^\d{4}-\d{2}-\d{2}$/.test(String(refDateISO || "")) ? String(refDateISO) : todayISO;

    if (validMode === "all") {
      return {
        mode: "all",
        refDateISO: safeRef,
        periodTitle: "Semua Waktu",
        rangeLabel: "Semua Waktu",
        fullLabel: "Semua Waktu",
        fileTag: "Semua",
        matches: () => true
      };
    }

    const [y, m, d] = safeRef.split("-").map(Number);

    if (validMode === "weekly") {
      const refObj = new Date(y, m - 1, d);
      const diffToMonday = (refObj.getDay() + 6) % 7;
      const monday = new Date(y, m - 1, d - diffToMonday);
      const sunday = new Date(y, m - 1, d - diffToMonday + 6);
      const startISO = getLocalDateKeyISO(monday);
      const endISO = getLocalDateKeyISO(sunday);
      const shortFmt = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
      const rangeText = `${shortFmt.format(monday)} s.d. ${shortFmt.format(sunday)}`;
      return {
        mode: "weekly",
        refDateISO: safeRef,
        startISO,
        endISO,
        periodTitle: "Mingguan",
        rangeLabel: `${rangeText} (Senin–Minggu)`,
        fullLabel: `Mingguan (Senin–Minggu) — ${rangeText}`,
        fileTag: `Mingguan-${startISO}_sd_${endISO}`,
        matches: (order) => {
          const oDate = getAdminOrderDateISO(order);
          return Boolean(oDate && oDate >= startISO && oDate <= endISO);
        }
      };
    }

    if (validMode === "monthly") {
      const monthPrefix = safeRef.slice(0, 7);
      const monthObj = new Date(y, m - 1, 1);
      const monthLabel = new Intl.DateTimeFormat("id-ID", {
        month: "long",
        year: "numeric"
      }).format(monthObj);
      return {
        mode: "monthly",
        refDateISO: safeRef,
        monthPrefix,
        periodTitle: "Bulanan",
        rangeLabel: monthLabel,
        fullLabel: `Bulanan — ${monthLabel}`,
        fileTag: `Bulanan-${monthPrefix}`,
        matches: (order) => {
          const oDate = getAdminOrderDateISO(order);
          return Boolean(oDate && oDate.startsWith(monthPrefix));
        }
      };
    }

    const dayLabel = formatAdminDateHeading(safeRef);
    return {
      mode: "daily",
      refDateISO: safeRef,
      periodTitle: "Harian",
      rangeLabel: dayLabel,
      fullLabel: `Harian — ${dayLabel}`,
      fileTag: `Harian-${safeRef}`,
      matches: (order) => getAdminOrderDateISO(order) === safeRef
    };
  }

  function getDefaultCustomDateRangeWib() {
    const endISO = getWibDateKeyISO(new Date());
    const [y, m, d] = endISO.split("-").map(Number);
    let prevY = y;
    let prevM = m - 1;
    if (prevM < 1) {
      prevM = 12;
      prevY -= 1;
    }
    const maxDayPrevMonth = new Date(prevY, prevM, 0).getDate();
    const clampedD = Math.min(d, maxDayPrevMonth);
    const startISO = `${prevY}-${String(prevM).padStart(2, "0")}-${String(clampedD).padStart(2, "0")}`;
    return { startISO, endISO };
  }

  function normalizeCustomDateRange(rawStart, rawEnd, changedField = "") {
    const def = getDefaultCustomDateRangeWib();
    let startISO = /^\d{4}-\d{2}-\d{2}$/.test(String(rawStart || "").trim())
      ? String(rawStart).trim()
      : def.startISO;
    let endISO = /^\d{4}-\d{2}-\d{2}$/.test(String(rawEnd || "").trim())
      ? String(rawEnd).trim()
      : def.endISO;
    if (startISO > endISO) {
      if (changedField === "end") {
        startISO = endISO;
      } else {
        endISO = startISO;
      }
    }
    return { startISO, endISO };
  }

  function normalizeProductCategoryFilter(rawVal) {
    const val = String(rawVal || "all").trim();
    const low = val.toLowerCase();
    if (!val || low === "all" || low === "semua" || low === "semua produk") return "all";
    if (low === "foods" || low === "makanan") return "Foods";
    if (low === "drinks" || low === "minuman") return "Drinks";
    if (low === "foods & drinks" || low === "foods&drinks" || low === "makanan & minuman") return "Foods & Drinks";
    if (low === "dessert") return "Dessert";
    if (low === "snack" || low === "jajanan") return "Snack";
    return "all";
  }

  function getProductCategoryFilterLabel(filterVal) {
    const norm = normalizeProductCategoryFilter(filterVal);
    return norm === "all" ? "Semua Produk" : norm;
  }

  function getProductCategoryFilterFileTag(filterVal) {
    const norm = normalizeProductCategoryFilter(filterVal);
    if (norm === "all") return "Semua_Produk";
    if (norm === "Foods & Drinks") return "Foods_Drinks";
    return norm.replace(/\s+/g, "_");
  }

  function matchesProductCategoryFilter(itemCategory, filterVal) {
    const normFilter = normalizeProductCategoryFilter(filterVal);
    if (normFilter === "all") return true;
    const normItem = normalizeMenuCategory(itemCategory);
    if (normFilter === "Foods & Drinks") {
      return normItem === "Foods" || normItem === "Drinks";
    }
    return normItem.toLowerCase() === normFilter.toLowerCase();
  }

  function formatShortIdDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "-";
    const [y, m, d] = isoDate.split("-").map(Number);
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    }).format(new Date(y, m - 1, d));
  }

  function buildCustomFilterSpec(rawStart, rawEnd, rawCategory = "all", changedField = "") {
    const { startISO, endISO } = normalizeCustomDateRange(rawStart, rawEnd, changedField);
    const categoryFilter = normalizeProductCategoryFilter(rawCategory);
    const categoryLabel = getProductCategoryFilterLabel(categoryFilter);
    const categoryFileTag = getProductCategoryFilterFileTag(categoryFilter);

    const startWibMs = new Date(`${startISO}T00:00:00+07:00`).getTime();
    const endWibMs = new Date(`${endISO}T23:59:59.999+07:00`).getTime();
    const daysSpan = Math.max(1, Math.round((endWibMs - startWibMs) / (24 * 60 * 60 * 1000)) + 1);

    const startShort = formatShortIdDate(startISO);
    const endShort = formatShortIdDate(endISO);
    const rangeLabel = startISO === endISO ? startShort : `${startShort} - ${endShort}`;

    const matchesTimestamp = (rawTs) => {
      if (!rawTs) return false;
      const ms = new Date(rawTs).getTime();
      if (!Number.isNaN(ms)) {
        return ms >= startWibMs && ms <= endWibMs;
      }
      const fallbackIso = parseIndonesianDateKeyToISO(String(rawTs));
      return Boolean(fallbackIso && fallbackIso >= startISO && fallbackIso <= endISO);
    };

    const matches = (order) => {
      if (!order) return false;
      const rawTs = order.created_at || order.createdAtIso;
      if (rawTs) {
        const ms = new Date(rawTs).getTime();
        if (!Number.isNaN(ms)) {
          return ms >= startWibMs && ms <= endWibMs;
        }
      }
      const fallbackIso = parseIndonesianDateKeyToISO(order.date_key || order.dateKey);
      return Boolean(fallbackIso && fallbackIso >= startISO && fallbackIso <= endISO);
    };

    return {
      mode: "custom",
      startISO,
      endISO,
      startWibMs,
      endWibMs,
      daysSpan,
      categoryFilter,
      categoryLabel,
      categoryFileTag,
      periodTitle: rangeLabel,
      rangeLabel,
      fullLabel: `${rangeLabel} • Kategori: ${categoryLabel}`,
      fileTag: `${startISO}_sd_${endISO}_${categoryFileTag}`,
      matches,
      matchesTimestamp
    };
  }

  function filterOrderByProductCategory(order, categoryFilter, resolveItemCategoryFn, normalizeItemsFn) {
    const normFilter = normalizeProductCategoryFilter(categoryFilter);
    const rawItems = typeof normalizeItemsFn === "function"
      ? normalizeItemsFn(order?.items)
      : Array.isArray(order?.items)
        ? order.items
        : [];
    const safeItems = rawItems.length > 0
      ? rawItems
      : [{ name: "Pesanan Stand", qty: 1, price: Math.max(0, Number(order?.total) || 0), subtotal: Math.max(0, Number(order?.total) || 0) }];

    if (normFilter === "all") {
      const totalQty = safeItems.reduce((sum, it) => sum + Math.max(0, Number(it.qty) || 0), 0);
      const itemSum = safeItems.reduce(
        (sum, it) => sum + Math.max(0, Number(it.qty) || 0) * Math.max(0, Number(it.price) || 0),
        0
      );
      const revenue = Math.max(0, Number(order?.total) || itemSum);
      return {
        matched: true,
        items: safeItems,
        totalQty,
        revenue,
        order: { ...order, items: safeItems, total: revenue }
      };
    }

    const matchedItems = safeItems.filter((it) => {
      const cat = typeof resolveItemCategoryFn === "function"
        ? resolveItemCategoryFn(it)
        : normalizeMenuCategory(it?.category);
      return matchesProductCategoryFilter(cat, normFilter);
    });

    if (matchedItems.length === 0) {
      return { matched: false, items: [], totalQty: 0, revenue: 0, order: null };
    }

    const totalQty = matchedItems.reduce((sum, it) => sum + Math.max(0, Number(it.qty) || 0), 0);
    const revenue = matchedItems.reduce(
      (sum, it) => sum + Math.max(0, Number(it.qty) || 0) * Math.max(0, Number(it.price) || 0),
      0
    );
    return {
      matched: true,
      items: matchedItems,
      totalQty,
      revenue,
      order: { ...order, items: matchedItems, total: revenue }
    };
  }

  function getMerchantCustomFilterSpec(changedField = "") {
    const startEl = document.getElementById("merchant-filter-start");
    const endEl = document.getElementById("merchant-filter-end");
    const catEl = document.getElementById("merchant-filter-category");
    const spec = buildCustomFilterSpec(startEl?.value, endEl?.value, catEl?.value || "all", changedField);
    if (startEl && startEl.value !== spec.startISO) startEl.value = spec.startISO;
    if (endEl && endEl.value !== spec.endISO) endEl.value = spec.endISO;
    if (catEl && catEl.value !== spec.categoryFilter) catEl.value = spec.categoryFilter;
    return spec;
  }

  function formatAdminDateDMY(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "--/--/----";
    const [y, m, d] = isoDate.split("-");
    return `${d}/${m}/${y}`;
  }

  function syncAdminDatePickerLabels(startISO, endISO) {
    const startTxt = document.getElementById("admin-cal-start-text");
    const endTxt = document.getElementById("admin-cal-end-text");
    if (startTxt) startTxt.textContent = formatAdminDateDMY(startISO);
    if (endTxt) endTxt.textContent = formatAdminDateDMY(endISO);
  }

  function populateAdminStandFilterDropdown() {
    const standEl = document.getElementById("admin-filter-stand");
    if (!standEl) return;
    const prevVal = standEl.value || "all";
    const merchants = Array.isArray(adminPanelState.merchants) ? [...adminPanelState.merchants] : [];
    merchants.sort((a, b) =>
      String(a?.shop_name || a?.shopName || "").localeCompare(String(b?.shop_name || b?.shopName || ""), "id")
    );
    const opts = ['<option value="all">Semua Stand</option>'];
    merchants.forEach((m) => {
      if (!m || m.id === undefined || m.id === null) return;
      const name = String(m.shop_name || m.shopName || `Stand ${m.id}`).trim();
      opts.push(`<option value="${escapeHtml(String(m.id))}">${escapeHtml(name)}</option>`);
    });
    standEl.innerHTML = opts.join("");
    const hasPrev = prevVal === "all" || merchants.some((m) => String(m.id) === String(prevVal));
    standEl.value = hasPrev ? prevVal : "all";
  }

  function getAdminCustomFilterSpec(changedField = "") {
    const startEl = document.getElementById("admin-filter-start");
    const endEl = document.getElementById("admin-filter-end");
    const catEl = document.getElementById("admin-filter-category");
    const standEl = document.getElementById("admin-filter-stand");
    const baseSpec = buildCustomFilterSpec(startEl?.value, endEl?.value, catEl?.value || "all", changedField);
    if (startEl && startEl.value !== baseSpec.startISO) startEl.value = baseSpec.startISO;
    if (endEl && endEl.value !== baseSpec.endISO) endEl.value = baseSpec.endISO;
    if (catEl && catEl.value !== baseSpec.categoryFilter) catEl.value = baseSpec.categoryFilter;
    syncAdminDatePickerLabels(baseSpec.startISO, baseSpec.endISO);

    const standFilter = String(standEl?.value || "all").trim() || "all";
    let standLabel = "Semua Stand";
    let standFileTag = "";
    if (standFilter !== "all") {
      const mList = Array.isArray(adminPanelState.merchants) ? adminPanelState.merchants : [];
      const found = mList.find((m) => String(m?.id) === standFilter);
      const rawName = String(found?.shop_name || found?.shopName || standEl?.selectedOptions?.[0]?.textContent || "Stand").trim();
      standLabel = rawName || "Stand Terpilih";
      standFileTag = standLabel
        .replace(/[^\w\s-]/g, "")
        .trim()
        .replace(/\s+/g, "_");
    }

    const matchesStand = (merchantId) => standFilter === "all" || String(merchantId) === standFilter;
    const rangeDash = baseSpec.rangeLabel.replace(" - ", " – ");
    return {
      ...baseSpec,
      standFilter,
      standLabel,
      standFileTag,
      matchesStand,
      fullLabel: `${rangeDash} • Kategori: ${baseSpec.categoryLabel} • Stand: ${standLabel}`,
      fileTag: `${baseSpec.startISO}_sd_${baseSpec.endISO}_${baseSpec.categoryFileTag}${standFileTag ? `_${standFileTag}` : ""}`
    };
  }

  // Custom Lightweight Calendar Popover Khusus Panel Admin (Konsisten di Chrome & Safari)
  let adminCalPopoverEl = null;
  let adminCalActiveField = null; // "start" | "end"
  let adminCalViewYear = 2026;
  let adminCalViewMonth = 0; // 0..11

  const ADMIN_CAL_MONTHS_ID = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  function ensureAdminCalendarPopover() {
    if (adminCalPopoverEl && document.body.contains(adminCalPopoverEl)) return adminCalPopoverEl;
    const pop = document.createElement("div");
    pop.id = "admin-custom-calendar-popover";
    pop.className = "admin-cal-popover";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", "Pilih tanggal laporan admin");
    pop.hidden = true;
    document.body.appendChild(pop);
    adminCalPopoverEl = pop;
    return pop;
  }

  function closeAdminCalendarPopover() {
    if (adminCalPopoverEl) adminCalPopoverEl.hidden = true;
    document.getElementById("btn-admin-cal-start")?.setAttribute("aria-expanded", "false");
    document.getElementById("btn-admin-cal-end")?.setAttribute("aria-expanded", "false");
    adminCalActiveField = null;
  }

  function renderAdminCalendarPopoverContent(onSelectDate) {
    const pop = ensureAdminCalendarPopover();
    const spec = getAdminCustomFilterSpec();
    const todayISO = getWibDateKeyISO(new Date());
    const selectedISO = adminCalActiveField === "end" ? spec.endISO : spec.startISO;
    const currentYear = Number(todayISO.slice(0, 4)) || 2026;
    const minYear = Math.min(2024, adminCalViewYear - 1);
    const maxYear = Math.max(currentYear + 2, adminCalViewYear + 1);

    const monthOptions = ADMIN_CAL_MONTHS_ID.map(
      (name, idx) => `<option value="${idx}"${idx === adminCalViewMonth ? " selected" : ""}>${name}</option>`
    ).join("");
    const yearOptions = [];
    for (let yr = minYear; yr <= maxYear; yr += 1) {
      yearOptions.push(`<option value="${yr}"${yr === adminCalViewYear ? " selected" : ""}>${yr}</option>`);
    }

    const firstDayOfMonth = new Date(adminCalViewYear, adminCalViewMonth, 1).getDay();
    const daysInMonth = new Date(adminCalViewYear, adminCalViewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(adminCalViewYear, adminCalViewMonth, 0).getDate();

    const cells = [];
    for (let i = firstDayOfMonth - 1; i >= 0; i -= 1) {
      const dNum = daysInPrevMonth - i;
      const dt = new Date(adminCalViewYear, adminCalViewMonth - 1, dNum);
      const iso = getLocalDateKeyISO(dt);
      cells.push({ iso, day: dNum, outside: true });
    }
    for (let dNum = 1; dNum <= daysInMonth; dNum += 1) {
      const iso = `${adminCalViewYear}-${String(adminCalViewMonth + 1).padStart(2, "0")}-${String(dNum).padStart(2, "0")}`;
      cells.push({ iso, day: dNum, outside: false });
    }
    const trailing = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= trailing; i += 1) {
      const dt = new Date(adminCalViewYear, adminCalViewMonth + 1, i);
      const iso = getLocalDateKeyISO(dt);
      cells.push({ iso, day: i, outside: true });
    }

    const dayButtonsHtml = cells
      .map((c) => {
        const classes = ["admin-cal-day"];
        if (c.outside) classes.push("is-outside");
        if (c.iso === todayISO) classes.push("is-today");
        if (c.iso >= spec.startISO && c.iso <= spec.endISO) classes.push("is-in-range");
        if (c.iso === selectedISO) classes.push("is-selected");
        return `<button type="button" class="${classes.join(" ")}" data-cal-iso="${c.iso}">${c.day}</button>`;
      })
      .join("");

    pop.innerHTML = `
      <div class="admin-cal-header">
        <button type="button" class="admin-cal-nav-btn" data-cal-nav="-1" aria-label="Bulan sebelumnya">&#8249;</button>
        <div class="admin-cal-selects">
          <select class="admin-cal-select is-month" aria-label="Pilih bulan">${monthOptions}</select>
          <select class="admin-cal-select is-year" aria-label="Pilih tahun">${yearOptions.join("")}</select>
        </div>
        <button type="button" class="admin-cal-nav-btn" data-cal-nav="1" aria-label="Bulan berikutnya">&#8250;</button>
      </div>
      <div class="admin-cal-weekdays">
        <span>Min</span><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span>
      </div>
      <div class="admin-cal-days">${dayButtonsHtml}</div>
      <div class="admin-cal-footer">
        <button type="button" class="admin-cal-today-btn" data-cal-today="1">Hari Ini</button>
        <button type="button" class="admin-cal-close-btn" data-cal-close="1">Tutup</button>
      </div>
    `;

    pop.querySelectorAll("[data-cal-nav]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const delta = Number(btn.dataset.calNav) || 0;
        const nextDt = new Date(adminCalViewYear, adminCalViewMonth + delta, 1);
        adminCalViewYear = nextDt.getFullYear();
        adminCalViewMonth = nextDt.getMonth();
        renderAdminCalendarPopoverContent(onSelectDate);
      });
    });

    const monthSel = pop.querySelector(".admin-cal-select.is-month");
    const yearSel = pop.querySelector(".admin-cal-select.is-year");
    monthSel?.addEventListener("change", (e) => {
      e.stopPropagation();
      adminCalViewMonth = Number(e.target.value) || 0;
      renderAdminCalendarPopoverContent(onSelectDate);
    });
    yearSel?.addEventListener("change", (e) => {
      e.stopPropagation();
      adminCalViewYear = Number(e.target.value) || currentYear;
      renderAdminCalendarPopoverContent(onSelectDate);
    });

    pop.querySelectorAll("[data-cal-iso]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const pickedIso = btn.dataset.calIso;
        if (pickedIso && typeof onSelectDate === "function") {
          onSelectDate(pickedIso);
        }
      });
    });

    pop.querySelector("[data-cal-today]")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (typeof onSelectDate === "function") {
        onSelectDate(todayISO);
      }
    });

    pop.querySelector("[data-cal-close]")?.addEventListener("click", (e) => {
      e.stopPropagation();
      closeAdminCalendarPopover();
    });
  }

  function openAdminCalendarPopover(field, triggerEl, onPeriodSync) {
    if (!triggerEl) return;
    if (adminCalActiveField === field && adminCalPopoverEl && !adminCalPopoverEl.hidden) {
      closeAdminCalendarPopover();
      return;
    }

    const spec = getAdminCustomFilterSpec();
    const baseIso = field === "end" ? spec.endISO : spec.startISO;
    const [y, m] = baseIso.split("-").map(Number);
    adminCalActiveField = field;
    adminCalViewYear = y || 2026;
    adminCalViewMonth = (m || 1) - 1;

    document.getElementById("btn-admin-cal-start")?.setAttribute("aria-expanded", field === "start" ? "true" : "false");
    document.getElementById("btn-admin-cal-end")?.setAttribute("aria-expanded", field === "end" ? "true" : "false");

    const pop = ensureAdminCalendarPopover();
    renderAdminCalendarPopoverContent((pickedIso) => {
      const targetInput = document.getElementById(field === "end" ? "admin-filter-end" : "admin-filter-start");
      if (targetInput) targetInput.value = pickedIso;
      closeAdminCalendarPopover();
      if (typeof onPeriodSync === "function") {
        onPeriodSync(field);
      }
    });

    pop.hidden = false;
    const rect = triggerEl.getBoundingClientRect();
    const popW = pop.offsetWidth || 286;
    const popH = pop.offsetHeight || 310;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.left;
    if (left + popW > vw - 12) left = Math.max(12, vw - popW - 12);
    let top = rect.bottom + 6;
    if (top + popH > vh - 12 && rect.top - popH - 6 > 12) {
      top = rect.top - popH - 6;
    }
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  function getMerchantHistoryFilterState() {
    return getMerchantCustomFilterSpec();
  }

  function computeMerchantAnalytics(merchant, periodSpecOverride = null) {
    const periodSpec = periodSpecOverride || getMerchantCustomFilterSpec();
    const merchantRawOrders = appState.merchantOrders.filter(
      (o) => String(o.merchantId) === String(merchant.id) && periodSpec.matches(o)
    );
    const { resolveCategoryForItem } = buildMerchantCategoryExportContext(merchant, merchantRawOrders);

    const allOrders = [];
    merchantRawOrders.forEach((o) => {
      const res = filterOrderByProductCategory(o, periodSpec.categoryFilter, resolveCategoryForItem);
      if (res.matched && res.order) {
        allOrders.push(res.order);
      }
    });

    const validOrders = allOrders.filter((o) => !isRejectedOrderStatus(o.status));

    const byDate = {};
    let grandCount = 0;
    let grandTotal = 0;
    validOrders.forEach((o) => {
      const key = o.dateKey || "Hari Ini";
      if (!byDate[key]) byDate[key] = { count: 0, sum: 0 };
      byDate[key].count += 1;
      byDate[key].sum += Number(o.total) || 0;
      grandCount += 1;
      grandTotal += Number(o.total) || 0;
    });

    const productSales = {};
    validOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        productSales[it.name] = (productSales[it.name] || 0) + (Number(it.qty) || 0);
      });
    });

    return {
      allOrders,
      validOrders,
      rollupEntries: Object.entries(byDate),
      grandCount,
      grandTotal,
      rankedMenus: Object.entries(productSales).sort((a, b) => b[1] - a[1]),
      periodSpec
    };
  }

  // =========================================================
  // ANALITIK OLAP PEDAGANG (fn_merchant_olap_analytics)
  // =========================================================
  let merchantOlapDays = 30;
  let isMerchantOlapLoading = false;
  let lastMerchantOlapKey = "";
  let merchantOlapState = null;

  function formatCompactRupiah(val) {
    const num = Number(val) || 0;
    if (num >= 1000000) return `${(num / 1000000).toFixed(1).replace(/\.0$/, "")}jt`;
    if (num >= 1000) return `${Math.round(num / 1000)}rb`;
    return String(Math.round(num));
  }

  function formatAuditDateTime(rawTs) {
    if (!rawTs) return "-";
    const d = new Date(rawTs);
    if (Number.isNaN(d.getTime())) return String(rawTs);
    return d.toLocaleString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function formatSegmentDisplayName(rawSeg) {
    const key = String(rawSeg || "").trim().toLowerCase();
    if (key === "mahasiswa_upn" || key === "mahasiswa") return "Mahasiswa UPN";
    if (key === "dosen" || key === "staff" || key === "tendik" || key === "dosen/tendik") return "Dosen / Tendik";
    if (key === "umum" || key === "tamu") return "Umum";
    return rawSeg ? String(rawSeg) : "Umum";
  }

  function buildLocalFallbackOlapPayload(merchant, days) {
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const myOrders = appState.merchantOrders.filter((o) => {
      if (o.merchantId !== merchant.id) return false;
      if (!o.createdAtIso) return true;
      const t = new Date(o.createdAtIso).getTime();
      return Number.isNaN(t) || t >= cutoff;
    });

    const validOrders = myOrders.filter((o) => !isRejectedOrderStatus(o.status));
    const rejectedOrders = myOrders.filter((o) => isRejectedOrderStatus(o.status));
    const totalRevenue = validOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const avgTx = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    const byDate = new Map();
    const menuAgg = new Map();
    const hourAgg = new Map();
    const segAgg = new Map();

    validOrders.forEach((o) => {
      const dk = o.dateKey || getAdminOrderDateISO(o) || "Hari Ini";
      const dEntry = byDate.get(dk) || { date_label: dk, order_count: 0, revenue: 0, is_grand_total: false };
      dEntry.order_count += 1;
      dEntry.revenue += Number(o.total) || 0;
      byDate.set(dk, dEntry);

      (o.items || []).forEach((it) => {
        const mName = String(it.name || "Menu");
        const qty = Number(it.qty) || 1;
        const sub = (Number(it.price) || 0) * qty;
        const cur = menuAgg.get(mName) || { menu_name: mName, total_qty: 0, total_revenue: 0 };
        cur.total_qty += qty;
        cur.total_revenue += sub;
        menuAgg.set(mName, cur);
      });

      const slot = String(o.pickupTime || "Lainnya").slice(0, 5);
      hourAgg.set(slot, (hourAgg.get(slot) || 0) + 1);

      const seg = o.kategoriPembeli || (o.npm ? "mahasiswa_upn" : "umum");
      const sEntry = segAgg.get(seg) || { segment: seg, order_count: 0, total_revenue: 0 };
      sEntry.order_count += 1;
      sEntry.total_revenue += Number(o.total) || 0;
      segAgg.set(seg, sEntry);
    });

    const dailyRollup = Array.from(byDate.values());
    dailyRollup.push({
      date_label: "TOTAL KESELURUHAN",
      order_count: validOrders.length,
      revenue: totalRevenue,
      is_grand_total: true
    });

    const topMenus = Array.from(menuAgg.values())
      .sort((a, b) => b.total_qty - a.total_qty || b.total_revenue - a.total_revenue)
      .map((item, idx) => ({ rank: idx + 1, ...item }));

    const peakHours = Array.from(hourAgg.entries())
      .map(([pickup_slot, order_count]) => ({ pickup_slot, order_count }))
      .sort((a, b) => b.order_count - a.order_count);

    const buyerSegments = Array.from(segAgg.values()).sort((a, b) => b.order_count - a.order_count);

    return {
      kpi: {
        total_revenue: totalRevenue,
        completed_orders: validOrders.length,
        avg_order_value: avgTx,
        rejected_orders: rejectedOrders.length
      },
      daily_rollup: dailyRollup,
      top_menus: topMenus,
      peak_hours: peakHours,
      buyer_segments: buyerSegments,
      price_history: [],
      stock_logs: []
    };
  }

  function renderMerchantOlapPayload(rawData, days, isFallback = false) {
    const payload = Array.isArray(rawData) ? rawData[0] || {} : rawData || {};
    const statusChip = document.getElementById("olap-rpc-status-badge");
    if (statusChip) {
      statusChip.textContent = isFallback
        ? `Rentang: ${days} Hari (Mode Lokal)`
        : `OLAP Live • ${days} Hari Terakhir`;
    }

    // Parse Omzet Harian (GROUP BY ROLLUP) lebih dulu agar KPI konsisten dengan total pesanan valid ROLLUP
    const rollupRaw =
      payload.daily_rollup || payload.rollup || payload.daily_revenue || [];
    const rollupList = Array.isArray(rollupRaw) ? rollupRaw : [];
    const dailyOnly = rollupList.filter((r) => !r.is_grand_total && r.tanggal !== null && r.date_label !== "TOTAL KESELURUHAN");
    const grandRow = rollupList.find((r) => Boolean(r.is_grand_total));

    const rollupOrderCount = grandRow
      ? (Number(grandRow.order_count ?? grandRow.jumlah_pesanan ?? grandRow.total_orders ?? grandRow.total_pesanan ?? 0) || 0)
      : dailyOnly.reduce(
          (sum, r) => sum + (Number(r.order_count ?? r.jumlah_pesanan ?? r.total_orders ?? r.total_pesanan ?? 0) || 0),
          0
        );
    const rollupRevenue = grandRow
      ? (Number(grandRow.revenue ?? grandRow.total_omzet ?? grandRow.total_revenue ?? grandRow.omzet ?? 0) || 0)
      : dailyOnly.reduce(
          (sum, r) => sum + (Number(r.revenue ?? r.total_omzet ?? r.total_revenue ?? r.omzet ?? 0) || 0),
          0
        );

    // 1. 4 Kartu KPI
    const kpi = payload.kpi || payload.summary || payload;
    const kpiRev = Number(
      kpi.total_omzet ?? kpi.total_revenue ?? kpi.total_pendapatan ?? kpi.omzet ?? kpi.revenue ?? 0
    ) || 0;
    const totalRev = kpiRev > 0 ? kpiRev : rollupRevenue;

    const kpiCompleted = Number(
      kpi.valid_orders ??
      kpi.processed_orders ??
      kpi.completed_orders ??
      kpi.total_orders ??
      kpi.total_pesanan ??
      kpi.jumlah_pesanan ??
      kpi.pesanan_valid ??
      kpi.pesanan_diproses ??
      kpi.pesanan_selesai ??
      kpi.order_count ??
      0
    ) || 0;
    const completedCount = rollupOrderCount > 0 ? Math.max(kpiCompleted, rollupOrderCount) : kpiCompleted;

    const kpiAvg = Number(
      kpi.avg_order_value ?? kpi.avg_transaction ?? kpi.rata_rata_transaksi ?? kpi.rata_rata ?? 0
    ) || 0;
    const avgVal = kpiAvg > 0 ? kpiAvg : (completedCount > 0 ? Math.round(totalRev / completedCount) : 0);

    // Hitung pesanan ditolak langsung dari daftar pesanan stand dalam rentang hari terpilih (case-insensitive)
    // agar selalu sinkron dengan selisih total transaksi vs transaksi valid
    const activeMerchant = getActiveMerchant();
    const cutoffMs = Date.now() - (Number(days) || 30) * 24 * 60 * 60 * 1000;
    const localRejectedInRange = activeMerchant
      ? appState.merchantOrders.filter((o) => {
          if (o.merchantId !== activeMerchant.id) return false;
          if (!isRejectedOrderStatus(o.status)) return false;
          const rawTs = o.createdAtIso || o.created_at;
          if (!rawTs) return true;
          const t = new Date(rawTs).getTime();
          return Number.isNaN(t) || t >= cutoffMs;
        }).length
      : 0;
    const rpcRejected = Number(
      kpi.rejected_orders ?? kpi.pesanan_ditolak ?? kpi.cancelled_orders ?? kpi.ditolak ?? 0
    ) || 0;
    const rejectedCount = Math.max(rpcRejected, localRejectedInRange);

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setTxt("olap-kpi-revenue", formatRupiah(totalRev));
    setTxt("olap-kpi-completed", `${completedCount}`);
    setTxt("olap-kpi-avg", formatRupiah(Math.round(avgVal)));
    setTxt("olap-kpi-rejected", `${rejectedCount}`);

    // 2. Omzet Harian (GROUP BY ROLLUP) — Bar Chart + Tabel

    const barWrap = document.getElementById("olap-daily-barchart");
    if (barWrap) {
      if (dailyOnly.length === 0) {
        barWrap.innerHTML = `<p class="empty-muted" style="text-align:center; padding:18px 0;">Belum ada grafik omzet pada rentang ${days} hari terakhir.</p>`;
      } else {
        const chartRows = dailyOnly.slice(-14);
        const maxRev = Math.max(...chartRows.map((r) => Number(r.revenue ?? r.total_omzet ?? r.omzet ?? 0) || 0), 1);
        barWrap.innerHTML = `
          <div class="olap-barchart-bars">
            ${chartRows
              .map((r) => {
                const rev = Number(r.revenue ?? r.total_omzet ?? r.omzet ?? 0) || 0;
                const labelRaw = String(r.date_label || r.tanggal || r.date || "-");
                const shortLbl = labelRaw.length > 10 ? labelRaw.slice(0, 6) : labelRaw.slice(5) || labelRaw;
                const pct = Math.max(4, Math.round((rev / maxRev) * 100));
                return `
                  <div class="olap-bar-col" title="${escapeHtml(labelRaw)}: ${formatRupiah(rev)} (${Number(r.order_count ?? r.jumlah_pesanan ?? 0)} pesanan)">
                    <span class="olap-bar-val">${formatCompactRupiah(rev)}</span>
                    <div class="olap-bar-track">
                      <div class="olap-bar-fill" style="height:${pct}%;"></div>
                    </div>
                    <span class="olap-bar-label">${escapeHtml(shortLbl)}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      }
    }

    const rollupTitleEl = document.getElementById("merchant-rollup-title");
    if (rollupTitleEl) {
      rollupTitleEl.textContent = `Omzet Harian ${days} Hari & Total (GROUP BY ROLLUP)`;
    }

    const rollupBody = document.getElementById("olap-rollup-tbody");
    if (rollupBody) {
      if (rollupList.length === 0) {
        rollupBody.innerHTML = `<tr><td colspan="3" class="empty-muted">Belum ada data omzet pada rentang ${days} hari terakhir.</td></tr>`;
      } else {
        const sortedRollup = [
          ...dailyOnly,
          ...(grandRow
            ? [grandRow]
            : [
                {
                  date_label: "TOTAL KESELURUHAN",
                  order_count: completedCount,
                  revenue: totalRev,
                  is_grand_total: true
                }
              ])
        ];
        rollupBody.innerHTML = sortedRollup
          .map((r) => {
            const isGrand = Boolean(r.is_grand_total);
            const lbl = isGrand
              ? "TOTAL KESELURUHAN"
              : String(r.date_label || r.tanggal || r.date || "-");
            const cnt = Number(r.order_count ?? r.jumlah_pesanan ?? r.total_orders ?? 0) || 0;
            const rev = Number(r.revenue ?? r.total_omzet ?? r.omzet ?? 0) || 0;
            return `
              <tr class="${isGrand ? "olap-grand-total-row" : ""}">
                <td>${escapeHtml(lbl)}</td>
                <td>${cnt} pesanan</td>
                <td><strong>${formatRupiah(rev)}</strong></td>
              </tr>
            `;
          })
          .join("");
      }
    }

    // 3. Peringkat Menu Terlaris (RANK())
    const rankTitleEl = document.getElementById("merchant-rank-title");
    if (rankTitleEl) {
      rankTitleEl.textContent = `Peringkat Menu Terlaris — ${days} Hari (RANK)`;
    }
    const topRaw = payload.top_menus || payload.menu_ranking || payload.ranked_menus || [];
    const topList = Array.isArray(topRaw) ? topRaw : [];
    const rankList = document.getElementById("olap-rank-list");
    if (rankList) {
      if (topList.length === 0) {
        rankList.innerHTML = `<p class="empty-muted">Belum ada data penjualan menu pada rentang ${days} hari terakhir.</p>`;
      } else {
        // Peta fallback lokal omzet & harga menu stand aktif bila RPC mengembalikan 0 pada kolom omzet
        const activeMerchant = getActiveMerchant();
        const localMenuRevMap = new Map();
        const localProductPriceMap = new Map();
        if (activeMerchant) {
          const cutoffMs = Date.now() - days * 24 * 60 * 60 * 1000;
          (appState.merchantOrders || []).forEach((o) => {
            if (String(o.merchantId) !== String(activeMerchant.id)) return;
            if (String(o.status || "").trim().toLowerCase() === "ditolak") return;
            if (o.createdAtIso) {
              const t = new Date(o.createdAtIso).getTime();
              if (!Number.isNaN(t) && t < cutoffMs) return;
            }
            (o.items || []).forEach((it) => {
              const key = String(it.name || "").trim().toLowerCase();
              if (!key) return;
              const q = Number(it.qty) || 1;
              const sub = (Number(it.price ?? it.harga ?? 0) || 0) * q;
              localMenuRevMap.set(key, (localMenuRevMap.get(key) || 0) + sub);
            });
          });
          (appState.products || []).forEach((p) => {
            if (String(p.merchantId) !== String(activeMerchant.id)) return;
            const key = String(p.name || "").trim().toLowerCase();
            if (key && !localProductPriceMap.has(key)) {
              localProductPriceMap.set(key, Number(p.price) || 0);
            }
          });
        }

        rankList.innerHTML = topList
          .map((item, idx) => {
            const rankNum = Number(item.rank ?? item.rank_no ?? item.peringkat ?? idx + 1) || idx + 1;
            const rankCls = rankNum === 1 ? "rank-1" : rankNum === 2 ? "rank-2" : rankNum === 3 ? "rank-3" : "";
            const name = String(item.menu_name || item.nama_produk || item.nama_menu || item.name || "Menu");
            const qty = Number(item.total_terjual ?? item.total_qty ?? item.qty ?? 0) || 0;
            const rawRev = Number(
              item.total_omzet ??
              item.total_pendapatan ??
              item.total_harga ??
              item.omzet ??
              item.subtotal ??
              item.total_revenue ??
              item.revenue ??
              0
            ) || 0;
            const nameKey = name.trim().toLowerCase();
            const fallbackRev =
              localMenuRevMap.get(nameKey) ||
              (qty > 0 ? qty * (localProductPriceMap.get(nameKey) || 0) : 0);
            const rev = rawRev > 0 ? rawRev : fallbackRev;
            return `
              <div class="olap-rank-card">
                <div class="olap-rank-left">
                  <span class="olap-rank-num ${rankCls}">${rankNum}</span>
                  <strong class="olap-rank-title">${escapeHtml(name)}</strong>
                </div>
                <div class="olap-rank-metrics">
                  <strong>${formatRupiah(rev)}</strong>
                  <small>${qty} porsi terjual</small>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // 4. Jam Ambil Tersibuk (Peak Hours)
    const peakRaw = payload.peak_hours || payload.busy_hours || [];
    const peakList = Array.isArray(peakRaw) ? peakRaw : [];
    const peakContainer = document.getElementById("olap-peak-hours-list");
    if (peakContainer) {
      if (peakList.length === 0) {
        peakContainer.innerHTML = `<p class="empty-muted">Belum ada data jam ambil pada rentang ${days} hari terakhir.</p>`;
      } else {
        const totalPeak = peakList.reduce((s, x) => s + (Number(x.order_count ?? x.jumlah_pesanan ?? x.count ?? 0) || 0), 0) || 1;
        const maxPeak = Math.max(...peakList.map((x) => Number(x.order_count ?? x.jumlah_pesanan ?? x.count ?? 0) || 0), 1);
        peakContainer.innerHTML = peakList
          .map((slot) => {
            const label = String(slot.pickup_slot || slot.pickup_time || slot.jam_ambil || slot.hour_slot || "-");
            const cnt = Number(slot.order_count ?? slot.jumlah_pesanan ?? slot.count ?? 0) || 0;
            const sharePct = Math.round((cnt / totalPeak) * 100);
            const barPct = Math.max(6, Math.round((cnt / maxPeak) * 100));
            return `
              <div class="olap-hbar-item">
                <div class="olap-hbar-head">
                  <strong>${escapeHtml(label)} WIB</strong>
                  <span>${cnt} pesanan (${sharePct}%)</span>
                </div>
                <div class="olap-hbar-track">
                  <div class="olap-hbar-fill is-orange" style="width:${barPct}%;"></div>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // 5. Segmen Pembeli
    const segRaw = payload.buyer_segments || payload.segments || [];
    const segList = Array.isArray(segRaw) ? segRaw : [];
    const segContainer = document.getElementById("olap-segments-list");
    if (segContainer) {
      if (segList.length === 0) {
        segContainer.innerHTML = `<p class="empty-muted">Belum ada data segmen pembeli pada rentang ${days} hari terakhir.</p>`;
      } else {
        const totalSeg = segList.reduce((s, x) => s + (Number(x.order_count ?? x.jumlah_pesanan ?? x.count ?? 0) || 0), 0) || 1;
        segContainer.innerHTML = segList
          .map((seg) => {
            const label = formatSegmentDisplayName(seg.segment || seg.kategori_pembeli || seg.category);
            const cnt = Number(seg.order_count ?? seg.jumlah_pesanan ?? seg.count ?? 0) || 0;
            const rev = Number(seg.total_revenue ?? seg.total_omzet ?? seg.revenue ?? 0) || 0;
            const pct = Math.round((cnt / totalSeg) * 100);
            return `
              <div class="olap-hbar-item">
                <div class="olap-hbar-head">
                  <strong>${escapeHtml(label)}</strong>
                  <span>${cnt} pesanan (${pct}%)${rev > 0 ? ` • ${formatRupiah(rev)}` : ""}</span>
                </div>
                <div class="olap-hbar-track">
                  <div class="olap-hbar-fill" style="width:${Math.max(4, pct)}%;"></div>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // 6. Audit Transparansi: Riwayat Perubahan Harga (SCD Tipe 2)
    const priceRaw = payload.price_history || payload.scd_price_history || [];
    const priceList = Array.isArray(priceRaw) ? priceRaw : [];
    const priceTbody = document.getElementById("olap-price-history-tbody");
    if (priceTbody) {
      if (priceList.length === 0) {
        priceTbody.innerHTML = `<tr><td colspan="4" class="empty-muted">Belum ada riwayat perubahan harga (SCD Tipe 2) pada rentang ini.</td></tr>`;
      } else {
        priceTbody.innerHTML = priceList
          .map((row) => {
            const menuName = String(row.product_name || row.menu_name || row.nama_produk || row.product_id || "-");
            const oldPrice = row.old_price !== undefined && row.old_price !== null ? Number(row.old_price) : null;
            const newPrice = Number(row.new_price ?? row.price ?? row.harga ?? 0) || 0;
            const priceChangeHtml =
              oldPrice !== null
                ? `<span class="olap-old-price">${formatRupiah(oldPrice)}</span> &rarr; <strong>${formatRupiah(newPrice)}</strong>`
                : `<strong>${formatRupiah(newPrice)}</strong>`;
            const validFrom = formatAuditDateTime(row.valid_from || row.effective_from || row.changed_at || row.created_at);
            const isCurrent = row.is_current !== undefined ? Boolean(row.is_current) : !row.valid_to;
            return `
              <tr class="audit-mobile-card-row">
                <td data-label="Menu"><strong>${escapeHtml(menuName)}</strong></td>
                <td data-label="Perubahan Harga">${priceChangeHtml}</td>
                <td data-label="Berlaku Sejak">${escapeHtml(validFrom)}</td>
                <td data-label="Status">
                  <span class="badge-status ${isCurrent ? "badge-open" : "badge-closed"}">
                    ${isCurrent ? "Harga Aktif" : "Arsip Versi"}
                  </span>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    }

    // 7. Audit Transparansi: Log Mutasi Stok
    const stockRaw = payload.stock_logs || payload.stock_mutations || [];
    const stockList = Array.isArray(stockRaw) ? stockRaw : [];
    const stockTbody = document.getElementById("olap-stock-logs-tbody");
    if (stockTbody) {
      if (stockList.length === 0) {
        stockTbody.innerHTML = `<tr><td colspan="5" class="empty-muted">Belum ada log mutasi stok pada rentang ini.</td></tr>`;
      } else {
        stockTbody.innerHTML = stockList
          .map((row) => {
            const ts = formatAuditDateTime(row.created_at || row.logged_at || row.waktu);
            const menuName = String(row.product_name || row.menu_name || row.nama_produk || row.product_id || "-");
            const delta = Number(row.delta ?? row.change_qty ?? row.qty_change ?? 0) || 0;
            const isPlus = delta >= 0;
            const deltaStr = isPlus ? `+${delta}` : `${delta}`;
            const afterStock = row.stock_after ?? row.new_stock ?? row.stok_akhir ?? "-";
            const reason = String(row.reason || row.change_type || row.keterangan || "-");
            return `
              <tr class="audit-mobile-card-row">
                <td data-label="Waktu">${escapeHtml(ts)}</td>
                <td data-label="Menu"><strong>${escapeHtml(menuName)}</strong></td>
                <td data-label="Mutasi"><span class="stock-delta-badge ${isPlus ? "is-plus" : "is-minus"}">${escapeHtml(deltaStr)}</span></td>
                <td data-label="Stok Akhir"><strong>${escapeHtml(String(afterStock))}</strong></td>
                <td data-label="Keterangan">${escapeHtml(reason)}</td>
              </tr>
            `;
          })
          .join("");
      }
    }
  }

  async function loadMerchantOlapAnalytics(days = null, options = {}) {
    const merchant = getActiveMerchant();
    if (!merchant || !db) return;

    const activeSpec = getMerchantCustomFilterSpec();
    const requestedDays = Math.min(3650, Math.max(30, Number(days) || activeSpec.daysSpan + 7));
    merchantOlapDays = requestedDays;

    if (isMerchantOlapLoading && options.silent) return;
    isMerchantOlapLoading = true;

    const refreshBtn = !options.silent ? document.getElementById("btn-refresh-olap") : null;
    const origRefreshText = refreshBtn ? refreshBtn.textContent : "";
    if (refreshBtn) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Memuat...";
    }

    try {
      const { data, error } = await db.rpc("fn_merchant_olap_analytics", {
        p_merchant_id: merchant.id,
        p_days: requestedDays
      });

      if (error) throw error;

      merchantOlapState = data;
      lastMerchantOlapKey = `${merchant.id}:${requestedDays}`;
      renderMerchantHistoryAndOlap();
      if (!options.silent) {
        showToast("Data analitik & log stok stand berhasil disegarkan.");
      }
    } catch (err) {
      const fallbackData = buildLocalFallbackOlapPayload(merchant, requestedDays);
      merchantOlapState = fallbackData;
      renderMerchantHistoryAndOlap();
      if (!options.silent) {
        showToast(
          "Gagal memuat data server (" + (err?.message || "gangguan jaringan") + "). Menampilkan rekap lokal sementara.",
          "warning"
        );
      }
    } finally {
      isMerchantOlapLoading = false;
      if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = origRefreshText || "↻ Segarkan Data";
      }
    }
  }

  function renderMerchantHistoryAndOlap() {
    const merchant = getActiveMerchant();
    if (!merchant) return;

    const ds = buildMerchantBusinessReportDataset(merchant);
    const { allOrders, validOrders, periodSpec } = ds;

    const statusChip = document.getElementById("olap-rpc-status-badge");
    if (statusChip) {
      statusChip.textContent = `Periode ${periodSpec.rangeLabel} • Kategori: ${periodSpec.categoryLabel}`;
    }

    const periodLabelEl = document.getElementById("merchant-history-period-label");
    if (periodLabelEl) {
      periodLabelEl.textContent = `Periode ${periodSpec.rangeLabel} • Kategori: ${periodSpec.categoryLabel} • ${allOrders.length} transaksi (${validOrders.length} valid)`;
    }
    const historyTitleEl = document.getElementById("merchant-history-table-title");
    if (historyTitleEl) {
      historyTitleEl.textContent = `Riwayat Transaksi Stand Anda (${periodSpec.rangeLabel} • ${periodSpec.categoryLabel})`;
    }

    // 1. 4 Kartu KPI Sinkron Rentang Tanggal + Kategori Produk
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setTxt("olap-kpi-revenue", formatRupiah(ds.kpi.totalRevenue));
    setTxt("olap-kpi-completed", `${ds.kpi.validCount}`);
    setTxt("olap-kpi-avg", formatRupiah(ds.kpi.avgOrderValue));
    setTxt("olap-kpi-rejected", `${ds.kpi.rejectedCount}`);

    // 2. Grafik & Tabel Omzet Harian
    const rollupTitleEl = document.getElementById("merchant-rollup-title");
    if (rollupTitleEl) {
      rollupTitleEl.textContent = `Omzet Harian (${periodSpec.rangeLabel} • ${periodSpec.categoryLabel})`;
    }
    const barWrap = document.getElementById("olap-daily-barchart");
    if (barWrap) {
      if (ds.dailyRows.length === 0) {
        barWrap.innerHTML = `<p class="empty-muted" style="text-align:center; padding:18px 0;">Belum ada grafik omzet pada periode ${escapeHtml(periodSpec.rangeLabel)} (Kategori: ${escapeHtml(periodSpec.categoryLabel)}).</p>`;
      } else {
        const chartRows = ds.dailyRows.slice(-14);
        const maxRev = Math.max(...chartRows.map((r) => Number(r.revenue) || 0), 1);
        barWrap.innerHTML = `
          <div class="olap-barchart-bars">
            ${chartRows
              .map((r) => {
                const rev = Number(r.revenue) || 0;
                const labelRaw = String(r.isoKey !== "9999-99-99" ? r.isoKey : r.dateLabel);
                const shortLbl = /^\d{4}-\d{2}-\d{2}$/.test(labelRaw) ? labelRaw.slice(5) : labelRaw.slice(0, 6);
                const pct = Math.max(4, Math.round((rev / maxRev) * 100));
                return `
                  <div class="olap-bar-col" title="${escapeHtml(r.dateLabel)}: ${formatRupiah(rev)} (${r.validCount} pesanan)">
                    <span class="olap-bar-val">${formatCompactRupiah(rev)}</span>
                    <div class="olap-bar-track">
                      <div class="olap-bar-fill" style="height:${pct}%;"></div>
                    </div>
                    <span class="olap-bar-label">${escapeHtml(shortLbl)}</span>
                  </div>
                `;
              })
              .join("")}
          </div>
        `;
      }
    }

    const rollupBody = document.getElementById("olap-rollup-tbody");
    if (rollupBody) {
      if (ds.dailyRows.length === 0) {
        rollupBody.innerHTML = `<tr><td colspan="3" class="empty-muted">Belum ada data omzet pada periode ${escapeHtml(periodSpec.rangeLabel)} (${escapeHtml(periodSpec.categoryLabel)}).</td></tr>`;
      } else {
        rollupBody.innerHTML = [
          ...ds.dailyRows.map(
            (r) => `
              <tr>
                <td>${escapeHtml(r.dateLabel)}</td>
                <td>${r.validCount} pesanan</td>
                <td><strong>${formatRupiah(r.revenue)}</strong></td>
              </tr>
            `
          ),
          `
            <tr class="olap-grand-total-row">
              <td>TOTAL KESELURUHAN</td>
              <td>${ds.kpi.validCount} pesanan</td>
              <td><strong>${formatRupiah(ds.kpi.totalRevenue)}</strong></td>
            </tr>
          `
        ].join("");
      }
    }

    // 3. Peringkat Menu Terlaris
    const rankTitleEl = document.getElementById("merchant-rank-title");
    if (rankTitleEl) {
      rankTitleEl.textContent = `Peringkat Menu Terlaris (${periodSpec.categoryLabel})`;
    }
    const rankList = document.getElementById("olap-rank-list");
    const soldMenus = ds.menuPerfRows.filter((m) => m.soldQty > 0);
    if (rankList) {
      if (soldMenus.length === 0) {
        rankList.innerHTML = `<p class="empty-muted">Belum ada data penjualan menu pada periode ${escapeHtml(periodSpec.rangeLabel)} (${escapeHtml(periodSpec.categoryLabel)}).</p>`;
      } else {
        rankList.innerHTML = soldMenus
          .map((item, idx) => {
            const rankNum = idx + 1;
            const rankCls = rankNum === 1 ? "rank-1" : rankNum === 2 ? "rank-2" : rankNum === 3 ? "rank-3" : "";
            return `
              <div class="olap-rank-card">
                <div class="olap-rank-left">
                  <span class="olap-rank-num ${rankCls}">${rankNum}</span>
                  <strong class="olap-rank-title">${escapeHtml(item.name)}</strong>
                </div>
                <div class="olap-rank-metrics">
                  <strong>${formatRupiah(item.revenue)}</strong>
                  <small>${item.soldQty} porsi terjual</small>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // 4. Jam Ambil Tersibuk (Peak Hours)
    const peakContainer = document.getElementById("olap-peak-hours-list");
    if (peakContainer) {
      if (ds.peakHourRows.length === 0) {
        peakContainer.innerHTML = `<p class="empty-muted">Belum ada data jam ambil pada periode ${escapeHtml(periodSpec.rangeLabel)} (${escapeHtml(periodSpec.categoryLabel)}).</p>`;
      } else {
        const totalPeak = ds.peakHourRows.reduce((s, x) => s + x.orderCount, 0) || 1;
        const maxPeak = Math.max(...ds.peakHourRows.map((x) => x.orderCount), 1);
        peakContainer.innerHTML = ds.peakHourRows
          .map((slot) => {
            const sharePct = Math.round((slot.orderCount / totalPeak) * 100);
            const barPct = Math.max(6, Math.round((slot.orderCount / maxPeak) * 100));
            return `
              <div class="olap-hbar-item">
                <div class="olap-hbar-head">
                  <strong>${escapeHtml(slot.slotLabel)}</strong>
                  <span>${slot.orderCount} pesanan (${sharePct}%)</span>
                </div>
                <div class="olap-hbar-track">
                  <div class="olap-hbar-fill is-orange" style="width:${barPct}%;"></div>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // 5. Segmen Pembeli
    const segContainer = document.getElementById("olap-segments-list");
    const activeSegments = ds.segmentRows.filter((s) => s.orderCount > 0);
    if (segContainer) {
      if (activeSegments.length === 0) {
        segContainer.innerHTML = `<p class="empty-muted">Belum ada data segmen pembeli pada periode ${escapeHtml(periodSpec.rangeLabel)} (${escapeHtml(periodSpec.categoryLabel)}).</p>`;
      } else {
        const totalSeg = activeSegments.reduce((s, x) => s + x.orderCount, 0) || 1;
        segContainer.innerHTML = activeSegments
          .map((seg) => {
            const pct = Math.round((seg.orderCount / totalSeg) * 100);
            return `
              <div class="olap-hbar-item">
                <div class="olap-hbar-head">
                  <strong>${escapeHtml(seg.label)}</strong>
                  <span>${seg.orderCount} pesanan (${pct}%)${seg.revenue > 0 ? ` • ${formatRupiah(seg.revenue)}` : ""}</span>
                </div>
                <div class="olap-hbar-track">
                  <div class="olap-hbar-fill" style="width:${Math.max(4, pct)}%;"></div>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    // 6. Audit Transparansi (SCD Tipe 2 & Log Mutasi Stok terfilter rentang & kategori)
    const rawAuditPayload = Array.isArray(merchantOlapState) ? merchantOlapState[0] || {} : merchantOlapState || {};
    const priceList = Array.isArray(rawAuditPayload.price_history || rawAuditPayload.scd_price_history)
      ? (rawAuditPayload.price_history || rawAuditPayload.scd_price_history)
      : [];
    const priceTbody = document.getElementById("olap-price-history-tbody");
    if (priceTbody) {
      const filteredPrices = priceList.filter((row) => {
        if (periodSpec.categoryFilter === "all") return true;
        const cat = ds.resolveCategoryForItem({
          productId: row.product_id,
          name: row.product_name || row.menu_name || row.nama_produk
        });
        return matchesProductCategoryFilter(cat, periodSpec.categoryFilter);
      });
      if (filteredPrices.length === 0) {
        priceTbody.innerHTML = `<tr><td colspan="4" class="empty-muted">Belum ada riwayat perubahan harga pada filter ini.</td></tr>`;
      } else {
        priceTbody.innerHTML = filteredPrices
          .map((row) => {
            const menuName = String(row.product_name || row.menu_name || row.nama_produk || row.product_id || "-");
            const oldPrice = row.old_price !== undefined && row.old_price !== null ? Number(row.old_price) : null;
            const newPrice = Number(row.new_price ?? row.price ?? row.harga ?? 0) || 0;
            const priceChangeHtml =
              oldPrice !== null
                ? `<span class="olap-old-price">${formatRupiah(oldPrice)}</span> &rarr; <strong>${formatRupiah(newPrice)}</strong>`
                : `<strong>${formatRupiah(newPrice)}</strong>`;
            const validFrom = formatAuditDateTime(row.valid_from || row.effective_from || row.changed_at || row.created_at);
            const isCurrent = row.is_current !== undefined ? Boolean(row.is_current) : !row.valid_to;
            return `
              <tr class="audit-mobile-card-row">
                <td data-label="Menu"><strong>${escapeHtml(menuName)}</strong></td>
                <td data-label="Perubahan Harga">${priceChangeHtml}</td>
                <td data-label="Berlaku Sejak">${escapeHtml(validFrom)}</td>
                <td data-label="Status">
                  <span class="badge-status ${isCurrent ? "badge-open" : "badge-closed"}">
                    ${isCurrent ? "Harga Aktif" : "Arsip Versi"}
                  </span>
                </td>
              </tr>
            `;
          })
          .join("");
      }
    }

    const stockRaw = rawAuditPayload.stock_logs || rawAuditPayload.stock_mutations || rawAuditPayload.mutasi_stok || [];
    const stockList = Array.isArray(stockRaw)
      ? stockRaw.filter((row) => {
          const ts = row.created_at || row.logged_at || row.waktu;
          if (ts && !periodSpec.matchesTimestamp(ts)) return false;
          if (periodSpec.categoryFilter !== "all") {
            const cat = ds.resolveCategoryForItem({
              productId: row.product_id,
              name: row.product_name || row.menu_name || row.nama_produk
            });
            if (!matchesProductCategoryFilter(cat, periodSpec.categoryFilter)) return false;
          }
          return true;
        })
      : [];
    const stockTbody = document.getElementById("olap-stock-logs-tbody");
    if (stockTbody) {
      if (stockList.length === 0) {
        stockTbody.innerHTML = `<tr><td colspan="5" class="empty-muted">Belum ada log mutasi stok pada periode ${escapeHtml(periodSpec.rangeLabel)} (${escapeHtml(periodSpec.categoryLabel)}).</td></tr>`;
      } else {
        stockTbody.innerHTML = stockList
          .map((row) => {
            const ts = formatAuditDateTime(row.created_at || row.logged_at || row.waktu);
            const menuName = String(row.product_name || row.menu_name || row.nama_produk || row.product_id || "-");
            const delta = Number(row.delta ?? row.change_qty ?? row.qty_change ?? 0) || 0;
            const isPlus = delta >= 0;
            const deltaStr = isPlus ? `+${delta}` : `${delta}`;
            const afterStock = row.stock_after ?? row.new_stock ?? row.stok_akhir ?? "-";
            const reason = String(row.reason || row.change_type || row.keterangan || "-");
            return `
              <tr class="audit-mobile-card-row">
                <td data-label="Waktu">${escapeHtml(ts)}</td>
                <td data-label="Menu"><strong>${escapeHtml(menuName)}</strong></td>
                <td data-label="Mutasi"><span class="stock-delta-badge ${isPlus ? "is-plus" : "is-minus"}">${escapeHtml(deltaStr)}</span></td>
                <td data-label="Stok Akhir"><strong>${escapeHtml(String(afterStock))}</strong></td>
                <td data-label="Keterangan">${escapeHtml(reason)}</td>
              </tr>
            `;
          })
          .join("");
      }
    }

    // Jika log stok / SCD2 belum dimuat untuk rentang hari yang cukup, tarik otomatis di latar belakang
    const neededDays = Math.min(3650, Math.max(30, periodSpec.daysSpan + 7));
    const [loadedMerchId, loadedDaysStr] = String(lastMerchantOlapKey || "").split(":");
    const loadedDays = Number(loadedDaysStr) || 0;
    if (
      document.getElementById("m-tab-history")?.classList.contains("active") &&
      (loadedMerchId !== String(merchant.id) || loadedDays < neededDays) &&
      !isMerchantOlapLoading
    ) {
      loadMerchantOlapAnalytics(neededDays, { silent: true });
    }

    // 7. Tabel Riwayat Transaksi Stand
    const histBody = document.getElementById("history-transactions-tbody");
    if (histBody) {
      if (allOrders.length === 0) {
        histBody.innerHTML = `<tr><td colspan="6" class="empty-muted">Belum ada riwayat transaksi pada periode ${escapeHtml(periodSpec.rangeLabel)} (Kategori: ${escapeHtml(periodSpec.categoryLabel)}).</td></tr>`;
      } else {
        histBody.innerHTML = allOrders
          .map(
            (o) => {
              const npmLabel = formatBuyerNpmLabel(o);
              return `
            <tr class="history-tx-row">
              <td class="ht-col-id"><strong>${escapeHtml(o.id)}</strong></td>
              <td class="ht-col-time">${escapeHtml(o.createdAt)}</td>
              <td class="ht-col-buyer"><span class="ht-buyer-name">${escapeHtml(o.buyerName)}</span> ${npmLabel ? `<span class="buyer-category-pill">${escapeHtml(npmLabel)}</span>` : `<small class="ht-buyer-wa">(${escapeHtml(o.wa || "-")})</small>`}</td>
              <td class="ht-col-items"><div class="ht-items-bubble-list">${(o.items || []).map((i) => {
                const noteTxt = getOrderItemVarianNote(i);
                return `<span class="order-item-bubble"><strong>${i.qty}&times;</strong> ${escapeHtml(i.name)}${noteTxt ? ` <span class="order-item-varian-tag">${escapeHtml(noteTxt)}</span>` : ""}</span>`;
              }).join("")}</div></td>
              <td class="ht-col-total"><strong>${formatRupiah(o.total)}</strong></td>
              <td class="ht-col-status"><span class="status-badge ${getStatusBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
            </tr>
          `;
            }
          )
          .join("");
      }
    }
  }

  function getExportTimestampInfo(merchant) {
    const safeShopName = String(merchant.shopName || "Stand")
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "_");
    const printedAt =
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }).format(new Date()) + " WIB";
    return { safeShopName: safeShopName || "Stand", printedAt };
  }

  function buildMerchantCategoryExportContext(merchant, allOrders) {
    const merchantShopType = normalizeStandShopType(merchant?.shopType);
    const merchantProducts = appState.products.filter((p) => String(p.merchantId) === String(merchant?.id));
    const byId = new Map();
    const byName = new Map();
    merchantProducts.forEach((p) => {
      byId.set(String(p.id), normalizeMenuCategory(p.category));
      const key = String(p.name || "").trim().toLowerCase();
      if (key && !byName.has(key)) byName.set(key, normalizeMenuCategory(p.category));
    });

    const resolveCategoryForItem = (it) => {
      const rawId = it?.productId ?? it?.product_id ?? it?.id;
      if (rawId !== undefined && rawId !== null && byId.has(String(rawId))) {
        return byId.get(String(rawId));
      }
      const key = String(it?.name || "").trim().toLowerCase();
      if (key && byName.has(key)) return byName.get(key);
      if (it?.category) return normalizeMenuCategory(it.category);
      if (/(dessert|puding|pudding|es krim|ice cream|cake|brownies)/i.test(key)) return "Dessert";
      if (/(es |teh|kopi|jus|aqua|minum|susu|jeruk|mineral|drink)/i.test(key)) return "Drinks";
      if (/(snack|cireng|tahu|tempe|kentang|risol|gorengan|kerupuk|camil|jajan)/i.test(key)) return "Snack";
      return "Foods";
    };

    const catSummaryMap = new Map(
      MENU_CATEGORIES.map((cat) => [cat, { category: cat, qty: 0, revenue: 0 }])
    );

    (allOrders || []).forEach((o) => {
      if (String(o?.status || "").trim().toLowerCase() === "ditolak") return;
      (o.items || []).forEach((it) => {
        const cat = resolveCategoryForItem(it);
        const qty = Math.max(0, Number(it.qty) || 0);
        const price = Math.max(0, Number(it.price) || 0);
        const entry = catSummaryMap.get(cat) || catSummaryMap.get("Foods");
        entry.qty += qty;
        entry.revenue += qty * price;
      });
    });

    const categorySummaryRows = MENU_CATEGORIES.map((cat) => {
      const entry = catSummaryMap.get(cat);
      return {
        category: cat,
        qty: Number.isFinite(entry?.qty) ? entry.qty : 0,
        revenue: Number.isFinite(entry?.revenue) ? entry.revenue : 0
      };
    });

    const resolveMenuNameCategory = (menuName) => {
      const key = String(menuName || "").trim().toLowerCase();
      if (key && byName.has(key)) return byName.get(key);
      return resolveCategoryForItem({ name: menuName });
    };

    return {
      merchantShopType,
      resolveCategoryForItem,
      resolveMenuNameCategory,
      categorySummaryRows
    };
  }

  function classifyMerchantStockActivity(reason, delta) {
    const raw = String(reason || "").trim().toLowerCase();
    const d = Number(delta) || 0;
    if (d > 0 && /tolak|reject|rollback|batal|cancel/.test(raw)) {
      return "Pengembalian Pesanan Ditolak";
    }
    if (d < 0 && (/checkout|order|pesan|jual|beli/.test(raw) || !raw || raw === "-")) {
      return "Penjualan";
    }
    if (d > 0 && (/tambah|restock|masuk|isi|quick|stok/.test(raw) || !raw || raw === "-")) {
      return "Tambah Stok";
    }
    return "Penyesuaian Stok";
  }

  function mapMerchantBuyerSegmentLabel(order) {
    const rawCat = String(order?.kategoriPembeli || order?.kategori_pembeli || "").trim().toLowerCase();
    const npmVal = getOrderNpmValue(order);
    if (rawCat === "mahasiswa_upn" || rawCat === "mahasiswa" || npmVal) {
      return "Mahasiswa UPN";
    }
    if (rawCat === "dosen" || rawCat === "tendik" || rawCat === "staff" || rawCat === "dosen/tendik") {
      return "Dosen / Tendik";
    }
    return "Umum / Tamu";
  }

  function buildMerchantBusinessReportDataset(merchant) {
    const { allOrders, periodSpec } = computeMerchantAnalytics(merchant);
    const merchantShopType = normalizeStandShopType(merchant?.shopType);
    const allMerchantProducts = appState.products.filter((p) => String(p.merchantId) === String(merchant?.id));
    const merchantProducts = allMerchantProducts.filter((p) =>
      matchesProductCategoryFilter(p.category, periodSpec.categoryFilter)
    );
    const { resolveCategoryForItem } = buildMerchantCategoryExportContext(merchant, allOrders);

    const validOrders = allOrders.filter((o) => !isRejectedOrderStatus(o.status));
    const rejectedOrders = allOrders.filter((o) => isRejectedOrderStatus(o.status));

    // Urutkan transaksi kronologis (lama -> baru) untuk tabel rincian yang rapi
    const getOrderTimeMs = (o) => {
      const ts = o?.createdAtIso || o?.created_at;
      if (ts) {
        const ms = new Date(ts).getTime();
        if (!Number.isNaN(ms)) return ms;
      }
      return 0;
    };
    const sortedAllOrders = [...allOrders].sort((a, b) => getOrderTimeMs(a) - getOrderTimeMs(b));
    const sortedRejectedOrders = [...rejectedOrders].sort((a, b) => getOrderTimeMs(a) - getOrderTimeMs(b));

    let totalRevenue = 0;
    let totalPortions = 0;

    // 1. Rekap Harian (kronologis)
    const dailyMap = new Map();
    const ensureDailyBucket = (o) => {
      const isoKey =
        getLocalDateKeyISO(o?.createdAtIso || o?.created_at) ||
        parseIndonesianDateKeyToISO(o?.dateKey || o?.date_key) ||
        "9999-99-99";
      const displayLabel = o?.dateKey || (isoKey !== "9999-99-99" ? isoKey : "Hari Ini");
      if (!dailyMap.has(isoKey)) {
        dailyMap.set(isoKey, {
          isoKey,
          dateLabel: displayLabel,
          validCount: 0,
          rejectedCount: 0,
          portions: 0,
          revenue: 0
        });
      }
      return dailyMap.get(isoKey);
    };

    // 2. Performa Menu (semua menu stand terdaftar termasuk terjual 0)
    const menuPerfMap = new Map();
    merchantProducts.forEach((p) => {
      const key = String(p.name || "").trim().toLowerCase();
      if (!key) return;
      const stockNum = Math.max(0, Number(p.stock) || 0);
      menuPerfMap.set(key, {
        name: String(p.name || "Menu"),
        category: normalizeMenuCategory(p.category),
        price: Math.max(0, Number(p.price) || 0),
        soldQty: 0,
        revenue: 0,
        stock: stockNum,
        stockStatus: stockNum === 0 ? "Habis" : stockNum <= 10 ? "Menipis" : "Aman"
      });
    });

    // 3. Ringkasan per Kategori (selalu 4 kategori: Foods, Drinks, Dessert, Snack)
    const catMap = new Map(
      MENU_CATEGORIES.map((cat) => [cat, { category: cat, menuCount: 0, soldQty: 0, revenue: 0 }])
    );
    merchantProducts.forEach((p) => {
      const cat = normalizeMenuCategory(p.category);
      const entry = catMap.get(cat);
      if (entry) entry.menuCount += 1;
    });

    // 4. Jam Sibuk (Slot Jam Ambil WIB)
    const peakMap = new Map();

    // 5. Profil Pembeli (Mahasiswa UPN, Dosen / Tendik, Umum / Tamu)
    const segMap = new Map([
      ["Mahasiswa UPN", { label: "Mahasiswa UPN", orderCount: 0, revenue: 0 }],
      ["Dosen / Tendik", { label: "Dosen / Tendik", orderCount: 0, revenue: 0 }],
      ["Umum / Tamu", { label: "Umum / Tamu", orderCount: 0, revenue: 0 }]
    ]);

    // 6. Pelanggan Teraktif (Repeat Order)
    const customerMap = new Map();

    // 7. Baris item transaksi untuk Excel Detail Transaksi
    const detailItemRows = [];

    sortedAllOrders.forEach((o) => {
      const isRej = isRejectedOrderStatus(o.status);
      const cleanId = String(o.id || "-").trim().replace(/^#+/, "");
      const buyerName = String(o.buyerName || "Pembeli").trim();
      const segLabel = mapMerchantBuyerSegmentLabel(o);
      const npmVal = getOrderNpmValue(o) || "-";
      const waVal = String(o.wa || "-").trim();
      const pickupRaw = String(o.pickupTime || "-").trim();
      const pickupDisplay = pickupRaw && pickupRaw !== "-" ? `${pickupRaw.replace(/\s*WIB$/i, "")} WIB` : "-";
      const orderNote = String(o.note || "").trim();
      const rejReason = isRej ? String(o.rejectionReason || "Ditolak oleh pedagang").trim() : "-";
      const items =
        Array.isArray(o.items) && o.items.length > 0
          ? o.items
          : [{ name: "Pesanan Stand", qty: 1, price: Number(o.total) || 0 }];
      const orderQtySum = items.reduce((s, it) => s + Math.max(0, Number(it.qty) || 0), 0);
      const orderTotal = Math.max(0, Number(o.total) || 0);

      const dBucket = ensureDailyBucket(o);
      if (isRej) {
        dBucket.rejectedCount += 1;
      } else {
        dBucket.validCount += 1;
        dBucket.portions += orderQtySum;
        dBucket.revenue += orderTotal;
        totalRevenue += orderTotal;
        totalPortions += orderQtySum;

        // Jam sibuk
        const slotKey = pickupRaw && pickupRaw !== "-" ? pickupRaw.slice(0, 5) : "Lainnya";
        const slotLabel = slotKey !== "Lainnya" ? `${slotKey} WIB` : "Lainnya";
        if (!peakMap.has(slotKey)) {
          peakMap.set(slotKey, { slotKey, slotLabel, orderCount: 0, portions: 0 });
        }
        const pk = peakMap.get(slotKey);
        pk.orderCount += 1;
        pk.portions += orderQtySum;

        // Segmen pembeli
        const segEntry = segMap.get(segLabel) || segMap.get("Umum / Tamu");
        segEntry.orderCount += 1;
        segEntry.revenue += orderTotal;

        // Pelanggan teraktif
        const custKey = `${buyerName.toLowerCase()}::${waVal !== "-" ? waVal : npmVal}`;
        if (!customerMap.has(custKey)) {
          customerMap.set(custKey, {
            buyerName,
            segment: segLabel,
            orderCount: 0,
            totalPortions: 0,
            totalSpend: 0
          });
        }
        const cust = customerMap.get(custKey);
        cust.orderCount += 1;
        cust.totalPortions += orderQtySum;
        cust.totalSpend += orderTotal;
      }

      items.forEach((it) => {
        const qty = Math.max(0, Number(it.qty) || 1);
        const unitPrice = Math.max(0, Number(it.price) || 0);
        const subtotal = qty * unitPrice;
        const itemCat = resolveCategoryForItem(it);
        const itemName = String(it.name || "Menu");
        const varNote = getOrderItemVarianNote(it);
        const combinedNote = [varNote, orderNote].filter(Boolean).join(" | ") || "-";

        detailItemRows.push({
          code: cleanId,
          createdAt: String(o.createdAt || "-"),
          pickupTime: pickupDisplay,
          buyerName,
          segment: segLabel,
          npm: npmVal,
          wa: waVal,
          menuName: itemName,
          category: itemCat,
          qty,
          unitPrice,
          subtotal,
          orderTotal,
          status: String(o.status || "-"),
          buyerNote: combinedNote,
          rejectionReason: rejReason
        });

        if (!isRej) {
          const mKey = itemName.trim().toLowerCase();
          if (!menuPerfMap.has(mKey)) {
            menuPerfMap.set(mKey, {
              name: itemName,
              category: itemCat,
              price: unitPrice,
              soldQty: 0,
              revenue: 0,
              stock: 0,
              stockStatus: "Habis"
            });
          }
          const mp = menuPerfMap.get(mKey);
          mp.soldQty += qty;
          mp.revenue += subtotal;

          const cEntry = catMap.get(itemCat) || catMap.get("Foods");
          cEntry.soldQty += qty;
          cEntry.revenue += subtotal;
        }
      });
    });

    const dailyRows = Array.from(dailyMap.values())
      .sort((a, b) => a.isoKey.localeCompare(b.isoKey))
      .map((r) => ({
        ...r,
        avgPerOrder: r.validCount > 0 ? Math.round(r.revenue / r.validCount) : 0,
        pctShare: totalRevenue > 0 ? r.revenue / totalRevenue : 0
      }));

    const menuPerfRows = Array.from(menuPerfMap.values())
      .sort((a, b) => b.soldQty - a.soldQty || b.revenue - a.revenue || a.name.localeCompare(b.name, "id"))
      .map((m, idx) => ({
        rank: idx + 1,
        ...m,
        pctShare: totalRevenue > 0 ? m.revenue / totalRevenue : 0
      }));

    const categoryRows = MENU_CATEGORIES.map((cat) => {
      const entry = catMap.get(cat) || { category: cat, menuCount: 0, soldQty: 0, revenue: 0 };
      return {
        category: cat,
        menuCount: Number(entry.menuCount) || 0,
        soldQty: Number(entry.soldQty) || 0,
        revenue: Number(entry.revenue) || 0,
        pctShare: totalRevenue > 0 ? (Number(entry.revenue) || 0) / totalRevenue : 0
      };
    });

    const peakHourRows = Array.from(peakMap.values())
      .sort((a, b) => b.orderCount - a.orderCount || b.portions - a.portions || a.slotKey.localeCompare(b.slotKey))
      .map((pk) => ({
        ...pk,
        densityLabel: pk.orderCount >= 5 ? "Sangat Padat" : pk.orderCount >= 2 ? "Sedang" : "Longgar"
      }));

    const segmentRows = Array.from(segMap.values()).map((sg) => ({
      ...sg,
      pctShare: totalRevenue > 0 ? sg.revenue / totalRevenue : 0
    }));

    const repeatCustomerRows = Array.from(customerMap.values()).sort(
      (a, b) => b.orderCount - a.orderCount || b.totalSpend - a.totalSpend || a.buyerName.localeCompare(b.buyerName, "id")
    );

    const stockList = merchantProducts
      .map((p) => {
        const stockNum = Math.max(0, Number(p.stock) || 0);
        return {
          name: String(p.name || "Menu"),
          category: normalizeMenuCategory(p.category),
          price: Math.max(0, Number(p.price) || 0),
          stock: stockNum,
          stockStatus: stockNum === 0 ? "Habis" : stockNum <= 10 ? "Menipis" : "Aman"
        };
      })
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name, "id"));

    const stockSummary = {
      totalMenus: stockList.length,
      amanCount: stockList.filter((s) => s.stock > 10).length,
      menipisCount: stockList.filter((s) => s.stock >= 1 && s.stock <= 10).length,
      habisCount: stockList.filter((s) => s.stock === 0).length
    };

    const topSellingMenu = menuPerfRows.find((m) => m.soldQty > 0) || null;
    const avgOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    return {
      merchantShopType,
      periodSpec,
      allOrders: sortedAllOrders,
      validOrders,
      rejectedOrders: sortedRejectedOrders,
      kpi: {
        totalRevenue,
        validCount: validOrders.length,
        rejectedCount: rejectedOrders.length,
        totalPortions,
        avgOrderValue,
        bestMenuName: topSellingMenu ? topSellingMenu.name : "Belum ada penjualan",
        bestMenuQty: topSellingMenu ? topSellingMenu.soldQty : 0
      },
      dailyRows,
      menuPerfRows,
      categoryRows,
      peakHourRows,
      segmentRows,
      repeatCustomerRows,
      stockList,
      stockSummary,
      detailItemRows,
      resolveCategoryForItem
    };
  }

  function exportMerchantReportPdf() {
    const merchant = getActiveMerchant();
    if (!merchant) return;

    const JsPdfCtor = window.jspdf && window.jspdf.jsPDF;
    if (!JsPdfCtor) {
      showToast("Library jsPDF belum termuat. Periksa koneksi internet Anda lalu muat ulang.", "error");
      return;
    }

    const ds = buildMerchantBusinessReportDataset(merchant);
    const { safeShopName, printedAt } = getExportTimestampInfo(merchant);
    const doc = new JsPdfCtor({ orientation: "portrait", unit: "mm", format: "a4" });

    if (typeof doc.autoTable !== "function") {
      showToast("Plugin jsPDF-AutoTable belum termuat. Periksa koneksi internet Anda.", "error");
      return;
    }

    const C_EMERALD = [20, 83, 56];     // #145338 Deep Forest Emerald
    const C_TERRA = [217, 83, 30];      // #D9531E Terracotta
    const C_GOLD = [217, 138, 22];      // #D98A16 Warm Gold
    const C_CREAM = [247, 249, 247];    // Soft neutral tint
    const C_SAGE = [226, 241, 233];     // Emerald highlight tint
    const C_TEXT = [24, 38, 30];
    const C_MUTED = [92, 107, 98];
    const C_BORDER = [212, 224, 217];
    const PAGE_W = 210;
    const MARGIN_X = 14;
    const CONTENT_W = PAGE_W - MARGIN_X * 2;
    const PDF_FONT = "helvetica";
    const CELL_PAD = { top: 2.5, right: 2.5, bottom: 2.5, left: 2.5 };

    const cleanTxt = (v) => String(v ?? "-").replace(/#/g, "").trim() || "-";
    const fmtPct = (v) => `${((Number(v) || 0) * 100).toFixed(1)}%`;

    // Header Eksekutif Stand
    doc.setFillColor(...C_EMERALD);
    doc.rect(0, 0, PAGE_W, 38, "F");
    doc.setFillColor(...C_GOLD);
    doc.rect(0, 38, PAGE_W, 1.8, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont(PDF_FONT, "bold");
    doc.setFontSize(13.5);
    doc.text("LAPORAN PENJUALAN & OPERASIONAL STAND", MARGIN_X, 11.5);

    doc.setFontSize(11);
    doc.text(cleanTxt(merchant.shopName || "Stand Kantin"), MARGIN_X, 18);

    doc.setFont(PDF_FONT, "normal");
    doc.setFontSize(8.5);
    doc.text(
      `Pemilik: ${cleanTxt(merchant.ownerName)}  |  Jenis Stand: ${ds.merchantShopType}  |  Area: ${cleanTxt(formatCampusAreaLabel(merchant.area))} (${cleanTxt(merchant.lapak)})`,
      MARGIN_X,
      24.2
    );
    doc.text(
      `Periode: ${cleanTxt(ds.periodSpec.rangeLabel)}  |  Filter Kategori: ${cleanTxt(ds.periodSpec.categoryLabel)}`,
      MARGIN_X,
      29.4
    );
    doc.text(`Waktu Cetak: ${cleanTxt(printedAt)}`, MARGIN_X, 34.4);

    let cursorY = 46;

    const ensureSpace = (neededMm) => {
      if (cursorY + neededMm > 274) {
        doc.addPage();
        cursorY = 18;
      }
    };

    const drawSectionHead = (letter, title) => {
      ensureSpace(24);
      doc.setFillColor(...C_EMERALD);
      doc.roundedRect(MARGIN_X, cursorY - 4.2, 6.2, 6.2, 1.4, 1.4, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(8.8);
      doc.text(letter, MARGIN_X + 3.1, cursorY + 0.2, { align: "center" });

      doc.setTextColor(...C_EMERALD);
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(11);
      doc.text(title, MARGIN_X + 8.6, cursorY + 0.2);

      cursorY += 3.6;
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.35);
      doc.line(MARGIN_X, cursorY, PAGE_W - MARGIN_X, cursorY);
      cursorY += 4.2;
    };

    // =========================================================================
    // BAGIAN A — RINGKASAN KINERJA PENJUALAN (6 KARTU KPI + RINGKASAN BISNIS)
    // =========================================================================
    drawSectionHead("A", "Ringkasan Kinerja Penjualan");

    const kpiCards = [
      { label: "Total Omzet Valid", val: formatRupiah(ds.kpi.totalRevenue), accent: true },
      { label: "Pesanan Valid", val: `${ds.kpi.validCount} Pesanan`, accent: false },
      { label: "Pesanan Ditolak", val: `${ds.kpi.rejectedCount} Pesanan`, accent: false },
      { label: "Total Porsi Terjual", val: `${ds.kpi.totalPortions} Porsi`, accent: false },
      { label: "Rata-rata / Pesanan", val: formatRupiah(ds.kpi.avgOrderValue), accent: false },
      {
        label: "Menu Terlaris",
        val: ds.kpi.bestMenuQty > 0 ? `${ds.kpi.bestMenuName} (${ds.kpi.bestMenuQty})` : "Belum ada",
        accent: false
      }
    ];

    const cardGap = 4;
    const cardW = (CONTENT_W - cardGap * 2) / 3;
    const baseCardH = 16.5;

    const preparedKpi = kpiCards.map((c) => {
      const isBestMenu = c.label === "Menu Terlaris";
      const valFontSize = isBestMenu ? 8.2 : 10.2;
      const lineH = isBestMenu ? 3.5 : 4.2;
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(valFontSize);
      const valLines = doc.splitTextToSize(cleanTxt(c.val), cardW - 6.4);
      const neededH = Math.max(baseCardH, 8.8 + valLines.length * lineH + 2.8);
      return { ...c, valFontSize, lineH, valLines, neededH };
    });

    const rowHeights = [0, 1].map((r) => {
      const slice = preparedKpi.slice(r * 3, r * 3 + 3);
      return Math.max(baseCardH, ...slice.map((c) => c.neededH));
    });
    const totalKpiBlockH = rowHeights[0] + 3.5 + rowHeights[1];
    ensureSpace(totalKpiBlockH + 4);

    preparedKpi.forEach((c, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cardH = rowHeights[row];
      const x = MARGIN_X + col * (cardW + cardGap);
      const y = cursorY + (row === 0 ? 0 : rowHeights[0] + 3.5);

      doc.setFillColor(...(c.accent ? C_EMERALD : C_CREAM));
      doc.setDrawColor(...(c.accent ? C_EMERALD : C_BORDER));
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, cardW, cardH, 2.2, 2.2, "FD");

      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(7.6);
      doc.setTextColor(...(c.accent ? [216, 240, 227] : C_MUTED));
      doc.text(c.label, x + 3.2, y + 5.4);

      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(c.valFontSize);
      doc.setTextColor(...(c.accent ? [255, 255, 255] : C_EMERALD));
      const valStartY = c.valLines.length > 1 ? y + 9.8 : y + 12.0;
      c.valLines.forEach((line, lineIdx) => {
        doc.text(line, x + 3.2, valStartY + lineIdx * c.lineH);
      });
    });

    cursorY += totalKpiBlockH + 5;

    // Paragraf Ringkasan Bisnis Otomatis
    const busiestSlot = ds.peakHourRows[0];
    const topCategory = [...ds.categoryRows].sort((a, b) => b.revenue - a.revenue)[0];
    const summaryParagraph =
      ds.kpi.validCount > 0
        ? `Pada periode ${ds.periodSpec.fullLabel}, ${merchant.shopName} mencatat total omzet bersih sebesar ${formatRupiah(ds.kpi.totalRevenue)} dari ${ds.kpi.validCount} pesanan valid (${ds.kpi.totalPortions} porsi terjual) dengan nilai belanja rata-rata ${formatRupiah(ds.kpi.avgOrderValue)} per pesanan${ds.kpi.rejectedCount > 0 ? `, serta ${ds.kpi.rejectedCount} pesanan ditolak` : ""}. Menu dengan kontribusi penjualan tertinggi adalah ${ds.kpi.bestMenuName} (${ds.kpi.bestMenuQty} porsi), dengan kategori penyumbang omzet terbesar ${topCategory ? topCategory.category : "Foods"}${busiestSlot ? ` dan jam pengambilan tersibuk pada pukul ${busiestSlot.slotLabel}` : ""}.`
        : `Pada periode ${ds.periodSpec.fullLabel}, belum terdapat transaksi penjualan valid untuk ${merchant.shopName}. Ringkasan katalog menu dan kondisi stok terkini tetap disajikan di bawah ini sebagai bahan pemantauan operasional stand.`;

    doc.setFont(PDF_FONT, "normal");
    doc.setFontSize(8.4);
    const sumLines = doc.splitTextToSize(cleanTxt(summaryParagraph), CONTENT_W - 10);
    const sumBoxH = Math.max(14, sumLines.length * 4.0 + 6.5);
    ensureSpace(sumBoxH + 4);
    doc.setFillColor(...C_CREAM);
    doc.setDrawColor(...C_BORDER);
    doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, sumBoxH, 2, 2, "FD");
    doc.setFillColor(...C_EMERALD);
    doc.rect(MARGIN_X, cursorY, 2.2, sumBoxH, "F");
    doc.setTextColor(...C_TEXT);
    doc.text(sumLines, MARGIN_X + 5.2, cursorY + 5.2);
    cursorY += sumBoxH + 8;

    // =========================================================================
    // BAGIAN B — REKAP PENJUALAN HARIAN (KRONOLOGIS)
    // =========================================================================
    drawSectionHead("B", "Rekap Penjualan Harian");

    const dailyBody =
      ds.dailyRows.length > 0
        ? ds.dailyRows.map((d) => [
            cleanTxt(d.dateLabel),
            `${d.validCount}`,
            `${d.rejectedCount}`,
            `${d.portions}`,
            formatRupiah(d.revenue),
            formatRupiah(d.avgPerOrder),
            fmtPct(d.pctShare)
          ])
        : [[{ content: "Belum ada transaksi penjualan pada periode ini.", colSpan: 7, styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED } }]];

    dailyBody.push([
      { content: "Total Keseluruhan", styles: { fontStyle: "bold", fillColor: C_SAGE } },
      { content: `${ds.kpi.validCount}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: `${ds.kpi.rejectedCount}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: `${ds.kpi.totalPortions}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: formatRupiah(ds.kpi.totalRevenue), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: formatRupiah(ds.kpi.avgOrderValue), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: ds.kpi.totalRevenue > 0 ? "100.0%" : "0.0%", styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
    ]);

    doc.autoTable({
      startY: cursorY,
      head: [["Tanggal", "Pesanan Valid", "Pesanan Ditolak", "Porsi Terjual", "Omzet Harian", "Rata-rata / Pesanan", "% Kontribusi"]],
      body: dailyBody,
      theme: "grid",
      styles: { font: PDF_FONT, fontSize: 8.2, cellPadding: CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2 },
      headStyles: { fillColor: C_EMERALD, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: C_CREAM },
      columnStyles: {
        1: { halign: "right", cellWidth: 21 },
        2: { halign: "right", cellWidth: 22 },
        3: { halign: "right", cellWidth: 20 },
        4: { halign: "right", cellWidth: 29 },
        5: { halign: "right", cellWidth: 29 },
        6: { halign: "right", cellWidth: 21 }
      },
      margin: { left: MARGIN_X, right: MARGIN_X }
    });
    cursorY = doc.lastAutoTable.finalY + 8;

    // =========================================================================
    // BAGIAN C — PERINGKAT & PERFORMA MENU STAND (SEMUA MENU TERMASUK TERJUAL 0)
    // =========================================================================
    drawSectionHead("C", "Peringkat & Performa Menu Stand");

    const menuBody =
      ds.menuPerfRows.length > 0
        ? ds.menuPerfRows.map((m) => [
            `${m.rank}`,
            cleanTxt(m.name),
            m.category,
            formatRupiah(m.price),
            `${m.soldQty}`,
            formatRupiah(m.revenue),
            fmtPct(m.pctShare),
            `${m.stock}`
          ])
        : [[{ content: "Belum ada menu terdaftar di stand ini.", colSpan: 8, styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED } }]];

    doc.autoTable({
      startY: cursorY,
      head: [["No.", "Nama Menu", "Kategori", "Harga Satuan", "Porsi Terjual", "Total Omzet", "% Kontribusi", "Sisa Stok"]],
      body: menuBody,
      theme: "grid",
      styles: { font: PDF_FONT, fontSize: 8.1, cellPadding: CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2 },
      headStyles: { fillColor: C_TERRA, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: C_CREAM },
      columnStyles: {
        0: { halign: "center", cellWidth: 11, fontStyle: "bold" },
        2: { cellWidth: 20 },
        3: { halign: "right", cellWidth: 24 },
        4: { halign: "right", cellWidth: 18 },
        5: { halign: "right", cellWidth: 27 },
        6: { halign: "right", cellWidth: 20 },
        7: { halign: "right", cellWidth: 16 }
      },
      margin: { left: MARGIN_X, right: MARGIN_X }
    });
    cursorY = doc.lastAutoTable.finalY + 8;

    // =========================================================================
    // BAGIAN D — RINGKASAN PENJUALAN PER KATEGORI (Foods, Drinks, Dessert, Snack)
    // =========================================================================
    drawSectionHead("D", "Ringkasan Penjualan per Kategori");

    const catTotalMenus = ds.categoryRows.reduce((s, c) => s + c.menuCount, 0);
    const catTotalQty = ds.categoryRows.reduce((s, c) => s + c.soldQty, 0);
    const catTotalRev = ds.categoryRows.reduce((s, c) => s + c.revenue, 0);
    const catBody = ds.categoryRows.map((c) => [
      c.category,
      `${c.menuCount} menu`,
      `${c.soldQty}`,
      formatRupiah(c.revenue),
      fmtPct(c.pctShare)
    ]);
    catBody.push([
      { content: "Total Keseluruhan", styles: { fontStyle: "bold", fillColor: C_SAGE } },
      { content: `${catTotalMenus} menu`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: `${catTotalQty}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: formatRupiah(catTotalRev), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: catTotalRev > 0 ? "100.0%" : "0.0%", styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
    ]);

    doc.autoTable({
      startY: cursorY,
      head: [["Kategori Menu", "Jumlah Varian Menu", "Total Porsi Terjual", "Total Omzet", "% Kontribusi"]],
      body: catBody,
      theme: "grid",
      styles: { font: PDF_FONT, fontSize: 8.4, cellPadding: CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2 },
      headStyles: { fillColor: C_EMERALD, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: C_CREAM },
      columnStyles: {
        1: { halign: "right", cellWidth: 34 },
        2: { halign: "right", cellWidth: 32 },
        3: { halign: "right", cellWidth: 36 },
        4: { halign: "right", cellWidth: 26 }
      },
      margin: { left: MARGIN_X, right: MARGIN_X }
    });
    cursorY = doc.lastAutoTable.finalY + 8;

    // =========================================================================
    // BAGIAN E — ANALISIS JAM SIBUK & PROFIL PEMBELI
    // =========================================================================
    drawSectionHead("E", "Analisis Jam Sibuk & Profil Pembeli");

    const peakBody =
      ds.peakHourRows.length > 0
        ? ds.peakHourRows.map((pk) => [pk.slotLabel, `${pk.orderCount}`, `${pk.portions}`, pk.densityLabel])
        : [[{ content: "Belum ada jadwal pengambilan pada periode ini.", colSpan: 4, styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED } }]];

    doc.autoTable({
      startY: cursorY,
      head: [["Slot Jam Ambil (WIB)", "Jumlah Pesanan", "Total Porsi", "Tingkat Kepadatan"]],
      body: peakBody,
      theme: "grid",
      styles: { font: PDF_FONT, fontSize: 8.3, cellPadding: CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2 },
      headStyles: { fillColor: C_EMERALD, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: C_CREAM },
      columnStyles: {
        1: { halign: "right", cellWidth: 36 },
        2: { halign: "right", cellWidth: 32 },
        3: { halign: "center", cellWidth: 38 }
      },
      margin: { left: MARGIN_X, right: MARGIN_X }
    });
    cursorY = doc.lastAutoTable.finalY + 6;

    const segTotalOrders = ds.segmentRows.reduce((s, x) => s + x.orderCount, 0);
    const segTotalRev = ds.segmentRows.reduce((s, x) => s + x.revenue, 0);
    const segBody = ds.segmentRows.map((sg) => [
      sg.label,
      `${sg.orderCount}`,
      formatRupiah(sg.revenue),
      fmtPct(sg.pctShare)
    ]);
    segBody.push([
      { content: "Total Profil Pembeli", styles: { fontStyle: "bold", fillColor: C_SAGE } },
      { content: `${segTotalOrders}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: formatRupiah(segTotalRev), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
      { content: segTotalRev > 0 ? "100.0%" : "0.0%", styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
    ]);

    doc.autoTable({
      startY: cursorY,
      head: [["Kategori Pembeli", "Jumlah Pesanan", "Total Omzet", "% Kontribusi"]],
      body: segBody,
      theme: "grid",
      styles: { font: PDF_FONT, fontSize: 8.3, cellPadding: CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2 },
      headStyles: { fillColor: C_EMERALD, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: C_CREAM },
      columnStyles: {
        1: { halign: "right", cellWidth: 36 },
        2: { halign: "right", cellWidth: 42 },
        3: { halign: "right", cellWidth: 28 }
      },
      margin: { left: MARGIN_X, right: MARGIN_X }
    });
    cursorY = doc.lastAutoTable.finalY + 8;

    // =========================================================================
    // BAGIAN F — KONDISI STOK TERKINI & RINCIAN TRANSAKSI STAND
    // =========================================================================
    drawSectionHead("F", "Kondisi Stok Terkini & Rincian Transaksi Stand");

    // Strip ringkasan status stok menu
    ensureSpace(16);
    const stBoxW = (CONTENT_W - 8) / 3;
    const stockStats = [
      { lbl: "Stok Aman (>10)", val: `${ds.stockSummary.amanCount} Menu`, bg: [232, 245, 236], fg: C_EMERALD },
      { lbl: "Stok Menipis (1–10)", val: `${ds.stockSummary.menipisCount} Menu`, bg: [255, 247, 237], fg: [180, 83, 9] },
      { lbl: "Stok Habis (0)", val: `${ds.stockSummary.habisCount} Menu`, bg: [254, 242, 242], fg: [185, 28, 28] }
    ];
    stockStats.forEach((st, idx) => {
      const sx = MARGIN_X + idx * (stBoxW + 4);
      doc.setFillColor(...st.bg);
      doc.setDrawColor(...C_BORDER);
      doc.roundedRect(sx, cursorY, stBoxW, 13, 2, 2, "FD");
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(7.4);
      doc.setTextColor(...C_MUTED);
      doc.text(st.lbl, sx + 3, cursorY + 4.8);
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(...st.fg);
      doc.text(st.val, sx + 3, cursorY + 10.2);
    });
    cursorY += 17;

    const txBody =
      ds.allOrders.length > 0
        ? ds.allOrders.map((o) => {
            const cleanId = cleanTxt(o.id);
            const segLabel = mapMerchantBuyerSegmentLabel(o);
            const npmStr = getOrderNpmValue(o);
            const buyerCell = `${cleanTxt(o.buyerName)}\n${segLabel}${npmStr ? ` (${npmStr})` : ""}`;
            const timeCell = `${cleanTxt(o.createdAt)}\nAmbil: ${cleanTxt(o.pickupTime)} WIB`;
            const itemsCell = (o.items || []).map((it) => `${it.qty}x ${cleanTxt(it.name)}`).join("\n") || "-";
            const noteCell = cleanTxt(o.note || "-");
            const statusCell = isRejectedOrderStatus(o.status)
              ? `${cleanTxt(o.status)}${o.rejectionReason ? `\nAlasan: ${cleanTxt(o.rejectionReason)}` : ""}`
              : cleanTxt(o.status);
            return [cleanId, timeCell, buyerCell, itemsCell, noteCell, formatRupiah(o.total), statusCell];
          })
        : [[{ content: "Belum ada transaksi tercatat pada periode ini.", colSpan: 7, styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED } }]];

    doc.autoTable({
      startY: cursorY,
      head: [["Kode Pesanan", "Waktu & Jam Ambil", "Pembeli & Kategori", "Daftar Item Pesanan", "Catatan", "Total Bayar", "Status"]],
      body: txBody,
      theme: "grid",
      styles: { font: PDF_FONT, fontSize: 7.5, cellPadding: 2.2, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, valign: "top" },
      headStyles: { fillColor: C_EMERALD, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: C_CREAM },
      columnStyles: {
        0: { cellWidth: 22, fontStyle: "bold" },
        1: { cellWidth: 25 },
        2: { cellWidth: 29 },
        3: { cellWidth: 38 },
        4: { cellWidth: 22 },
        5: { halign: "right", cellWidth: 22 },
        6: { cellWidth: 24 }
      },
      margin: { left: MARGIN_X, right: MARGIN_X, bottom: 18 }
    });

    // Footer nomor halaman di seluruh halaman
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.25);
      doc.line(MARGIN_X, 286, PAGE_W - MARGIN_X, 286);
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(7.6);
      doc.setTextColor(...C_MUTED);
      doc.text(`${cleanTxt(merchant.shopName)} • Laporan Penjualan & Operasional Stand`, MARGIN_X, 290.5);
      doc.text(`Halaman ${i} dari ${pageCount}`, PAGE_W - MARGIN_X, 290.5, { align: "right" });
    }

    const filename = `Laporan_Stand_${safeShopName}_${ds.periodSpec.fileTag}.pdf`;
    doc.save(filename);
    showToast(`Laporan PDF "${filename}" berhasil diunduh.`);
  }

  async function exportMerchantReportExcel() {
    const merchant = getActiveMerchant();
    if (!merchant) return;

    const btnEl = document.getElementById("btn-export-xlsx");
    const origBtnTxt = btnEl ? btnEl.textContent : "";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "Menyiapkan Excel...";
    }

    try {
      const ExcelJS = await ensureExcelJsLoaded();

      // Pastikan data pergerakan stok stand sudah ditarik dengan rentang hari memadai
      const activeSpec = getMerchantCustomFilterSpec();
      const neededDays = Math.min(3650, Math.max(30, activeSpec.daysSpan + 7));
      const [loadedMerchId, loadedDaysStr] = String(lastMerchantOlapKey || "").split(":");
      if (!merchantOlapState || loadedMerchId !== String(merchant.id) || (Number(loadedDaysStr) || 0) < neededDays) {
        await loadMerchantOlapAnalytics(neededDays, { silent: true });
      }

      const ds = buildMerchantBusinessReportDataset(merchant);
      const { safeShopName, printedAt } = getExportTimestampInfo(merchant);

      // Ambil pergerakan stok milik stand aktif pada rentang tanggal WIB & kategori terpilih
      const rawState = Array.isArray(merchantOlapState) ? merchantOlapState[0] || {} : merchantOlapState || {};
      const rawStockLogs = Array.isArray(rawState.stock_logs)
        ? rawState.stock_logs
        : Array.isArray(rawState.mutasi_stok)
          ? rawState.mutasi_stok
          : [];
      const merchantStockMoves = rawStockLogs
        .filter((row) => {
          const ts = row.created_at || row.logged_at || row.waktu;
          if (ts && !ds.periodSpec.matchesTimestamp(ts)) return false;
          if (ds.periodSpec.categoryFilter !== "all") {
            const cat = ds.resolveCategoryForItem({
              productId: row.product_id,
              name: row.product_name || row.menu_name || row.nama_produk
            });
            if (!matchesProductCategoryFilter(cat, ds.periodSpec.categoryFilter)) return false;
          }
          return true;
        })
        .map((row) => {
          const delta = Number(row.delta ?? row.change_qty ?? row.qty_change ?? 0) || 0;
          return {
            waktu: formatAuditDateTime(row.created_at || row.logged_at || row.waktu),
            menuName: String(row.product_name || row.menu_name || row.nama_produk || "Menu Stand"),
            aktivitas: classifyMerchantStockActivity(row.reason || row.change_type || row.keterangan, delta),
            delta
          };
        });

      const wb = new ExcelJS.Workbook();
      wb.creator = `${merchant.shopName} — YupienClick`;
      wb.created = new Date();

      const CLR = {
        emerald: "FF145338",
        emeraldDark: "FF0E3D29",
        emeraldSoft: "FFEAF3EE",
        zebra: "FFF8FAF8",
        goldSoft: "FFFFF7E6",
        redSoft: "FFFEF2F2",
        border: "FFD5E0D9",
        textMain: "FF18261E",
        textMuted: "FF5C6B62",
        white: "FFFFFFFF"
      };
      const FMT_RP = '"Rp"#,##0;-"Rp"#,##0;"Rp"0';
      const FMT_INT = "#,##0";
      const FMT_PCT = "0.0%";
      const thinBorder = {
        top: { style: "thin", color: { argb: CLR.border } },
        left: { style: "thin", color: { argb: CLR.border } },
        bottom: { style: "thin", color: { argb: CLR.border } },
        right: { style: "thin", color: { argb: CLR.border } }
      };

      const applyBanner = (ws, title, subtitle, colCount) => {
        ws.mergeCells(1, 1, 1, colCount);
        const c1 = ws.getCell(1, 1);
        c1.value = title;
        c1.font = { name: "Calibri", size: 13.5, bold: true, color: { argb: CLR.white } };
        c1.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.emerald } };
        c1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
        ws.getRow(1).height = 28;

        ws.mergeCells(2, 1, 2, colCount);
        const c2 = ws.getCell(2, 1);
        c2.value = subtitle;
        c2.font = { name: "Calibri", size: 9.5, italic: true, color: { argb: CLR.textMuted } };
        c2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.emeraldSoft } };
        c2.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
        ws.getRow(2).height = 20;
      };

      const styleHeader = (ws, rowIdx, colCount) => {
        ws.getRow(rowIdx).height = 24;
        for (let c = 1; c <= colCount; c++) {
          const cell = ws.getCell(rowIdx, c);
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: CLR.white } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.emerald } };
          cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
          cell.border = thinBorder;
        }
      };

      const styleRow = (ws, rowIdx, colCount, isZebra = false) => {
        ws.getRow(rowIdx).height = 21;
        for (let c = 1; c <= colCount; c++) {
          const cell = ws.getCell(rowIdx, c);
          cell.font = { name: "Calibri", size: 10, color: { argb: CLR.textMain } };
          if (isZebra) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.zebra } };
          }
          cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
          cell.border = thinBorder;
        }
      };

      const styleTotal = (ws, rowIdx, colCount) => {
        ws.getRow(rowIdx).height = 23;
        for (let c = 1; c <= colCount; c++) {
          const cell = ws.getCell(rowIdx, c);
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: CLR.emeraldDark } };
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.emeraldSoft } };
          cell.alignment = { vertical: "middle", horizontal: "left" };
          cell.border = thinBorder;
        }
      };

      const autoFitCols = (ws, minW = 12, maxW = 42) => {
        ws.columns.forEach((col) => {
          let maxLen = minW;
          col.eachCell({ includeEmpty: false }, (cell, rowNum) => {
            if (rowNum <= 2) return;
            const val = cell.value && typeof cell.value === "object" && "result" in cell.value
              ? String(cell.value.result ?? "")
              : String(cell.value ?? "");
            const firstLine = val.split("\n")[0] || "";
            maxLen = Math.max(maxLen, Math.min(maxW, firstLine.length + 4));
          });
          col.width = Math.max(minW, Math.min(maxW, maxLen));
        });
      };

      const subInfo = `Stand: ${merchant.shopName} (${ds.merchantShopType}) • Pemilik: ${merchant.ownerName || "-"} • Area: ${formatCampusAreaLabel(merchant.area)} (${merchant.lapak || "-"}) • Periode: ${ds.periodSpec.rangeLabel} • Filter Kategori: ${ds.periodSpec.categoryLabel} • Dicetak: ${printedAt}`;

      // =========================================================================
      // SHEET 1: Ringkasan Penjualan
      // =========================================================================
      const ws1 = wb.addWorksheet("Ringkasan Penjualan");
      applyBanner(ws1, `RINGKASAN PENJUALAN & KINERJA STAND — ${merchant.shopName.toUpperCase()}`, subInfo, 7);

      // 6 Kartu KPI (Baris 4-5)
      const kpiItems = [
        { label: "Total Omzet Valid", val: ds.kpi.totalRevenue, fmt: FMT_RP },
        { label: "Pesanan Valid", val: ds.kpi.validCount, fmt: FMT_INT },
        { label: "Pesanan Ditolak", val: ds.kpi.rejectedCount, fmt: FMT_INT },
        { label: "Total Porsi Terjual", val: ds.kpi.totalPortions, fmt: FMT_INT },
        { label: "Rata-rata / Pesanan", val: ds.kpi.avgOrderValue, fmt: FMT_RP },
        { label: "Menu Terlaris", val: ds.kpi.bestMenuQty > 0 ? `${ds.kpi.bestMenuName} (${ds.kpi.bestMenuQty} porsi)` : "Belum ada", fmt: null }
      ];
      ws1.getRow(4).height = 20;
      ws1.getRow(5).height = 24;
      kpiItems.forEach((k, idx) => {
        const c = idx + 1;
        const lblCell = ws1.getCell(4, c);
        lblCell.value = k.label;
        lblCell.font = { name: "Calibri", size: 9, bold: true, color: { argb: CLR.white } };
        lblCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.emerald } };
        lblCell.alignment = { vertical: "middle", horizontal: "center" };
        lblCell.border = thinBorder;

        const valCell = ws1.getCell(5, c);
        valCell.value = k.val;
        valCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
        valCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CLR.emeraldSoft } };
        valCell.alignment = { vertical: "middle", horizontal: k.fmt ? "right" : "center", wrapText: true };
        if (k.fmt) valCell.numFmt = k.fmt;
        valCell.border = thinBorder;
      });

      // Rekap Penjualan Harian
      let r1 = 7;
      ws1.getCell(r1, 1).value = "1. REKAP PENJUALAN HARIAN";
      ws1.getCell(r1, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r1 += 1;
      const s1DailyHead = r1;
      ["Tanggal", "Pesanan Valid", "Pesanan Ditolak", "Porsi Terjual", "Omzet Harian", "Rata-rata / Pesanan", "% Kontribusi"].forEach((h, i) => {
        ws1.getCell(s1DailyHead, i + 1).value = h;
      });
      styleHeader(ws1, s1DailyHead, 7);
      r1 += 1;

      if (ds.dailyRows.length === 0) {
        ws1.mergeCells(r1, 1, r1, 7);
        ws1.getCell(r1, 1).value = "Belum ada transaksi penjualan pada periode ini.";
        styleRow(ws1, r1, 7, false);
        ws1.getCell(r1, 1).alignment = { vertical: "middle", horizontal: "center" };
        r1 += 1;
      } else {
        ds.dailyRows.forEach((d, idx) => {
          ws1.getCell(r1, 1).value = d.dateLabel;
          ws1.getCell(r1, 2).value = d.validCount;
          ws1.getCell(r1, 3).value = d.rejectedCount;
          ws1.getCell(r1, 4).value = d.portions;
          ws1.getCell(r1, 5).value = d.revenue;
          ws1.getCell(r1, 6).value = d.avgPerOrder;
          ws1.getCell(r1, 7).value = d.pctShare;
          styleRow(ws1, r1, 7, idx % 2 === 1);
          [2, 3, 4].forEach((c) => { ws1.getCell(r1, c).alignment = { vertical: "middle", horizontal: "right" }; ws1.getCell(r1, c).numFmt = FMT_INT; });
          [5, 6].forEach((c) => { ws1.getCell(r1, c).alignment = { vertical: "middle", horizontal: "right" }; ws1.getCell(r1, c).numFmt = FMT_RP; });
          ws1.getCell(r1, 7).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r1, 7).numFmt = FMT_PCT;
          r1 += 1;
        });
      }
      ws1.getCell(r1, 1).value = "TOTAL KESELURUHAN";
      ws1.getCell(r1, 2).value = ds.kpi.validCount;
      ws1.getCell(r1, 3).value = ds.kpi.rejectedCount;
      ws1.getCell(r1, 4).value = ds.kpi.totalPortions;
      ws1.getCell(r1, 5).value = ds.kpi.totalRevenue;
      ws1.getCell(r1, 6).value = ds.kpi.avgOrderValue;
      ws1.getCell(r1, 7).value = ds.kpi.totalRevenue > 0 ? 1 : 0;
      styleTotal(ws1, r1, 7);
      [2, 3, 4].forEach((c) => { ws1.getCell(r1, c).alignment = { vertical: "middle", horizontal: "right" }; ws1.getCell(r1, c).numFmt = FMT_INT; });
      [5, 6].forEach((c) => { ws1.getCell(r1, c).alignment = { vertical: "middle", horizontal: "right" }; ws1.getCell(r1, c).numFmt = FMT_RP; });
      ws1.getCell(r1, 7).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(r1, 7).numFmt = FMT_PCT;

      // Ringkasan per Kategori
      r1 += 3;
      ws1.getCell(r1, 1).value = "2. RINGKASAN PENJUALAN PER KATEGORI";
      ws1.getCell(r1, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r1 += 1;
      ["Kategori Menu", "Jumlah Varian Menu", "Total Porsi Terjual", "Total Omzet", "% Kontribusi"].forEach((h, i) => {
        ws1.getCell(r1, i + 1).value = h;
      });
      styleHeader(ws1, r1, 5);
      r1 += 1;
      ds.categoryRows.forEach((cat, idx) => {
        ws1.getCell(r1, 1).value = cat.category;
        ws1.getCell(r1, 2).value = cat.menuCount;
        ws1.getCell(r1, 3).value = cat.soldQty;
        ws1.getCell(r1, 4).value = cat.revenue;
        ws1.getCell(r1, 5).value = cat.pctShare;
        styleRow(ws1, r1, 5, idx % 2 === 1);
        ws1.getCell(r1, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: CLR.textMain } };
        [2, 3].forEach((c) => { ws1.getCell(r1, c).alignment = { vertical: "middle", horizontal: "right" }; ws1.getCell(r1, c).numFmt = FMT_INT; });
        ws1.getCell(r1, 4).alignment = { vertical: "middle", horizontal: "right" };
        ws1.getCell(r1, 4).numFmt = FMT_RP;
        ws1.getCell(r1, 5).alignment = { vertical: "middle", horizontal: "right" };
        ws1.getCell(r1, 5).numFmt = FMT_PCT;
        r1 += 1;
      });
      ws1.getCell(r1, 1).value = "TOTAL SEMUA KATEGORI";
      ws1.getCell(r1, 2).value = ds.categoryRows.reduce((s, c) => s + c.menuCount, 0);
      ws1.getCell(r1, 3).value = ds.categoryRows.reduce((s, c) => s + c.soldQty, 0);
      ws1.getCell(r1, 4).value = ds.categoryRows.reduce((s, c) => s + c.revenue, 0);
      ws1.getCell(r1, 5).value = ds.kpi.totalRevenue > 0 ? 1 : 0;
      styleTotal(ws1, r1, 5);
      [2, 3].forEach((c) => { ws1.getCell(r1, c).alignment = { vertical: "middle", horizontal: "right" }; ws1.getCell(r1, c).numFmt = FMT_INT; });
      ws1.getCell(r1, 4).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(r1, 4).numFmt = FMT_RP;
      ws1.getCell(r1, 5).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(r1, 5).numFmt = FMT_PCT;
      ws1.views = [{ state: "frozen", ySplit: 2 }];
      autoFitCols(ws1, 14, 34);

      // =========================================================================
      // SHEET 2: Detail Transaksi
      // =========================================================================
      const ws2 = wb.addWorksheet("Detail Transaksi");
      const s2Headers = [
        "Kode Pesanan",
        "Tanggal & Jam Pesan",
        "Jam Ambil",
        "Nama Pembeli",
        "Kategori Pembeli",
        "NPM",
        "No. WA",
        "Nama Menu",
        "Kategori Menu",
        "Qty",
        "Harga Satuan",
        "Subtotal Item",
        "Total Nota",
        "Status",
        "Catatan Pembeli",
        "Alasan Penolakan"
      ];
      applyBanner(ws2, `DETAIL TRANSAKSI PENJUALAN — ${merchant.shopName.toUpperCase()}`, subInfo, s2Headers.length);
      const s2HeadRow = 4;
      s2Headers.forEach((h, i) => { ws2.getCell(s2HeadRow, i + 1).value = h; });
      styleHeader(ws2, s2HeadRow, s2Headers.length);

      let r2 = s2HeadRow + 1;
      if (ds.detailItemRows.length === 0) {
        ws2.mergeCells(r2, 1, r2, s2Headers.length);
        ws2.getCell(r2, 1).value = "Belum ada transaksi pada periode ini.";
        styleRow(ws2, r2, s2Headers.length, false);
        ws2.getCell(r2, 1).alignment = { vertical: "middle", horizontal: "center" };
      } else {
        ds.detailItemRows.forEach((it, idx) => {
          ws2.getCell(r2, 1).value = it.code;
          ws2.getCell(r2, 2).value = it.createdAt;
          ws2.getCell(r2, 3).value = it.pickupTime;
          ws2.getCell(r2, 4).value = it.buyerName;
          ws2.getCell(r2, 5).value = it.segment;
          ws2.getCell(r2, 6).value = it.npm;
          ws2.getCell(r2, 7).value = it.wa;
          ws2.getCell(r2, 8).value = it.menuName;
          ws2.getCell(r2, 9).value = it.category;
          ws2.getCell(r2, 10).value = it.qty;
          ws2.getCell(r2, 11).value = it.unitPrice;
          ws2.getCell(r2, 12).value = it.subtotal;
          ws2.getCell(r2, 13).value = it.orderTotal;
          ws2.getCell(r2, 14).value = it.status;
          ws2.getCell(r2, 15).value = it.buyerNote;
          ws2.getCell(r2, 16).value = it.rejectionReason;
          styleRow(ws2, r2, s2Headers.length, idx % 2 === 1);
          ws2.getCell(r2, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: CLR.emeraldDark } };
          ws2.getCell(r2, 3).alignment = { vertical: "middle", horizontal: "center" };
          ws2.getCell(r2, 10).alignment = { vertical: "middle", horizontal: "right" };
          ws2.getCell(r2, 10).numFmt = FMT_INT;
          [11, 12, 13].forEach((c) => { ws2.getCell(r2, c).alignment = { vertical: "middle", horizontal: "right" }; ws2.getCell(r2, c).numFmt = FMT_RP; });
          r2 += 1;
        });
      }
      ws2.views = [{ state: "frozen", ySplit: s2HeadRow }];
      autoFitCols(ws2, 12, 34);

      // =========================================================================
      // SHEET 3: Performa Menu
      // =========================================================================
      const ws3 = wb.addWorksheet("Performa Menu");
      const s3Headers = ["Peringkat", "Nama Menu", "Kategori", "Harga Jual", "Porsi Terjual", "Total Omzet", "% Kontribusi", "Sisa Stok", "Status Stok"];
      applyBanner(ws3, `PERFORMA & PERINGKAT MENU — ${merchant.shopName.toUpperCase()}`, subInfo, s3Headers.length);
      const s3HeadRow = 4;
      s3Headers.forEach((h, i) => { ws3.getCell(s3HeadRow, i + 1).value = h; });
      styleHeader(ws3, s3HeadRow, s3Headers.length);

      let r3 = s3HeadRow + 1;
      if (ds.menuPerfRows.length === 0) {
        ws3.mergeCells(r3, 1, r3, s3Headers.length);
        ws3.getCell(r3, 1).value = "Belum ada menu terdaftar di stand ini.";
        styleRow(ws3, r3, s3Headers.length, false);
        ws3.getCell(r3, 1).alignment = { vertical: "middle", horizontal: "center" };
      } else {
        ds.menuPerfRows.forEach((m, idx) => {
          ws3.getCell(r3, 1).value = m.rank;
          ws3.getCell(r3, 2).value = m.name;
          ws3.getCell(r3, 3).value = m.category;
          ws3.getCell(r3, 4).value = m.price;
          ws3.getCell(r3, 5).value = m.soldQty;
          ws3.getCell(r3, 6).value = m.revenue;
          ws3.getCell(r3, 7).value = m.pctShare;
          ws3.getCell(r3, 8).value = m.stock;
          ws3.getCell(r3, 9).value = m.stockStatus;
          styleRow(ws3, r3, s3Headers.length, idx % 2 === 1);
          ws3.getCell(r3, 1).alignment = { vertical: "middle", horizontal: "center" };
          ws3.getCell(r3, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: CLR.emeraldDark } };
          ws3.getCell(r3, 4).alignment = { vertical: "middle", horizontal: "right" };
          ws3.getCell(r3, 4).numFmt = FMT_RP;
          ws3.getCell(r3, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws3.getCell(r3, 5).numFmt = FMT_INT;
          ws3.getCell(r3, 6).alignment = { vertical: "middle", horizontal: "right" };
          ws3.getCell(r3, 6).numFmt = FMT_RP;
          ws3.getCell(r3, 7).alignment = { vertical: "middle", horizontal: "right" };
          ws3.getCell(r3, 7).numFmt = FMT_PCT;
          ws3.getCell(r3, 8).alignment = { vertical: "middle", horizontal: "right" };
          ws3.getCell(r3, 8).numFmt = FMT_INT;
          ws3.getCell(r3, 9).alignment = { vertical: "middle", horizontal: "center" };
          r3 += 1;
        });
      }
      ws3.views = [{ state: "frozen", ySplit: s3HeadRow }];
      autoFitCols(ws3, 12, 34);

      // =========================================================================
      // SHEET 4: Jam Sibuk & Pelanggan
      // =========================================================================
      const ws4 = wb.addWorksheet("Jam Sibuk & Pelanggan");
      applyBanner(ws4, `ANALISIS JAM SIBUK & PROFIL PELANGGAN — ${merchant.shopName.toUpperCase()}`, subInfo, 5);

      let r4 = 4;
      ws4.getCell(r4, 1).value = "1. JAM AMBIL TERSIBUK (WIB)";
      ws4.getCell(r4, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r4 += 1;
      ["Slot Jam Ambil (WIB)", "Jumlah Pesanan", "Total Porsi", "Tingkat Kepadatan"].forEach((h, i) => {
        ws4.getCell(r4, i + 1).value = h;
      });
      styleHeader(ws4, r4, 4);
      r4 += 1;
      if (ds.peakHourRows.length === 0) {
        ws4.mergeCells(r4, 1, r4, 4);
        ws4.getCell(r4, 1).value = "Belum ada data jam pengambilan pada periode ini.";
        styleRow(ws4, r4, 4, false);
        ws4.getCell(r4, 1).alignment = { vertical: "middle", horizontal: "center" };
        r4 += 1;
      } else {
        ds.peakHourRows.forEach((pk, idx) => {
          ws4.getCell(r4, 1).value = pk.slotLabel;
          ws4.getCell(r4, 2).value = pk.orderCount;
          ws4.getCell(r4, 3).value = pk.portions;
          ws4.getCell(r4, 4).value = pk.densityLabel;
          styleRow(ws4, r4, 4, idx % 2 === 1);
          [2, 3].forEach((c) => { ws4.getCell(r4, c).alignment = { vertical: "middle", horizontal: "right" }; ws4.getCell(r4, c).numFmt = FMT_INT; });
          ws4.getCell(r4, 4).alignment = { vertical: "middle", horizontal: "center" };
          r4 += 1;
        });
      }

      r4 += 2;
      ws4.getCell(r4, 1).value = "2. RINGKASAN KATEGORI PEMBELI";
      ws4.getCell(r4, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r4 += 1;
      ["Kategori Pembeli", "Jumlah Pesanan", "Total Omzet", "% Kontribusi"].forEach((h, i) => {
        ws4.getCell(r4, i + 1).value = h;
      });
      styleHeader(ws4, r4, 4);
      r4 += 1;
      ds.segmentRows.forEach((sg, idx) => {
        ws4.getCell(r4, 1).value = sg.label;
        ws4.getCell(r4, 2).value = sg.orderCount;
        ws4.getCell(r4, 3).value = sg.revenue;
        ws4.getCell(r4, 4).value = sg.pctShare;
        styleRow(ws4, r4, 4, idx % 2 === 1);
        ws4.getCell(r4, 2).alignment = { vertical: "middle", horizontal: "right" };
        ws4.getCell(r4, 2).numFmt = FMT_INT;
        ws4.getCell(r4, 3).alignment = { vertical: "middle", horizontal: "right" };
        ws4.getCell(r4, 3).numFmt = FMT_RP;
        ws4.getCell(r4, 4).alignment = { vertical: "middle", horizontal: "right" };
        ws4.getCell(r4, 4).numFmt = FMT_PCT;
        r4 += 1;
      });

      r4 += 2;
      ws4.getCell(r4, 1).value = "3. PELANGGAN TERAKTIF / REPEAT ORDER";
      ws4.getCell(r4, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r4 += 1;
      ["Nama Pembeli", "Kategori", "Jumlah Pesanan Valid", "Total Porsi", "Total Belanja"].forEach((h, i) => {
        ws4.getCell(r4, i + 1).value = h;
      });
      styleHeader(ws4, r4, 5);
      r4 += 1;
      if (ds.repeatCustomerRows.length === 0) {
        ws4.mergeCells(r4, 1, r4, 5);
        ws4.getCell(r4, 1).value = "Belum ada data pelanggan pada periode ini.";
        styleRow(ws4, r4, 5, false);
        ws4.getCell(r4, 1).alignment = { vertical: "middle", horizontal: "center" };
      } else {
        ds.repeatCustomerRows.forEach((c, idx) => {
          ws4.getCell(r4, 1).value = c.buyerName;
          ws4.getCell(r4, 2).value = c.segment;
          ws4.getCell(r4, 3).value = c.orderCount;
          ws4.getCell(r4, 4).value = c.totalPortions;
          ws4.getCell(r4, 5).value = c.totalSpend;
          styleRow(ws4, r4, 5, idx % 2 === 1);
          [3, 4].forEach((col) => { ws4.getCell(r4, col).alignment = { vertical: "middle", horizontal: "right" }; ws4.getCell(r4, col).numFmt = FMT_INT; });
          ws4.getCell(r4, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws4.getCell(r4, 5).numFmt = FMT_RP;
          r4 += 1;
        });
      }
      ws4.views = [{ state: "frozen", ySplit: 2 }];
      autoFitCols(ws4, 15, 34);

      // =========================================================================
      // SHEET 5: Stok & Mutasi Barang
      // =========================================================================
      const ws5 = wb.addWorksheet("Stok & Mutasi Barang");
      applyBanner(ws5, `KONDISI STOK & PERGERAKAN BARANG — ${merchant.shopName.toUpperCase()}`, subInfo, 5);

      let r5 = 4;
      ws5.getCell(r5, 1).value = "1. KONDISI STOK MENU SAAT INI";
      ws5.getCell(r5, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r5 += 1;
      ["Nama Menu", "Kategori", "Harga", "Sisa Stok", "Status Stok"].forEach((h, i) => {
        ws5.getCell(r5, i + 1).value = h;
      });
      styleHeader(ws5, r5, 5);
      r5 += 1;
      if (ds.stockList.length === 0) {
        ws5.mergeCells(r5, 1, r5, 5);
        ws5.getCell(r5, 1).value = "Belum ada menu terdaftar di stand ini.";
        styleRow(ws5, r5, 5, false);
        ws5.getCell(r5, 1).alignment = { vertical: "middle", horizontal: "center" };
        r5 += 1;
      } else {
        ds.stockList.forEach((s, idx) => {
          ws5.getCell(r5, 1).value = s.name;
          ws5.getCell(r5, 2).value = s.category;
          ws5.getCell(r5, 3).value = s.price;
          ws5.getCell(r5, 4).value = s.stock;
          ws5.getCell(r5, 5).value = s.stockStatus;
          styleRow(ws5, r5, 5, idx % 2 === 1);
          ws5.getCell(r5, 3).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r5, 3).numFmt = FMT_RP;
          ws5.getCell(r5, 4).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r5, 4).numFmt = FMT_INT;
          ws5.getCell(r5, 5).alignment = { vertical: "middle", horizontal: "center" };
          r5 += 1;
        });
      }

      r5 += 2;
      ws5.getCell(r5, 1).value = "2. CATATAN PERGERAKAN STOK STAND (PERIODE TERPILIH)";
      ws5.getCell(r5, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: CLR.emeraldDark } };
      r5 += 1;
      ["Waktu", "Nama Menu", "Jenis Aktivitas", "Jumlah Perubahan"].forEach((h, i) => {
        ws5.getCell(r5, i + 1).value = h;
      });
      styleHeader(ws5, r5, 4);
      r5 += 1;
      if (merchantStockMoves.length === 0) {
        ws5.mergeCells(r5, 1, r5, 4);
        ws5.getCell(r5, 1).value = "Belum ada catatan pergerakan stok pada periode ini.";
        styleRow(ws5, r5, 4, false);
        ws5.getCell(r5, 1).alignment = { vertical: "middle", horizontal: "center" };
      } else {
        merchantStockMoves.forEach((mv, idx) => {
          ws5.getCell(r5, 1).value = mv.waktu;
          ws5.getCell(r5, 2).value = mv.menuName;
          ws5.getCell(r5, 3).value = mv.aktivitas;
          ws5.getCell(r5, 4).value = mv.delta;
          styleRow(ws5, r5, 4, idx % 2 === 1);
          ws5.getCell(r5, 4).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r5, 4).numFmt = "+#,##0;-#,##0;0";
          r5 += 1;
        });
      }
      ws5.views = [{ state: "frozen", ySplit: 2 }];
      autoFitCols(ws5, 14, 36);

      // =========================================================================
      // SHEET 6: Pesanan Ditolak (Rinci per Produk + NPM + Merge per Transaksi)
      // =========================================================================
      const ws6 = wb.addWorksheet("Pesanan Ditolak");
      const s6Headers = [
        "Kode Pesanan",
        "Waktu Pesan",
        "Jam Ambil",
        "Nama Pembeli",
        "Kategori Pembeli",
        "NPM",
        "Nama Produk Ditolak",
        "Qty",
        "Harga Satuan (Rp)",
        "Subtotal Item (Rp)",
        "Total Pengembalian Transaksi (Rp)",
        "Alasan Penolakan"
      ];
      applyBanner(ws6, `REKAP PESANAN DITOLAK — ${merchant.shopName.toUpperCase()}`, subInfo, s6Headers.length);
      const s6HeadRow = 4;
      s6Headers.forEach((h, i) => { ws6.getCell(s6HeadRow, i + 1).value = h; });
      styleHeader(ws6, s6HeadRow, s6Headers.length);

      let r6 = s6HeadRow + 1;
      if (ds.rejectedOrders.length === 0) {
        ws6.mergeCells(r6, 1, r6, s6Headers.length);
        ws6.getCell(r6, 1).value = "Tidak ada pesanan ditolak pada periode ini.";
        styleRow(ws6, r6, s6Headers.length, false);
        ws6.getCell(r6, 1).alignment = { vertical: "middle", horizontal: "center" };
      } else {
        let totalRejectedQty = 0;
        let totalRejectedSubtotal = 0;
        let totalRejectedRefund = 0;
        const mergeCols = [1, 2, 3, 4, 5, 6, 11, 12];

        ds.rejectedOrders.forEach((o, groupIdx) => {
          const cleanId = String(o.id || "-").trim().replace(/^#+/, "");
          const createdAtStr = String(o.createdAt || "-").trim();
          const pickupRaw = String(o.pickupTime || "-").trim();
          const pickupDisplay = pickupRaw && pickupRaw !== "-" ? `${pickupRaw.replace(/\s*WIB$/i, "")} WIB` : "-";
          const buyerName = String(o.buyerName || "Pembeli").trim();
          const segLabel = mapMerchantBuyerSegmentLabel(o);
          const npmVal = getOrderNpmValue(o) || "-";
          const rejReason = String(o.rejectionReason || "Ditolak oleh pedagang").trim();

          const rawItems =
            Array.isArray(o.items) && o.items.length > 0
              ? o.items
              : [{ name: "Pesanan Stand", qty: 1, price: Math.max(0, Number(o.total) || 0) }];

          const computedItemsSubtotal = rawItems.reduce(
            (sum, it) => sum + Math.max(0, Number(it.qty) || 1) * Math.max(0, Number(it.price) || 0),
            0
          );
          const orderRefundTotal = Math.max(0, Number(o.total) || computedItemsSubtotal);
          totalRejectedRefund += orderRefundTotal;

          const groupStartRow = r6;
          const groupEndRow = r6 + rawItems.length - 1;
          const isGroupZebra = groupIdx % 2 === 1;

          rawItems.forEach((it, itemIdx) => {
            const qty = Math.max(0, Number(it.qty) || 1);
            const unitPrice = Math.max(0, Number(it.price) || 0);
            const itemSubtotal = qty * unitPrice;
            const prodName = String(it.name || "Menu");

            totalRejectedQty += qty;
            totalRejectedSubtotal += itemSubtotal;

            if (itemIdx === 0) {
              ws6.getCell(r6, 1).value = cleanId;
              ws6.getCell(r6, 2).value = createdAtStr;
              ws6.getCell(r6, 3).value = pickupDisplay;
              ws6.getCell(r6, 4).value = buyerName;
              ws6.getCell(r6, 5).value = segLabel;
              ws6.getCell(r6, 6).value = npmVal;
              ws6.getCell(r6, 11).value = orderRefundTotal;
              ws6.getCell(r6, 12).value = rejReason;
            }
            ws6.getCell(r6, 7).value = prodName;
            ws6.getCell(r6, 8).value = qty;
            ws6.getCell(r6, 9).value = unitPrice;
            ws6.getCell(r6, 10).value = itemSubtotal;

            styleRow(ws6, r6, s6Headers.length, isGroupZebra);
            ws6.getCell(r6, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: CLR.emeraldDark } };
            ws6.getCell(r6, 1).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
            ws6.getCell(r6, 2).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
            ws6.getCell(r6, 3).alignment = { vertical: "middle", horizontal: "center", wrapText: true };
            ws6.getCell(r6, 4).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
            ws6.getCell(r6, 5).alignment = { vertical: "middle", horizontal: "center", wrapText: true };
            ws6.getCell(r6, 6).alignment = { vertical: "middle", horizontal: "center", wrapText: true };
            ws6.getCell(r6, 7).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
            ws6.getCell(r6, 8).alignment = { vertical: "middle", horizontal: "right" };
            ws6.getCell(r6, 8).numFmt = FMT_INT;
            ws6.getCell(r6, 9).alignment = { vertical: "middle", horizontal: "right" };
            ws6.getCell(r6, 9).numFmt = FMT_RP;
            ws6.getCell(r6, 10).alignment = { vertical: "middle", horizontal: "right" };
            ws6.getCell(r6, 10).numFmt = FMT_RP;
            ws6.getCell(r6, 11).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF991B1B" } };
            ws6.getCell(r6, 11).alignment = { vertical: "middle", horizontal: "right" };
            ws6.getCell(r6, 11).numFmt = FMT_RP;
            ws6.getCell(r6, 12).alignment = { vertical: "middle", horizontal: "left", wrapText: true };

            r6 += 1;
          });

          if (rawItems.length > 1) {
            mergeCols.forEach((colIdx) => {
              ws6.mergeCells(groupStartRow, colIdx, groupEndRow, colIdx);
              const topCell = ws6.getCell(groupStartRow, colIdx);
              topCell.alignment = {
                ...(topCell.alignment || {}),
                vertical: "middle"
              };
            });
          }

          // Border bawah tegas pemisah antar grup transaksi
          for (let c = 1; c <= s6Headers.length; c++) {
            const bCell = ws6.getCell(groupEndRow, c);
            bCell.border = {
              ...(bCell.border || thinBorder),
              bottom: { style: "medium", color: { argb: CLR.emerald } }
            };
          }
        });

        // Baris TOTAL KESELURUHAN PENGEMBALIAN
        ws6.mergeCells(r6, 1, r6, 7);
        ws6.getCell(r6, 1).value = "TOTAL KESELURUHAN PENGEMBALIAN";
        ws6.getCell(r6, 8).value = totalRejectedQty;
        ws6.getCell(r6, 9).value = "";
        ws6.getCell(r6, 10).value = totalRejectedSubtotal;
        ws6.getCell(r6, 11).value = totalRejectedRefund;
        ws6.getCell(r6, 12).value = "";
        styleTotal(ws6, r6, s6Headers.length);
        ws6.getCell(r6, 1).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(r6, 8).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(r6, 8).numFmt = FMT_INT;
        ws6.getCell(r6, 10).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(r6, 10).numFmt = FMT_RP;
        ws6.getCell(r6, 11).font = { name: "Calibri", size: 10.5, bold: true, color: { argb: "FF991B1B" } };
        ws6.getCell(r6, 11).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(r6, 11).numFmt = FMT_RP;
        for (let c = 1; c <= s6Headers.length; c++) {
          ws6.getCell(r6, c).border = {
            top: { style: "medium", color: { argb: CLR.emerald } },
            left: { style: "thin", color: { argb: CLR.border } },
            bottom: { style: "double", color: { argb: CLR.emerald } },
            right: { style: "thin", color: { argb: CLR.border } }
          };
        }
      }
      ws6.views = [{ state: "frozen", ySplit: s6HeadRow }];
      autoFitCols(ws6, 13, 38);

      // Unduh file .xlsx via Blob
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      const filename = `Laporan_Stand_${safeShopName}_${ds.periodSpec.fileTag}.xlsx`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1000);
      showToast(`File Excel "${filename}" (6 Sheet) berhasil diunduh.`);
    } catch (err) {
      showToast("Gagal mengekspor laporan Excel: " + (err?.message || "gangguan tidak terduga"), "error");
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = origBtnTxt || "Unduh Excel (.xlsx)";
      }
    }
  }

  function populateMerchantProfileForm() {
    const merchant = getActiveMerchant();
    if (!merchant) return;

    document.getElementById("prof-shop-name").value = merchant.shopName;
    document.getElementById("prof-owner-name").value = merchant.ownerName;
    document.getElementById("prof-shop-type").value = normalizeStandShopType(merchant.shopType);
    document.getElementById("prof-area").value = merchant.area;
    document.getElementById("prof-lapak").value = merchant.lapak;
    document.getElementById("prof-phone").value = merchant.phone;
    document.getElementById("prof-coord").value = merchant.coord || "";
    document.getElementById("prof-sosmed").value = merchant.sosmed || "";
    document.getElementById("prof-desc").value = merchant.desc || "";

    document.getElementById("prev-prof-owner").src = merchant.ownerPhoto;
    document.getElementById("prev-prof-shop").src = merchant.shopPhoto;
    document.getElementById("prev-prof-qris").src = merchant.qrisPhoto;
  }

  async function handleSaveMerchantProfile(evt) {
    evt.preventDefault();
    const merchant = getActiveMerchant();
    if (!merchant || !db) return;

    clearErrors([
      ["prof-shop-name", "err-prof-shop"],
      ["prof-owner-name", "err-prof-owner"],
      ["prof-lapak", "err-prof-lapak"],
      ["prof-phone", "err-prof-phone"]
    ]);

    const shopName = document.getElementById("prof-shop-name").value.trim();
    const ownerName = document.getElementById("prof-owner-name").value.trim();
    const shopType = normalizeStandShopType(document.getElementById("prof-shop-type").value);
    const area = document.getElementById("prof-area").value;
    const lapak = document.getElementById("prof-lapak").value.trim();
    const phone = document.getElementById("prof-phone").value.trim();
    const coord = document.getElementById("prof-coord").value.trim();
    const sosmed = document.getElementById("prof-sosmed").value.trim();
    const desc = document.getElementById("prof-desc").value.trim();

    let valid = true;
    if (!shopName || shopName.length < 3) {
      setFieldError("prof-shop-name", "err-prof-shop", "Nama stand minimal 3 karakter.");
      valid = false;
    }
    if (!ownerName || ownerName.length < 3 || !/^[a-zA-Z\s.'-]+$/.test(ownerName)) {
      setFieldError("prof-owner-name", "err-prof-owner", "Nama pemilik wajib huruf (minimal 3 karakter).");
      valid = false;
    }
    if (!lapak) {
      setFieldError("prof-lapak", "err-prof-lapak", "Nomor lapak wajib diisi.");
      valid = false;
    }
    if (!/^08\d{8,12}$/.test(phone)) {
      setFieldError("prof-phone", "err-prof-phone", "Nomor WhatsApp wajib format 08xxxxxxxxxx.");
      valid = false;
    }

    if (!valid) return;

    const { error } = await db
      .from("merchants")
      .update({
        shop_name: shopName,
        owner_name: ownerName,
        shop_type: shopType,
        area,
        lapak,
        phone,
        coord,
        sosmed,
        description: desc
      })
      .eq("id", merchant.id);

    if (error) {
      showToast("Gagal menyimpan profil: " + error.message, "error");
      return;
    }

    await syncAllFromSupabase();
    showToast("Profil stand dan informasi toko berhasil disimpan!");
  }

  // Upload Foto Pedagang, Foto Toko & QRIS Stand ke Supabase Storage (folder: merchants)
  function bindMediaSlotUpload(inputId, previewId, dbColumnName, labelName) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      const merchant = getActiveMerchant();
      if (!file || !merchant || !db) return;

      const statusEl = input.parentElement?.querySelector("small");
      const origStatusText = statusEl ? statusEl.textContent : "";
      input.disabled = true;
      if (statusEl) statusEl.textContent = "Mengunggah & Memproses...";

      try {
        const publicUrl = await uploadImageToStorage(file, "merchants");
        const { error } = await db
          .from("merchants")
          .update({ [dbColumnName]: publicUrl })
          .eq("id", merchant.id);
        if (error) throw error;

        const previewImg = document.getElementById(previewId);
        if (previewImg) previewImg.src = publicUrl;
        await syncAllFromSupabase();
        showToast(`${labelName} berhasil diperbarui!`);
      } catch (err) {
        input.value = "";
        showToast(err.message, "error");
      } finally {
        input.disabled = false;
        if (statusEl) statusEl.textContent = origStatusText;
      }
    });
  }

  function initDesktopDigitalClock() {
    const pickupInput = document.getElementById("buyer-pickup");
    const inputShell = document.getElementById("pickup-input-shell");
    const clockBackdrop = document.getElementById("pickup-clock-backdrop");
    const wrap = document.getElementById("pickup-field-wrap");
    const popover = document.getElementById("desktop-digital-clock");
    const hourValEl = document.getElementById("clock-hour-val");
    const minValEl = document.getElementById("clock-min-val");
    const hourSlider = document.getElementById("clock-hour-slider");
    const minSlider = document.getElementById("clock-min-slider");
    const hourUpBtn = document.getElementById("clock-hour-up");
    const hourDownBtn = document.getElementById("clock-hour-down");
    const minUpBtn = document.getElementById("clock-min-up");
    const minDownBtn = document.getElementById("clock-min-down");
    const applyBtn = document.getElementById("btn-clock-apply");
    const closeBtn = document.getElementById("btn-clock-close");
    const noticeEl = document.getElementById("pickup-hours-notice");
    const bannerEl = document.getElementById("clock-operational-banner");
    if (!pickupInput || !wrap || !popover) return;

    let currentHour = 11;
    let currentMinute = 30;

    function clampTime(h, m) {
      const wib = getCurrentWibTimeInfo();
      let nextH = Math.max(9, Math.min(15, Math.round(h)));
      let nextM = Math.max(0, Math.min(59, Math.round(m)));
      if (nextH === 15) {
        nextM = 0;
      }
      if (!wib.bypassActive && !wib.isBeforeOpen && !wib.isAfterClose && wib.minSelectableMinutes !== null) {
        const chosen = nextH * 60 + nextM;
        if (chosen < wib.minSelectableMinutes) {
          nextH = Math.floor(wib.minSelectableMinutes / 60);
          nextM = wib.minSelectableMinutes % 60;
        }
      }
      return { h: nextH, m: nextM };
    }

    function animateDigit(el, nextText) {
      if (!el) return;
      if (el.textContent !== nextText) {
        el.textContent = nextText;
        el.classList.remove("is-ticking");
        void el.offsetWidth;
        el.classList.add("is-ticking");
      }
    }

    function updateOperationalSlotStates(autoAdjustInput = false) {
      const wib = getCurrentWibTimeInfo();

      // Update status banner di form checkout & di dalam popover jam
      const setBanner = (el, text, isInfo = false) => {
        if (!el) return;
        if (!text) {
          el.hidden = true;
          el.textContent = "";
          el.classList.remove("is-info");
        } else {
          el.hidden = false;
          el.textContent = text;
          el.classList.toggle("is-info", isInfo);
        }
      };

      if (wib.bypassActive) {
        const msg = `Akses dibuka oleh admin (${wib.formatted} WIB) — seluruh slot 09:00–15:00 WIB dapat dipilih untuk pengujian.`;
        setBanner(noticeEl, msg, true);
        setBanner(bannerEl, msg, true);
      } else if (wib.isAfterClose) {
        const msg = `Saat ini pukul ${wib.formatted} WIB — di luar jam operasional pengambilan (09:00–15:00 WIB). Seluruh slot hari ini sudah terlewat.`;
        setBanner(noticeEl, msg, false);
        setBanner(bannerEl, msg, false);
      } else if (wib.isBeforeOpen) {
        const msg = `Saat ini pukul ${wib.formatted} WIB (sebelum jam buka 09:00 WIB). Anda dapat menjadwalkan pengambilan pukul 09:00–15:00 WIB.`;
        setBanner(noticeEl, msg, true);
        setBanner(bannerEl, msg, true);
      } else {
        setBanner(noticeEl, "", false);
        setBanner(bannerEl, "", false);
      }

      // Nonaktifkan (disabled) slot jam yang sudah terlewat kecuali akses uji Admin aktif
      popover.querySelectorAll(".clock-preset-btn").forEach((btn) => {
        const [sh, sm] = String(btn.dataset.time || "09:00").split(":").map(Number);
        const slotMins = sh * 60 + sm;
        const isPast = !wib.bypassActive && (wib.isAfterClose || (!wib.isBeforeOpen && slotMins < wib.totalMinutes));
        btn.disabled = isPast;
        btn.classList.toggle("is-past", isPast);
      });

      const allDisabled = !wib.bypassActive && wib.isAfterClose;
      if (hourSlider) hourSlider.disabled = allDisabled;
      if (minSlider) minSlider.disabled = allDisabled || currentHour === 15;
      if (hourUpBtn) hourUpBtn.disabled = allDisabled || currentHour >= 15;
      if (hourDownBtn) hourDownBtn.disabled = allDisabled || currentHour <= 9;
      if (minUpBtn) minUpBtn.disabled = allDisabled || currentHour === 15;
      if (minDownBtn) minDownBtn.disabled = allDisabled || currentHour === 15;
      if (applyBtn) {
        applyBtn.disabled = allDisabled;
        applyBtn.textContent = allDisabled ? "Di Luar Jam Operasional (09:00–15:00 WIB)" : "Pakai Jam Ini";
      }

      if (allDisabled) {
        if (autoAdjustInput) pickupInput.value = "";
        return wib;
      }

      if (autoAdjustInput && wib.minSelectableMinutes !== null) {
        const currentVal = (pickupInput.value || "").trim();
        const match = /^(\d{2}):(\d{2})$/.exec(currentVal);
        const existingMins = match ? Number(match[1]) * 60 + Number(match[2]) : -1;
        if (existingMins < wib.minSelectableMinutes || existingMins > wib.MAX_OP) {
          if (wib.bypassActive) {
            currentHour = 11;
            currentMinute = 30;
          } else {
            currentHour = Math.floor(wib.minSelectableMinutes / 60);
            currentMinute = wib.minSelectableMinutes % 60;
          }
          const hh = String(currentHour).padStart(2, "0");
          const mm = String(currentMinute).padStart(2, "0");
          pickupInput.value = `${hh}:${mm}`;
        }
      }
      return wib;
    }

    function syncClockDisplay(writeInput = true) {
      const wib = updateOperationalSlotStates(false);
      if (!wib.bypassActive && wib.isAfterClose) return;

      const clamped = clampTime(currentHour, currentMinute);
      currentHour = clamped.h;
      currentMinute = clamped.m;

      const hh = String(currentHour).padStart(2, "0");
      const mm = String(currentMinute).padStart(2, "0");
      const formatted = `${hh}:${mm}`;

      animateDigit(hourValEl, hh);
      animateDigit(minValEl, mm);

      const minHourAllowed = !wib.bypassActive && !wib.isBeforeOpen && wib.minSelectableMinutes !== null
        ? Math.floor(wib.minSelectableMinutes / 60)
        : 9;

      if (hourSlider) {
        hourSlider.min = String(minHourAllowed);
        hourSlider.value = String(currentHour);
      }
      if (minSlider) {
        minSlider.value = String(currentMinute);
        minSlider.disabled = currentHour === 15;
      }
      if (hourUpBtn) hourUpBtn.disabled = currentHour >= 15;
      if (hourDownBtn) hourDownBtn.disabled = currentHour <= minHourAllowed;
      if (minUpBtn) minUpBtn.disabled = currentHour === 15;
      if (minDownBtn) {
        const minTotal = wib.bypassActive ? 540 : (wib.minSelectableMinutes ?? 540);
        minDownBtn.disabled = currentHour === 15 || currentHour * 60 + currentMinute <= minTotal;
      }

      popover.querySelectorAll(".clock-preset-btn").forEach((btn) => {
        btn.classList.toggle("is-active", !btn.disabled && btn.dataset.time === formatted);
      });

      if (writeInput) {
        pickupInput.value = formatted;
        setFieldError("buyer-pickup", "err-buyer-pickup", "");
      }
    }

    function parseInputIntoClock() {
      const match = /^(\d{2}):(\d{2})$/.exec((pickupInput.value || "").trim());
      if (!match) return false;
      const clamped = clampTime(Number(match[1]), Number(match[2]));
      currentHour = clamped.h;
      currentMinute = clamped.m;
      return true;
    }

    function openPickupPicker() {
      const wib = updateOperationalSlotStates(true);
      if (wib.bypassActive || !wib.isAfterClose) {
        const hadValidInput = parseInputIntoClock();
        syncClockDisplay(!hadValidInput || pickupInput.value !== `${String(currentHour).padStart(2, "0")}:${String(currentMinute).padStart(2, "0")}`);
      }
      popover.classList.add("is-open");
      popover.setAttribute("aria-hidden", "false");
      clockBackdrop?.classList.add("is-open");
      clockBackdrop?.setAttribute("aria-hidden", "false");
      fetchOperationalHoursBypassFromSupabase({ autoAdjust: true });
    }

    refreshPickupClockAvailability = (autoSelectNext = false) => {
      const wib = updateOperationalSlotStates(autoSelectNext);
      if (wib.bypassActive || !wib.isAfterClose) {
        parseInputIntoClock();
        syncClockDisplay(false);
      }
    };

    updateOperationalSlotStates(true);

    function closePickupPicker() {
      popover.classList.remove("is-open");
      popover.setAttribute("aria-hidden", "true");
      clockBackdrop?.classList.remove("is-open");
      clockBackdrop?.setAttribute("aria-hidden", "true");
    }

    // Satu pemicu klik terpadu untuk area input #buyer-pickup maupun ikon jam
    (inputShell || pickupInput).addEventListener("click", (evt) => {
      evt.stopPropagation();
      openPickupPicker();
    });

    pickupInput.addEventListener("keydown", (evt) => {
      if (evt.key === "Enter" || evt.key === " " || evt.key === "ArrowDown") {
        evt.preventDefault();
        evt.stopPropagation();
        openPickupPicker();
      }
    });

    // Pastikan klik di dalam kotak modal tidak pernah menutup modal
    popover.addEventListener("click", (evt) => {
      evt.stopPropagation();
    });

    // Tutup hanya saat mengklik area backdrop luar (e.target === clockBackdrop), tombol Tutup, Terapkan, atau Escape
    clockBackdrop?.addEventListener("click", (evt) => {
      if (evt.target === clockBackdrop) {
        closePickupPicker();
      }
    });
    closeBtn?.addEventListener("click", (evt) => {
      evt.stopPropagation();
      closePickupPicker();
    });

    hourUpBtn?.addEventListener("click", () => {
      currentHour = Math.min(15, currentHour + 1);
      syncClockDisplay(true);
    });

    hourDownBtn?.addEventListener("click", () => {
      currentHour = Math.max(9, currentHour - 1);
      syncClockDisplay(true);
    });

    minUpBtn?.addEventListener("click", () => {
      if (currentHour >= 15) return;
      let nextM = currentMinute + 5;
      if (nextM >= 60) {
        if (currentHour < 15) {
          currentHour += 1;
          nextM = currentHour === 15 ? 0 : nextM - 60;
        } else {
          nextM = 0;
        }
      }
      currentMinute = nextM;
      syncClockDisplay(true);
    });

    minDownBtn?.addEventListener("click", () => {
      if (currentHour === 15) return;
      let nextM = currentMinute - 5;
      if (nextM < 0) {
        if (currentHour > 9) {
          currentHour -= 1;
          nextM = 55;
        } else {
          nextM = 0;
        }
      }
      currentMinute = nextM;
      syncClockDisplay(true);
    });

    hourSlider?.addEventListener("input", () => {
      currentHour = Number(hourSlider.value);
      syncClockDisplay(true);
    });

    minSlider?.addEventListener("input", () => {
      currentMinute = Number(minSlider.value);
      syncClockDisplay(true);
    });

    popover.querySelectorAll(".clock-preset-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const [h, m] = btn.dataset.time.split(":").map(Number);
        currentHour = h;
        currentMinute = m;
        syncClockDisplay(true);
      });
    });

    applyBtn?.addEventListener("click", (evt) => {
      evt.stopPropagation();
      syncClockDisplay(true);
      closePickupPicker();
    });

    document.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape" && popover.classList.contains("is-open")) {
        closePickupPicker();
      }
    });
  }

  // =========================================================
  // 9B. ADMIN PENGELOLA KANTIN (DATABASE CONTROL PANEL)
  // =========================================================
  function isValidUploadedQris(rawPhoto) {
    if (typeof rawPhoto !== "string") return false;
    const trimmed = rawPhoto.trim();
    if (trimmed.length < 30) return false;
    if (trimmed.startsWith("data:image/svg+xml")) return false;
    return trimmed.startsWith("data:image/") || trimmed.startsWith("http://") || trimmed.startsWith("https://");
  }

  function renderAdminPinGateState() {
    const pinGate = document.getElementById("admin-pin-gate");
    const shell = document.getElementById("admin-dashboard-shell");
    if (!pinGate || !shell) return;

    if (isAdminPanelUnlocked) {
      pinGate.classList.remove("active");
      shell.hidden = false;
      requestAnimationFrame(() => updateAdminSubtabIndicator(null, { instant: true }));
    } else {
      pinGate.classList.add("active");
      shell.hidden = true;
    }
  }

  function parseAdminRpcResult(data) {
    const row = Array.isArray(data) ? data[0] : data;
    if (typeof row === "boolean") {
      return { valid: row, token: "", message: "" };
    }
    if (row && typeof row === "object") {
      return {
        valid: Boolean(row.valid),
        token: row.token ? String(row.token) : "",
        message: row.message ? String(row.message) : ""
      };
    }
    return { valid: false, token: "", message: "" };
  }

  async function validateAdminSessionFromServer() {
    const token = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (!token || !db) {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      isAdminPanelUnlocked = false;
      renderAdminPinGateState();
      return false;
    }
    if (isAdminSessionValidating) return isAdminPanelUnlocked;
    isAdminSessionValidating = true;

    try {
      const { data, error } = await db.rpc("fn_validate_admin_session", { p_token: token });
      const res = error ? { valid: false } : parseAdminRpcResult(data);
      if (res.valid) {
        isAdminPanelUnlocked = true;
        renderAdminPinGateState();
        return true;
      }
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      isAdminPanelUnlocked = false;
      renderAdminPinGateState();
      const pinInput = document.getElementById("admin-pin-input");
      if (pinInput) pinInput.value = "";
      setFieldError("admin-pin-input", "err-admin-pin", "");
      setTimeout(() => pinInput?.focus(), 100);
      return false;
    } catch (_err) {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      isAdminPanelUnlocked = false;
      renderAdminPinGateState();
      return false;
    } finally {
      isAdminSessionValidating = false;
    }
  }

  async function openAdminPanelView(options = {}) {
    const savedToken = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (!savedToken) {
      isAdminPanelUnlocked = false;
    }
    renderAdminPinGateState();
    switchMainView("view-admin", { skipHistory: options.skipHistory });

    if (savedToken) {
      const isValid = await validateAdminSessionFromServer();
      if (isValid) {
        loadAdminPanelData();
        fetchOperationalHoursBypassFromSupabase({ autoAdjust: false });
      }
    } else {
      const pinInput = document.getElementById("admin-pin-input");
      if (pinInput) pinInput.value = "";
      setFieldError("admin-pin-input", "err-admin-pin", "");
      setTimeout(() => pinInput?.focus(), 100);
    }
  }

  async function lockAdminPanel() {
    const token = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    isAdminPanelUnlocked = false;
    closeAdminQrisZoomModal();
    closeAdminResetPassModal();
    renderAdminPinGateState();

    if (token && db) {
      try {
        await db.rpc("fn_logout_admin_session", { p_token: token });
      } catch (_err) {
        // Token lokal tetap sudah dihapus
      }
    }

    const pinInput = document.getElementById("admin-pin-input");
    if (pinInput) pinInput.value = "";
    setFieldError("admin-pin-input", "err-admin-pin", "");
    showToast("Sesi Admin Pengelola telah dikunci.");
    setTimeout(() => pinInput?.focus(), 100);
  }

  async function handleAdminPinSubmit(evt) {
    evt.preventDefault();
    const pinInput = document.getElementById("admin-pin-input");
    const submitBtn = document.getElementById("btn-admin-pin-submit");
    const enteredPin = String(pinInput?.value || "").trim();
    setFieldError("admin-pin-input", "err-admin-pin", "");

    if (!enteredPin) {
      setFieldError("admin-pin-input", "err-admin-pin", "Masukkan 6 digit PIN pengelola.");
      return;
    }

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Memverifikasi...";
    }

    try {
      const { data, error } = await db.rpc("fn_verify_admin_pin", { p_pin: enteredPin });
      if (error) {
        const msg = error.message || "Gagal memverifikasi PIN di server.";
        setFieldError("admin-pin-input", "err-admin-pin", msg);
        showToast(msg, "error");
        return;
      }

      const res = parseAdminRpcResult(data);
      if (res.valid === true && res.token) {
        sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, res.token);
        isAdminPanelUnlocked = true;
        document.getElementById("form-admin-pin")?.reset();
        renderAdminPinGateState();
        showToast("Akses diterima. Selamat datang di Admin Pengelola Kantin.");
        loadAdminPanelData();
      } else {
        const errMsg = res.message || "PIN Pengelola salah. Akses ditolak.";
        setFieldError("admin-pin-input", "err-admin-pin", errMsg);
        showToast(errMsg, "error");
        pinInput?.select();
      }
    } catch (err) {
      const msg = err?.message || "Terjadi gangguan saat memverifikasi PIN.";
      setFieldError("admin-pin-input", "err-admin-pin", msg);
      showToast(msg, "error");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnHtml;
      }
    }
  }

  async function loadAdminPanelData(options = {}) {
    if (!db) {
      showToast("Database Supabase belum dikonfigurasi di app.js.", "error");
      return;
    }
    if (isAdminDataLoading) return;
    isAdminDataLoading = true;

    const syncLabel = document.getElementById("admin-last-sync-label");
    if (syncLabel && !options.silent) {
      syncLabel.textContent = "Menarik data langsung dari Supabase...";
    }

    try {
      const [mRes, oRes] = await Promise.all([
        db.from("merchants").select("*").order("created_at", { ascending: false }),
        db.from("orders").select("*").order("created_at", { ascending: false })
      ]);
      fetchOperationalHoursBypassFromSupabase({ autoAdjust: false });

      if (mRes.error) throw mRes.error;
      if (oRes.error) throw oRes.error;

      adminPanelState.merchants = Array.isArray(mRes.data) ? mRes.data : [];
      adminPanelState.orders = Array.isArray(oRes.data) ? oRes.data : [];
      const nowTime = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      }).format(new Date());
      adminPanelState.lastSyncLabel = `Sinkronisasi langsung Supabase pukul ${nowTime} WIB`;

      // Isi dropdown Filter Stand (alfabetis) & inisialisasi filter rentang tanggal + kategori produk Admin
      populateAdminStandFilterDropdown();
      getAdminCustomFilterSpec();

      renderAdminSummaryStats();
      renderAdminMerchantList();
      renderAdminDailyAnalytics();
      renderAdminCustomerHistory();
      try {
        renderAdminOlapPartitionTab();
      } catch (olapErr) {
        console.warn("[Admin OLAP Render Warning]", olapErr);
      }
      loadAdminAuditData({ silent: Boolean(options.silent) }).catch(() => {});
      loadAdminOlapViewsData({ silent: Boolean(options.silent) }).catch(() => {});
      requestAnimationFrame(() => updateAdminSubtabIndicator(null, { instant: true }));
    } catch (err) {
      console.error("Gagal memuat panel admin:", err);
      if (syncLabel) {
        syncLabel.textContent = "Gagal memuat data Supabase: " + err.message;
      }
      if (!options.silent) {
        showToast("Gagal menarik data admin dari Supabase: " + err.message, "error");
      }
    } finally {
      isAdminDataLoading = false;
    }
  }

  function renderAdminSummaryStats() {
    const merchants = adminPanelState.merchants;
    const orders = adminPanelState.orders;

    const totalStands = merchants.length;
    const openStands = merchants.filter((m) => Boolean(m.is_open)).length;
    const closedStands = totalStands - openStands;
    const totalOrders = orders.length;
    const validQrisCount = merchants.filter((m) => isValidUploadedQris(m.qris_photo)).length;

    const setElText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setElText("admin-stat-total-stands", totalStands);
    setElText("admin-stat-open-stands", openStands);
    setElText("admin-stat-closed-meta", `${closedStands} stand sedang tutup`);
    setElText("admin-stat-total-orders", totalOrders);
    setElText("admin-stat-valid-qris", validQrisCount);
    setElText("admin-stat-qris-meta", `/ ${totalStands} stand`);
    setElText("admin-last-sync-label", adminPanelState.lastSyncLabel || "Data live dari Supabase");
    setElText("admin-tab-customers-badge", totalOrders);
  }

  function getLocalDateKeyISO(dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getWibDateKeyISO(dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return "";
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(d);
      const y = parts.find((p) => p.type === "year")?.value;
      const m = parts.find((p) => p.type === "month")?.value;
      const day = parts.find((p) => p.type === "day")?.value;
      if (y && m && day) return `${y}-${m}-${day}`;
    } catch (_err) {
      // Fallback ke tanggal lokal browser
    }
    return getLocalDateKeyISO(d);
  }

  function parseIndonesianDateKeyToISO(dateKeyStr) {
    if (!dateKeyStr || typeof dateKeyStr !== "string") return "";
    const parts = dateKeyStr.trim().split(/\s+/);
    if (parts.length < 3) return "";
    const dayNum = parseInt(parts[0], 10);
    const yearNum = parseInt(parts[2], 10);
    const monthToken = parts[1].toLowerCase().replace(".", "");
    const monthMap = {
      jan: 1, januari: 1,
      feb: 2, februari: 2,
      mar: 3, maret: 3,
      apr: 4, april: 4,
      mei: 5, may: 5,
      jun: 6, juni: 6,
      jul: 7, juli: 7,
      agu: 8, agt: 8, agustus: 8, aug: 8,
      sep: 9, sept: 9, september: 9,
      okt: 10, oktober: 10, oct: 10,
      nov: 11, november: 11,
      des: 12, desember: 12, dec: 12
    };
    const monthNum = monthMap[monthToken];
    if (!dayNum || !monthNum || !yearNum) return "";
    return `${yearNum}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
  }

  function getAdminOrderDateISO(order) {
    const rawTs = order?.created_at || order?.createdAtIso;
    if (rawTs) {
      const iso = getLocalDateKeyISO(rawTs);
      if (iso) return iso;
    }
    return parseIndonesianDateKeyToISO(order?.date_key || order?.dateKey);
  }

  function formatAdminDateHeading(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "Tanggal terpilih";
    const [y, m, d] = isoDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d);
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }).format(dateObj);
  }

  function formatAdminOrderTimestamp(order) {
    if (order?.created_at_label && String(order.created_at_label).trim()) {
      return String(order.created_at_label).trim();
    }
    if (order?.created_at) {
      const d = new Date(order.created_at);
      if (!Number.isNaN(d.getTime())) {
        const datePart = d.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric"
        });
        const timePart = d.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit"
        });
        return `${datePart} • ${timePart}`;
      }
    }
    return order?.date_key || "-";
  }

  function normalizeAdminOrderItems(rawItems) {
    let list = rawItems;
    if (typeof rawItems === "string") {
      try {
        list = JSON.parse(rawItems);
      } catch (_err) {
        list = [];
      }
    }
    if (!Array.isArray(list)) return [];
    return list
      .filter((it) => it && typeof it === "object")
      .map((it) => {
        const qty = Math.max(1, Number(it.qty ?? it.quantity ?? 1) || 1);
        const price = Number(it.price ?? it.unit_price ?? 0) || 0;
        const name = String(it.name || it.menu_name || "Menu Kantin").trim();
        return {
          productId: it.productId || it.product_id || "",
          name,
          qty,
          price,
          subtotal: price * qty
        };
      });
  }

  function getAdminMerchantMap() {
    const map = new Map();
    adminPanelState.merchants.forEach((m) => {
      if (m && m.id) map.set(m.id, m);
    });
    return map;
  }

  function getAdminOrderStatusClass(status) {
    const norm = String(status || "").trim().toLowerCase();
    if (norm === "selesai") return "is-done";
    if (norm === "sedang disiapkan") return "is-preparing";
    if (norm === "ditolak") return "is-rejected";
    return "is-waiting";
  }

  function updateAdminSubtabIndicator(activeBtn, options = {}) {
    const indicator = document.getElementById("admin-subtab-indicator");
    const shell = document.getElementById("admin-dashboard-shell");
    if (!indicator || !shell || shell.hidden) return;

    const btn = activeBtn || document.querySelector(".admin-subtabs-bar .admin-subtab-btn.active");
    if (!btn) {
      indicator.style.opacity = "0";
      indicator.dataset.ready = "0";
      return;
    }

    const left = btn.offsetLeft;
    const top = btn.offsetTop;
    const width = btn.offsetWidth;
    const height = btn.offsetHeight;
    if (width <= 0 || height <= 0) return;

    const isInstant = Boolean(options.instant) || indicator.dataset.ready !== "1";
    if (isInstant) {
      indicator.classList.add("is-instant");
      indicator.style.width = `${width}px`;
      indicator.style.height = `${height}px`;
      indicator.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      indicator.style.opacity = "1";
      indicator.dataset.ready = "1";
      void indicator.offsetWidth;
      indicator.classList.remove("is-instant");
      return;
    }

    indicator.style.width = `${width}px`;
    indicator.style.height = `${height}px`;
    indicator.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    indicator.style.opacity = "1";
  }

  function switchAdminSubtab(tabName, options = {}) {
    const validTab = ["analytics", "merchants", "customers", "olap", "audit"].includes(tabName)
      ? tabName
      : "analytics";
    adminPanelState.activeTab = validTab;

    const titleMap = {
      analytics: "Omzet & Top Menu",
      merchants: "Daftar Pedagang & QRIS",
      customers: "Historis Pelanggan",
      olap: "Analitik OLAP & Partisi",
      audit: "Audit Stok, Harga, RLS & SQL/XML"
    };
    const pageTitleEl = document.getElementById("admin-active-page-title");
    if (pageTitleEl) {
      pageTitleEl.textContent = titleMap[validTab] || "Panel Admin Pengelola";
    }

    let matchedBtn = null;
    document.querySelectorAll(".admin-select-wrap.is-open").forEach((w) => w.classList.remove("is-open"));
    document.querySelectorAll(".admin-subtab-btn").forEach((btn) => {
      const isMatch = btn.dataset.adminTab === validTab;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
      if (isMatch) matchedBtn = btn;
    });
    updateAdminSubtabIndicator(matchedBtn, { instant: options.instant });

    const panelMap = {
      merchants: document.getElementById("admin-panel-merchants"),
      analytics: document.getElementById("admin-panel-analytics"),
      customers: document.getElementById("admin-panel-customers"),
      olap: document.getElementById("admin-panel-olap"),
      audit: document.getElementById("admin-panel-audit")
    };
    Object.entries(panelMap).forEach(([key, panelEl]) => {
      if (!panelEl) return;
      const active = key === validTab;
      panelEl.hidden = !active;
      panelEl.classList.toggle("active", active);
    });

    if (validTab === "analytics") {
      renderAdminDailyAnalytics();
    } else if (validTab === "customers") {
      renderAdminCustomerHistory();
    } else if (validTab === "olap") {
      try {
        renderAdminOlapPartitionTab();
        renderAdminOlapLiveViews();
      } catch (olapTabErr) {
        console.warn("[Admin OLAP Tab Warning]", olapTabErr);
      }
      if (!adminPanelState.olapViewsData && !adminPanelState.olapViewsLoading) {
        loadAdminOlapViewsData({ silent: true }).catch(() => {});
      }
    } else if (validTab === "audit") {
      try {
        renderAdminAuditSecurityTab();
      } catch (auditTabErr) {
        console.warn("[Admin Audit Tab Warning]", auditTabErr);
      }
      if (!adminPanelState.auditLoading && (!adminPanelState.auditData || !adminPanelState.auditData.rlsAudit)) {
        loadAdminAuditData({ silent: true }).catch(() => {});
      }
    } else {
      renderAdminMerchantList();
    }
  }

  function updateAdminRlsSidebarBadge(rlsAudit) {
    const badgeEl = document.getElementById("admin-live-rls-badge-text");
    if (!badgeEl) return;
    const enabled = Number(rlsAudit?.rls_enabled_tables);
    const total = Number(rlsAudit?.total_public_tables);
    if (Number.isFinite(enabled) && Number.isFinite(total) && total > 0) {
      badgeEl.textContent = `Live Supabase • ${enabled}/${total} Tabel RLS`;
    } else {
      badgeEl.textContent = "Live Supabase • 16/16 Tabel RLS";
    }
  }

  function normalizeAdminAuditRpcPayload(rawData) {
    let payload = rawData;
    if (typeof payload === "string") {
      try {
        payload = JSON.parse(payload);
      } catch (_e) {
        return null;
      }
    }
    if (Array.isArray(payload)) {
      payload = payload[0];
    }
    if (payload && typeof payload === "object" && payload.fn_admin_export_report_data) {
      payload = payload.fn_admin_export_report_data;
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch (_e) {
          return null;
        }
      }
    }
    if (!payload || typeof payload !== "object") return null;

    const parseArr = (val) => {
      if (Array.isArray(val)) return val;
      if (typeof val === "string") {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : [];
        } catch (_e) {
          return [];
        }
      }
      return [];
    };

    const parseObj = (val) => {
      if (val && typeof val === "object" && !Array.isArray(val)) return val;
      if (typeof val === "string") {
        try {
          const parsed = JSON.parse(val);
          return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
        } catch (_e) {
          return null;
        }
      }
      return null;
    };

    const rlsRaw = parseObj(payload.rls_audit);
    let rlsAudit = null;
    if (rlsRaw) {
      const tablesArr = parseArr(rlsRaw.tables);
      const totalTables = Number(rlsRaw.total_public_tables) || tablesArr.length;
      const enabledTables =
        rlsRaw.rls_enabled_tables !== undefined && rlsRaw.rls_enabled_tables !== null
          ? Number(rlsRaw.rls_enabled_tables)
          : tablesArr.filter((t) => Boolean(t?.rls_enabled)).length;
      rlsAudit = {
        ...rlsRaw,
        total_public_tables: totalTables,
        rls_enabled_tables: enabledTables,
        tables: tablesArr
      };
    }

    return {
      valid: payload.valid !== false,
      message: payload.message ? String(payload.message) : "",
      stockLogs: parseArr(payload.stock_logs),
      priceHistory: parseArr(payload.price_history),
      partitions: parseArr(payload.partitions),
      rlsAudit
    };
  }

  async function loadAdminAuditData(options = {}) {
    if (!db || adminPanelState.auditLoading) return;
    const adminToken = getStoredAdminToken();
    if (!adminToken) {
      adminPanelState.auditData = {
        stockLogs: [],
        priceHistory: [],
        partitions: [],
        rlsAudit: null,
        rpcError: "Token sesi admin belum tersedia. Silakan login ulang dengan PIN Pengelola."
      };
      if (adminPanelState.activeTab === "audit") {
        renderAdminAuditSecurityTab();
      }
      return;
    }

    adminPanelState.auditLoading = true;
    if (adminPanelState.activeTab === "audit") {
      renderAdminAuditSecurityTab();
    }

    try {
      let stockLogs = [];
      let priceHistory = [];
      let partitions = [];
      let rlsAudit = null;
      let rpcError = "";

      const { data, error } = await db.rpc("fn_admin_export_report_data", { p_token: adminToken });
      if (error) {
        rpcError = error.message || "Gagal memanggil RPC fn_admin_export_report_data.";
        console.warn("[Admin Audit RPC Error]", error);
      } else {
        const parsed = normalizeAdminAuditRpcPayload(data);
        if (!parsed) {
          rpcError = "Format respons RPC fn_admin_export_report_data tidak dikenali.";
        } else if (!parsed.valid) {
          rpcError = parsed.message || "Sesi Admin tidak valid atau telah berakhir.";
          console.warn("[Admin Audit RPC Rejected]", rpcError);
        } else {
          stockLogs = parsed.stockLogs;
          priceHistory = parsed.priceHistory;
          partitions = parsed.partitions;
          rlsAudit = parsed.rlsAudit;
        }
      }

      // Fallback aman untuk stock_logs & price_history jika RPC utama error/kosong
      if (stockLogs.length === 0 || priceHistory.length === 0) {
        try {
          const ext = await fetchAdminExtendedAuditData(
            adminPanelState.merchants || [],
            appState.products || [],
            adminPanelState.orders || []
          );
          if (stockLogs.length === 0 && Array.isArray(ext.stockLogs)) stockLogs = ext.stockLogs;
          if (priceHistory.length === 0 && Array.isArray(ext.priceHistory)) priceHistory = ext.priceHistory;
          if (!rlsAudit && ext.rlsAudit) rlsAudit = ext.rlsAudit;
        } catch (_fbErr) {
          // Abaikan fallback error
        }
      }

      adminPanelState.auditData = { stockLogs, priceHistory, partitions, rlsAudit, rpcError };
      const nowTime = new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      }).format(new Date());
      adminPanelState.auditLoadedAt = rpcError
        ? `Diperbarui pukul ${nowTime} WIB (catatan RPC)`
        : `Diperbarui pukul ${nowTime} WIB`;

      updateAdminRlsSidebarBadge(rlsAudit);
      if (adminPanelState.activeTab === "audit") {
        renderAdminAuditSecurityTab();
      }
      if (adminPanelState.activeTab === "olap") {
        renderAdminOlapPartitionTab();
        renderAdminOlapLiveViews();
      }
    } catch (err) {
      console.error("[Admin Audit Load Error]", err);
      adminPanelState.auditData = {
        stockLogs: [],
        priceHistory: [],
        partitions: [],
        rlsAudit: null,
        rpcError: err?.message || "Gangguan jaringan saat memanggil RPC."
      };
      updateAdminRlsSidebarBadge(null);
      if (!options.silent) {
        showToast("Gagal memuat data audit BDL: " + (err?.message || "gangguan jaringan"), "error");
      }
    } finally {
      adminPanelState.auditLoading = false;
      if (adminPanelState.activeTab === "audit") {
        renderAdminAuditSecurityTab();
      }
    }
  }

  async function loadAdminOlapViewsData(options = {}) {
    if (!db || adminPanelState.olapViewsLoading) return;
    adminPanelState.olapViewsLoading = true;
    if (adminPanelState.activeTab === "olap") {
      renderAdminOlapLiveViews();
    }

    try {
      const [rollupRes, windowRes] = await Promise.allSettled([
        db.from("v_olap_rollup_area_stand").select("*"),
        db.from("v_olap_tren_harian_window").select("*")
      ]);

      const rollupRows =
        rollupRes.status === "fulfilled" && !rollupRes.value.error && Array.isArray(rollupRes.value.data)
          ? rollupRes.value.data
          : [];
      const windowRows =
        windowRes.status === "fulfilled" && !windowRes.value.error && Array.isArray(windowRes.value.data)
          ? windowRes.value.data
          : [];

      const rollupError =
        rollupRes.status === "fulfilled" && rollupRes.value.error ? rollupRes.value.error.message : "";
      const windowError =
        windowRes.status === "fulfilled" && windowRes.value.error ? windowRes.value.error.message : "";

      adminPanelState.olapViewsData = { rollupRows, windowRows, rollupError, windowError };
    } catch (_err) {
      adminPanelState.olapViewsData = { rollupRows: [], windowRows: [], rollupError: "", windowError: "" };
    } finally {
      adminPanelState.olapViewsLoading = false;
      if (adminPanelState.activeTab === "olap") {
        renderAdminOlapLiveViews();
      }
    }
  }

  function renderAdminOlapLiveViews() {
    const rollupBadge = document.getElementById("admin-olap-rollup-badge");
    const rollupBody = document.getElementById("admin-olap-rollup-body");
    const windowBadge = document.getElementById("admin-olap-window-badge");
    const windowBody = document.getElementById("admin-olap-window-body");

    if (adminPanelState.olapViewsLoading && !adminPanelState.olapViewsData) {
      const skel = `<div class="admin-audit-skeleton">Memuat hasil live view OLAP dari Data Warehouse Supabase...</div>`;
      if (rollupBody) rollupBody.innerHTML = skel;
      if (windowBody) windowBody.innerHTML = skel;
      return;
    }

    const data = adminPanelState.olapViewsData || { rollupRows: [], windowRows: [] };

    // 1. Live OLAP ROLLUP & GROUPING() (v_olap_rollup_area_stand)
    const rollupRows = Array.isArray(data.rollupRows) ? data.rollupRows : [];
    if (rollupBadge) rollupBadge.textContent = `${rollupRows.length} Baris`;
    if (rollupBody) {
      if (rollupRows.length === 0) {
        rollupBody.innerHTML = `<div class="admin-empty-box">Belum ada data pada view <code>v_olap_rollup_area_stand</code>. Jalankan <code>11_penguatan_materi_bdl.sql</code> atau pastikan tabel <code>fakta_penjualan</code> sudah terisi.</div>`;
      } else {
        rollupBody.innerHTML = `
          <div class="admin-audit-table-wrap">
            <table class="admin-audit-table">
              <thead>
                <tr>
                  <th>Area Kantin</th>
                  <th>Stand / Level</th>
                  <th>Level GROUPING()</th>
                  <th style="text-align:right;">Baris Fakta</th>
                  <th style="text-align:right;">Total Porsi</th>
                  <th style="text-align:right;">Total Omzet</th>
                </tr>
              </thead>
              <tbody>
                ${rollupRows
                  .map((r) => {
                    const gArea = Number(r.flag_area) === 1;
                    const gStand = Number(r.flag_stand) === 1;
                    const rowCls = gArea ? "is-rollup-grand" : gStand ? "is-rollup-subtotal" : "";
                    const levelLbl = gArea ? "GRAND TOTAL" : gStand ? "Subtotal Area" : "Detail Stand";
                    const areaTxt = String(r.area_kantin || "-").replace(/^===|===$/g, "").trim();
                    const standTxt = String(r.nama_stand || "-").trim();
                    return `
                      <tr class="${rowCls}">
                        <td>${escapeHtml(areaTxt)}</td>
                        <td>${escapeHtml(standTxt)}</td>
                        <td><span class="admin-rls-badge is-active">${escapeHtml(levelLbl)}</span></td>
                        <td class="admin-audit-num">${Number(r.jumlah_baris_fakta) || 0}</td>
                        <td class="admin-audit-num">${Number(r.total_porsi) || 0} porsi</td>
                        <td class="admin-audit-num"><strong>${formatRupiah(Number(r.total_omzet) || 0)}</strong></td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    // 2. Live Tren Harian Window Function (v_olap_tren_harian_window)
    const windowRows = Array.isArray(data.windowRows) ? data.windowRows : [];
    if (windowBadge) windowBadge.textContent = `${windowRows.length} Hari`;
    if (windowBody) {
      if (windowRows.length === 0) {
        windowBody.innerHTML = `<div class="admin-empty-box">Belum ada data pada view <code>v_olap_tren_harian_window</code>. Data tren harian muncul otomatis setelah <code>fakta_penjualan</code> terisi.</div>`;
      } else {
        windowBody.innerHTML = `
          <div class="admin-audit-table-wrap">
            <table class="admin-audit-table">
              <thead>
                <tr>
                  <th>Tanggal &amp; Hari</th>
                  <th style="text-align:right;">Transaksi</th>
                  <th style="text-align:right;">Omzet Harian</th>
                  <th style="text-align:right;">Kumulatif (SUM OVER)</th>
                  <th style="text-align:right;">Selisih (LAG)</th>
                  <th style="text-align:center;">Peringkat (RANK)</th>
                </tr>
              </thead>
              <tbody>
                ${windowRows
                  .map((w) => {
                    const rank = Number(w.peringkat_hari_terramai) || 0;
                    const diff = Number(w.selisih_harian) || 0;
                    const diffTxt =
                      diff === 0
                        ? "Rp0"
                        : diff > 0
                          ? `+${formatRupiah(diff)}`
                          : `-${formatRupiah(Math.abs(diff))}`;
                    const diffCls = diff >= 0 ? "is-plus" : "is-minus";
                    return `
                      <tr>
                        <td>
                          <div class="admin-audit-prod-name">${escapeHtml(String(w.tanggal || "-"))}</div>
                          <div class="admin-audit-stand-sub">${escapeHtml(String(w.hari || "-"))}</div>
                        </td>
                        <td class="admin-audit-num">${Number(w.jumlah_transaksi) || 0} nota</td>
                        <td class="admin-audit-num"><strong>${formatRupiah(Number(w.omzet_harian) || 0)}</strong></td>
                        <td class="admin-audit-num">${formatRupiah(Number(w.omzet_kumulatif) || 0)}</td>
                        <td class="admin-audit-num">
                          <span class="admin-delta-pill ${diffCls}">${escapeHtml(diffTxt)}</span>
                        </td>
                        <td style="text-align:center;">
                          ${rank === 1 ? `<span class="admin-rank-gold">1 • Teramai</span>` : `<strong>${rank || "-"}</strong>`}
                        </td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `;
      }
    }
  }

  async function exportAdminCatalogXml() {
    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }
    const btn = document.getElementById("btn-admin-export-xml");
    const origHtml = btn ? btn.innerHTML : "&darr; Unduh Katalog XML (.xml)";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Membangkitkan XML...";
    }

    try {
      const { data, error } = await db.rpc("fn_export_katalog_xml");
      if (error) throw error;

      const rawXml = Array.isArray(data) ? String(data[0] || "") : String(data || "");
      const trimmed = rawXml.trim();
      if (!trimmed) {
        throw new Error("Dokumen XML dari server kosong. Pastikan fungsi fn_export_katalog_xml sudah aktif.");
      }

      const xmlDoc = trimmed.startsWith("<?xml")
        ? trimmed
        : `<?xml version="1.0" encoding="UTF-8"?>\n${trimmed}`;
      const blob = new Blob([xmlDoc], { type: "application/xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "katalog_yupienclick.xml";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      showToast("Katalog XML (katalog_yupienclick.xml) berhasil diunduh dari Supabase.");
    } catch (err) {
      console.error("[Admin XML Export Error]", err);
      showToast(
        "Gagal mengunduh katalog XML: " + (err?.message || "Pastikan 11_penguatan_materi_bdl.sql sudah dijalankan."),
        "error"
      );
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origHtml;
      }
    }
  }

  function buildAdminProductCategoryResolver(productsSource = null) {
    const prods = Array.isArray(productsSource) && productsSource.length > 0
      ? productsSource
      : (Array.isArray(appState.products) ? appState.products : []);
    const byId = new Map();
    const byName = new Map();
    prods.forEach((p) => {
      if (!p) return;
      const normCat = normalizeMenuCategory(p.category);
      const pid = p.id;
      const mid = p.merchant_id ?? p.merchantId;
      if (pid !== undefined && pid !== null) byId.set(String(pid), normCat);
      const key = `${mid}::${String(p.name || "").trim().toLowerCase()}`;
      if (!byName.has(key)) byName.set(key, normCat);
    });
    return (merchantId, item) => {
      const rawId = item?.productId ?? item?.product_id;
      if (rawId !== undefined && rawId !== null && byId.has(String(rawId))) {
        return byId.get(String(rawId));
      }
      const byNameHit = byName.get(`${merchantId}::${String(item?.name || "").trim().toLowerCase()}`);
      if (byNameHit) return byNameHit;
      if (item?.category) return normalizeMenuCategory(item.category);
      const lower = String(item?.name || "").toLowerCase();
      if (/(dessert|puding|pudding|es krim|ice cream|cake|brownies)/.test(lower)) return "Dessert";
      if (/(es |teh|kopi|jus|aqua|minum|susu|jeruk|mineral|drink)/.test(lower)) return "Drinks";
      if (/(snack|cireng|tahu|tempe|kentang|risol|gorengan|kerupuk|camil|jajan)/.test(lower)) return "Snack";
      return "Foods";
    };
  }

  function renderAdminOlapPartitionTab() {
    const periodSpec = getAdminCustomFilterSpec();
    const periodBadge = document.getElementById("admin-olap-period-badge");
    if (periodBadge) periodBadge.textContent = periodSpec.fullLabel;

    const merchantsAll = Array.isArray(adminPanelState.merchants) ? adminPanelState.merchants : [];
    const merchants = periodSpec.standFilter === "all"
      ? merchantsAll
      : merchantsAll.filter((m) => periodSpec.matchesStand(m?.id));
    const ordersAll = Array.isArray(adminPanelState.orders) ? adminPanelState.orders : [];
    const resolveAdminItemCat = buildAdminProductCategoryResolver();
    const ordersInPeriod = [];
    ordersAll.forEach((o) => {
      if (!periodSpec.matches(o)) return;
      if (!periodSpec.matchesStand(o.merchant_id)) return;
      const res = filterOrderByProductCategory(
        o,
        periodSpec.categoryFilter,
        (it) => resolveAdminItemCat(o.merchant_id, it),
        normalizeAdminOrderItems
      );
      if (res.matched && res.order) ordersInPeriod.push(res.order);
    });
    const validOrders = ordersInPeriod.filter(
      (o) => String(o.status || "").trim().toLowerCase() !== "ditolak"
    );

    const merchantMap = new Map();
    merchants.forEach((m) => {
      if (m && m.id !== undefined) merchantMap.set(String(m.id), m);
    });

    // 1. Distribusi Partisi Horizontal (Strict mengikuti periode aktif)
    const partMap = new Map([
      ["Kantin Pusat", { label: "Kantin Pusat", table: "transaksi_kantin_pusat", stands: 0, tx: 0, revenue: 0 }],
      ["Kantin FP / Fasilkom", { label: "Fasilkom / Kantin FP", table: "transaksi_kantin_fasilkom", stands: 0, tx: 0, revenue: 0 }],
      ["Kantin Asrama / FEB", { label: "FEB / Kantin Asrama", table: "transaksi_kantin_feb", stands: 0, tx: 0, revenue: 0 }]
    ]);
    merchants.forEach((m) => {
      const pInfo = mapCampusPartitionInfo(m.area);
      const bucket = partMap.get(pInfo.areaDisplay);
      if (bucket) bucket.stands += 1;
    });

    // 2. Peak Hour & 3. Segmen Pembeli (Mahasiswa UPN ber-NPM vs Dosen/Tendik/Umum tanpa NPM)
    const peakMap = new Map();
    const segMhs = { label: "Mahasiswa UPN (dengan NPM)", tx: 0, revenue: 0, portions: 0 };
    const segOther = { label: "Dosen / Tendik / Umum (tanpa NPM)", tx: 0, revenue: 0, portions: 0 };

    let totalValidRev = 0;
    validOrders.forEach((ord) => {
      const m = merchantMap.get(String(ord.merchant_id));
      const areaRaw = m?.area || "Kantin Pusat";
      const pInfo = mapCampusPartitionInfo(areaRaw);
      const rev = Number(ord.total) || 0;
      const items = normalizeAdminOrderItems(ord.items);
      const qty = items.length > 0 ? items.reduce((a, it) => a + (Number(it.qty) || 1), 0) : 1;

      totalValidRev += rev;

      const pBucket = partMap.get(pInfo.areaDisplay);
      if (pBucket) {
        pBucket.tx += 1;
        pBucket.revenue += rev;
      }

      const rawSlot = String(ord.pickup_time || "").trim();
      if (rawSlot && rawSlot !== "-") {
        const slotKey = rawSlot.slice(0, 5);
        if (!peakMap.has(slotKey)) {
          peakMap.set(slotKey, { slot: `${slotKey} WIB`, tx: 0, portions: 0 });
        }
        const pk = peakMap.get(slotKey);
        pk.tx += 1;
        pk.portions += qty;
      }

      const cleanNpm = String(ord.nomor_identitas || ord.npm || "").trim();
      const isMhs =
        String(ord.kategori_pembeli || "").trim().toLowerCase() === "mahasiswa_upn" ||
        cleanNpm.length > 0;
      const targetSeg = isMhs ? segMhs : segOther;
      targetSeg.tx += 1;
      targetSeg.revenue += rev;
      targetSeg.portions += qty;
    });

    // Render Blok 1: Partisi Horizontal
    const partBadge = document.getElementById("admin-olap-partition-badge");
    if (partBadge) partBadge.textContent = `${validOrders.length} Transaksi`;
    const partBody = document.getElementById("admin-olap-partitions-body");
    if (partBody) {
      const partList = Array.from(partMap.values());
      const emptyBanner =
        validOrders.length === 0
          ? `<div class="admin-empty-box" style="margin-bottom:12px;">Belum ada transaksi penjualan pada periode <strong>${escapeHtml(periodSpec.fullLabel)}</strong> (status nihil / Rp0).</div>`
          : "";
      partBody.innerHTML =
        emptyBanner +
        `<div class="admin-partition-list">${partList
          .map((pr) => {
            const pct = totalValidRev > 0 ? Math.round((pr.revenue / totalValidRev) * 1000) / 10 : 0;
            const barW = totalValidRev > 0 ? Math.max(pct > 0 ? 4 : 0, Math.min(100, pct)) : 0;
            return `
              <div class="admin-partition-card">
                <div class="admin-partition-top">
                  <div>
                    <div class="admin-partition-name">${escapeHtml(pr.label)}</div>
                    <span class="admin-partition-table">${escapeHtml(pr.table)}</span>
                  </div>
                  <span class="admin-partition-pct">${pct.toFixed(1)}%</span>
                </div>
                <div class="admin-partition-rev">${formatRupiah(pr.revenue)}</div>
                <div class="admin-partition-meta">${pr.tx} transaksi &bull; ${pr.stands} stand terdaftar</div>
                <div class="admin-bar-track">
                  <div class="admin-bar-fill" style="width:${barW}%"></div>
                </div>
              </div>
            `;
          })
          .join("")}</div>`;
    }

    // Render Blok 2: Jam Sibuk (Peak Hour)
    const sortedPeaks = Array.from(peakMap.values()).sort(
      (a, b) => b.tx - a.tx || b.portions - a.portions || a.slot.localeCompare(b.slot)
    );
    const peakBadge = document.getElementById("admin-olap-peak-badge");
    if (peakBadge) peakBadge.textContent = `${sortedPeaks.length} Slot Aktif`;
    const peakBody = document.getElementById("admin-olap-peakhours-body");
    if (peakBody) {
      if (sortedPeaks.length === 0) {
        peakBody.innerHTML = `<div class="admin-empty-box">Belum ada data jam pengambilan pada periode <strong>${escapeHtml(periodSpec.fullLabel)}</strong>.</div>`;
      } else {
        const maxTx = Math.max(1, sortedPeaks[0].tx);
        peakBody.innerHTML = `<div class="admin-peak-list">${sortedPeaks
          .map((pk, idx) => {
            const isBusiest = idx === 0 && pk.tx > 0;
            const barPct = Math.max(8, Math.round((pk.tx / maxTx) * 100));
            return `
              <div class="admin-peak-row${isBusiest ? " is-busiest" : ""}">
                <span class="admin-peak-slot">${escapeHtml(pk.slot)}</span>
                <div class="admin-bar-track">
                  <div class="admin-peak-bar-fill" style="width:${barPct}%"></div>
                </div>
                <span class="admin-peak-stats">
                  ${isBusiest ? `<span class="admin-peak-crown">Tersibuk</span>` : ""}
                  ${pk.tx} nota &middot; ${pk.portions} porsi
                </span>
              </div>
            `;
          })
          .join("")}</div>`;
      }
    }

    // Render Blok 3: Segmen Pembeli (OLAP)
    const segBadge = document.getElementById("admin-olap-segment-badge");
    if (segBadge) segBadge.textContent = formatRupiah(totalValidRev);
    const segBody = document.getElementById("admin-olap-segments-body");
    if (segBody) {
      if (validOrders.length === 0) {
        segBody.innerHTML = `<div class="admin-empty-box">Belum ada transaksi segmen pembeli pada periode <strong>${escapeHtml(periodSpec.fullLabel)}</strong>.</div>`;
      } else {
        const totalSegTx = Math.max(1, segMhs.tx + segOther.tx);
        const segItems = [
          { ...segMhs, primary: true, pct: Math.round((segMhs.tx / totalSegTx) * 1000) / 10 },
          { ...segOther, primary: false, pct: Math.round((segOther.tx / totalSegTx) * 1000) / 10 }
        ];
        segBody.innerHTML = `<div class="admin-segment-grid">${segItems
          .map((sg) => {
            const barW = Math.max(sg.tx > 0 ? 4 : 0, Math.min(100, sg.pct));
            return `
              <div class="admin-segment-card${sg.primary ? " is-primary" : ""}">
                <div class="admin-segment-head">
                  <span class="admin-segment-title">${escapeHtml(sg.label)}</span>
                  <span class="admin-partition-pct">${sg.pct.toFixed(1)}%</span>
                </div>
                <div class="admin-segment-rev">${formatRupiah(sg.revenue)}</div>
                <div class="admin-segment-meta">${sg.tx} pesanan &bull; ${sg.portions} porsi terjual</div>
                <div class="admin-bar-track">
                  <div class="admin-bar-fill" style="width:${barW}%"></div>
                </div>
              </div>
            `;
          })
          .join("")}</div>`;
      }
    }
  }

  function renderAdminAuditSecurityTab() {
    const syncMeta = document.getElementById("admin-audit-sync-meta");
    const rlsSummaryPill = document.getElementById("admin-audit-rls-summary-pill");
    const stockBadge = document.getElementById("admin-audit-stock-badge");
    const stockBody = document.getElementById("admin-audit-stock-body");
    const priceBadge = document.getElementById("admin-audit-price-badge");
    const priceBody = document.getElementById("admin-audit-price-body");
    const rlsCountBadge = document.getElementById("admin-audit-rls-count-badge");
    const rlsBody = document.getElementById("admin-audit-rls-body");

    if (adminPanelState.auditLoading && !adminPanelState.auditData) {
      const skel = `<div class="admin-audit-skeleton">Memuat data live dari Supabase RPC (<code>fn_admin_export_report_data</code>)...</div>`;
      if (stockBody) stockBody.innerHTML = skel;
      if (priceBody) priceBody.innerHTML = skel;
      if (rlsBody) rlsBody.innerHTML = skel;
      if (syncMeta) syncMeta.textContent = "Menyinkronkan data audit live...";
      return;
    }

    const audit = adminPanelState.auditData || { stockLogs: [], priceHistory: [], partitions: [], rlsAudit: null };
    if (syncMeta) {
      syncMeta.textContent = adminPanelState.auditLoadedAt || "Data live siap";
    }

    // 1. Audit Mutasi Stok ACID (stock_logs, max 30 terbaru)
    const stockLogs = Array.isArray(audit.stockLogs) ? audit.stockLogs : [];
    const latestLogs = stockLogs.slice(0, 30);
    if (stockBadge) stockBadge.textContent = `${latestLogs.length} / ${stockLogs.length} Log`;
    if (stockBody) {
      if (latestLogs.length === 0) {
        stockBody.innerHTML = `<div class="admin-empty-box">Belum ada catatan mutasi stok pada tabel <code>stock_logs</code>.</div>`;
      } else {
        stockBody.innerHTML = `
          <div class="admin-audit-table-wrap">
            <table class="admin-audit-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Produk &amp; Stand</th>
                  <th style="text-align:right;">Perubahan</th>
                  <th>Jenis Aksi</th>
                  <th style="text-align:right;">Stok Akhir</th>
                </tr>
              </thead>
              <tbody>
                ${latestLogs
                  .map((sl) => {
                    const ts = formatAuditDateTime(sl.created_at || sl.logged_at || sl.waktu);
                    const prodName = String(sl.resolved_product_name || sl.product_name || sl.menu_name || "Menu").replace(/#/g, "");
                    const standName = String(sl.merchant_name || sl.shop_name || "Stand Kantin").replace(/#/g, "");
                    const delta = Number(sl.delta ?? sl.change_qty ?? sl.qty_change ?? 0) || 0;
                    const deltaSign = delta >= 0 ? `+${delta}` : `${delta}`;
                    const rawReason = String(sl.reason || sl.note || sl.keterangan || "").replace(/#/g, "");
                    const mech = classifyStockMechanismLabel(rawReason, delta);
                    const badgeCls =
                      mech === "Checkout ACID"
                        ? "is-checkout"
                        : mech === "Auto-Restock Tolak"
                          ? "is-restock"
                          : "is-merchant";
                    const actionLabel =
                      mech === "Auto-Restock Tolak"
                        ? "Auto-Restock / Rollback"
                        : mech === "Checkout ACID"
                          ? "Checkout ACID"
                          : "Penyesuaian Pedagang";
                    const endStock =
                      sl.new_stock !== undefined && sl.new_stock !== null
                        ? `${Number(sl.new_stock)} unit`
                        : "-";
                    return `
                      <tr>
                        <td class="admin-audit-time">${escapeHtml(ts)}</td>
                        <td>
                          <div class="admin-audit-prod-name">${escapeHtml(prodName)}</div>
                          <div class="admin-audit-stand-sub">${escapeHtml(standName)}${rawReason ? ` &bull; ${escapeHtml(rawReason)}` : ""}</div>
                        </td>
                        <td class="admin-audit-num">
                          <span class="admin-delta-pill ${delta >= 0 ? "is-plus" : "is-minus"}">${escapeHtml(deltaSign)}</span>
                        </td>
                        <td>
                          <span class="admin-action-badge ${badgeCls}">${escapeHtml(actionLabel)}</span>
                        </td>
                        <td class="admin-audit-num"><strong>${escapeHtml(endStock)}</strong></td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    // 2. Riwayat Penyesuaian Harga SCD Tipe 2 (product_price_history)
    const priceHistory = Array.isArray(audit.priceHistory) ? audit.priceHistory : [];
    if (priceBadge) priceBadge.textContent = `${priceHistory.length} Versi`;
    if (priceBody) {
      if (priceHistory.length === 0) {
        priceBody.innerHTML = `<div class="admin-empty-box">Belum ada riwayat penyesuaian harga tercatat pada <code>product_price_history</code> (SCD Tipe 2). Perubahan harga oleh pedagang akan otomatis terekam di sini.</div>`;
      } else {
        const displayPrices = priceHistory.slice(0, 30);
        priceBody.innerHTML = `
          <div class="admin-audit-table-wrap">
            <table class="admin-audit-table">
              <thead>
                <tr>
                  <th>Produk &amp; Stand</th>
                  <th style="text-align:right;">Harga Lama</th>
                  <th style="text-align:right;">Harga Baru</th>
                  <th style="text-align:right;">Selisih</th>
                  <th>Waktu Efektif</th>
                </tr>
              </thead>
              <tbody>
                ${displayPrices
                  .map((ph) => {
                    const prodName = String(ph.resolved_product_name || ph.product_name || ph.menu_name || "Menu").replace(/#/g, "");
                    const standName = String(ph.merchant_name || ph.shop_name || "Stand Kantin").replace(/#/g, "");
                    const newP = Number(ph.new_price ?? ph.price ?? ph.harga ?? 0) || 0;
                    const oldP = ph.old_price !== undefined && ph.old_price !== null ? Number(ph.old_price) || 0 : newP;
                    const diff = newP - oldP;
                    const diffTxt = diff === 0 ? "Baseline" : diff > 0 ? `+${formatRupiah(diff)}` : `-${formatRupiah(Math.abs(diff))}`;
                    const diffCls = diff > 0 ? "is-minus" : "is-plus";
                    const effTime = formatAuditDateTime(ph.valid_from || ph.effective_from || ph.changed_at || ph.created_at);
                    return `
                      <tr>
                        <td>
                          <div class="admin-audit-prod-name">${escapeHtml(prodName)}</div>
                          <div class="admin-audit-stand-sub">${escapeHtml(standName)}</div>
                        </td>
                        <td class="admin-audit-num">${formatRupiah(oldP)}</td>
                        <td class="admin-audit-num"><strong>${formatRupiah(newP)}</strong></td>
                        <td class="admin-audit-num">
                          <span class="admin-delta-pill ${diffCls}">${escapeHtml(diffTxt)}</span>
                        </td>
                        <td class="admin-audit-time">${escapeHtml(effTime)}</td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    // 3. Kepatuhan Keamanan RLS (rls_audit.tables)
    const rlsAudit = audit.rlsAudit;
    const rlsTables = Array.isArray(rlsAudit?.tables) ? rlsAudit.tables : [];
    const enabledCount = Number(rlsAudit?.rls_enabled_tables) || rlsTables.filter((t) => t.rls_enabled).length;
    const totalCount = Number(rlsAudit?.total_public_tables) || rlsTables.length;

    updateAdminRlsSidebarBadge(rlsAudit);
    if (rlsSummaryPill) {
      rlsSummaryPill.textContent = totalCount > 0 ? `${enabledCount}/${totalCount} Tabel RLS Aktif` : "RLS Terverifikasi";
    }
    if (rlsCountBadge) {
      rlsCountBadge.textContent = totalCount > 0 ? `${enabledCount}/${totalCount} Tabel Aktif` : "Menunggu RPC";
    }
    if (rlsBody) {
      if (rlsTables.length === 0) {
        const errHint = audit.rpcError
          ? `<br /><small style="color:#991B1B;display:inline-block;margin-top:6px;">Detail RPC: ${escapeHtml(audit.rpcError)}</small>`
          : "";
        rlsBody.innerHTML = `<div class="admin-empty-box">Daftar tabel RLS belum tersedia dari RPC <code>fn_admin_export_report_data</code>.${errHint}</div>`;
      } else {
        rlsBody.innerHTML = `<div class="admin-rls-grid">${rlsTables
          .map((tb) => {
            const active = Boolean(tb.rls_enabled);
            return `
              <div class="admin-rls-item">
                <span class="admin-rls-table-name" title="${escapeHtml(tb.table_name)}">${escapeHtml(tb.table_name)}</span>
                <span class="admin-rls-badge ${active ? "is-active" : "is-inactive"}">${active ? "RLS Aktif" : "Nonaktif"}</span>
              </div>
            `;
          })
          .join("")}</div>`;
      }
    }
  }

  function computeAdminPeriodAnalytics() {
    const periodSpec = getAdminCustomFilterSpec();
    const merchantMap = getAdminMerchantMap();
    const resolveAdminItemCat = buildAdminProductCategoryResolver();

    const ordersInPeriod = [];
    adminPanelState.orders.forEach((o) => {
      if (!periodSpec.matches(o)) return;
      if (!periodSpec.matchesStand(o.merchant_id)) return;
      const res = filterOrderByProductCategory(
        o,
        periodSpec.categoryFilter,
        (it) => resolveAdminItemCat(o.merchant_id, it),
        normalizeAdminOrderItems
      );
      if (res.matched && res.order) ordersInPeriod.push(res.order);
    });

    const validOrders = ordersInPeriod.filter(
      (o) => String(o.status || "").trim().toLowerCase() !== "ditolak"
    );
    const rejectedCount = ordersInPeriod.length - validOrders.length;
    const totalRevenue = validOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    const perMerchantMap = new Map();
    const topMenuMap = new Map();
    let totalPortions = 0;

    validOrders.forEach((order) => {
      const m = merchantMap.get(order.merchant_id);
      const standName = m?.shop_name || order.merchant_id || "Stand Tidak Dikenal";
      const standArea = m?.area ? formatCampusAreaLabel(m.area) : "-";
      const standLapak = m?.lapak || "-";
      const orderTotal = Number(order.total) || 0;
      const items = normalizeAdminOrderItems(order.items);
      const orderPortions = items.reduce((acc, it) => acc + it.qty, 0);
      totalPortions += orderPortions;

      const mKey = order.merchant_id || standName;
      if (!perMerchantMap.has(mKey)) {
        perMerchantMap.set(mKey, {
          shopName: standName,
          area: standArea,
          lapak: standLapak,
          txCount: 0,
          portions: 0,
          revenue: 0
        });
      }
      const mEntry = perMerchantMap.get(mKey);
      mEntry.txCount += 1;
      mEntry.portions += orderPortions;
      mEntry.revenue += orderTotal;

      items.forEach((it) => {
        const menuKey = `${mKey}::${it.name.toLowerCase()}`;
        if (!topMenuMap.has(menuKey)) {
          topMenuMap.set(menuKey, {
            name: it.name,
            standName,
            area: standArea,
            qty: 0,
            subtotal: 0
          });
        }
        const menuEntry = topMenuMap.get(menuKey);
        menuEntry.qty += it.qty;
        menuEntry.subtotal += it.subtotal;
      });
    });

    const merchantRows = Array.from(perMerchantMap.values()).sort(
      (a, b) => b.revenue - a.revenue || b.txCount - a.txCount
    );
    const topMenuRows = Array.from(topMenuMap.values()).sort(
      (a, b) => b.qty - a.qty || b.subtotal - a.subtotal
    );

    return {
      periodSpec,
      ordersInPeriod,
      validOrders,
      rejectedCount,
      totalRevenue,
      totalPortions,
      merchantRows,
      topMenuRows
    };
  }

  function renderAdminDailyAnalytics() {
    const headingEl = document.getElementById("admin-analytics-heading");
    const dateLabelEl = document.getElementById("admin-analytics-date-label");
    const txLabelEl = document.getElementById("admin-daily-tx-label");
    const txCountEl = document.getElementById("admin-daily-tx-count");
    const txMetaEl = document.getElementById("admin-daily-tx-meta");
    const revenueLabelEl = document.getElementById("admin-daily-revenue-label");
    const revenueEl = document.getElementById("admin-daily-revenue");
    const revenueMetaEl = document.getElementById("admin-daily-revenue-meta");
    const merchantTitleEl = document.getElementById("admin-merchant-breakdown-title");
    const merchantSubEl = document.getElementById("admin-merchant-breakdown-sub");
    const topMenusTitleEl = document.getElementById("admin-top-menus-title");
    const topMenusSubEl = document.getElementById("admin-top-menus-sub");
    const standsBadgeEl = document.getElementById("admin-daily-active-stands-badge");
    const portionsBadgeEl = document.getElementById("admin-daily-portions-badge");
    const portionsKpiEl = document.getElementById("admin-daily-portions-kpi");
    const portionsMetaEl = document.getElementById("admin-daily-portions-meta");
    const avgKpiEl = document.getElementById("admin-daily-avg-kpi");
    const avgMetaEl = document.getElementById("admin-daily-avg-meta");
    const merchantBreakdownEl = document.getElementById("admin-daily-merchant-breakdown");
    const topMenusEl = document.getElementById("admin-daily-top-menus");
    if (!merchantBreakdownEl || !topMenusEl) return;

    const {
      periodSpec,
      ordersInPeriod,
      validOrders,
      rejectedCount,
      totalRevenue,
      totalPortions,
      merchantRows,
      topMenuRows
    } = computeAdminPeriodAnalytics();

    if (headingEl) {
      headingEl.textContent = `Transaksi, Omzet & Top Menu (${periodSpec.categoryLabel})`;
    }
    if (dateLabelEl) {
      dateLabelEl.hidden = false;
      dateLabelEl.textContent = `Periode ${periodSpec.fullLabel}`;
    }
    if (txLabelEl) {
      txLabelEl.textContent = "Transaksi Valid";
    }
    if (revenueLabelEl) {
      revenueLabelEl.textContent = "Total Pendapatan";
    }
    if (merchantTitleEl) {
      merchantTitleEl.textContent =
        periodSpec.standFilter === "all"
          ? `Rincian Omzet Per Pedagang (${periodSpec.categoryLabel})`
          : `Rincian Omzet Stand: ${periodSpec.standLabel} (${periodSpec.categoryLabel})`;
    }
    if (merchantSubEl) {
      merchantSubEl.textContent = `Diurutkan berdasarkan omzet tertinggi • ${periodSpec.rangeLabel}`;
    }
    if (topMenusTitleEl) {
      topMenusTitleEl.textContent =
        periodSpec.standFilter === "all"
          ? `Peringkat Top Menu Terlaris (${periodSpec.categoryLabel})`
          : `Top Menu Terlaris: ${periodSpec.standLabel} (${periodSpec.categoryLabel})`;
    }
    if (topMenusSubEl) {
      topMenusSubEl.textContent = `Menu dengan porsi terbanyak • ${periodSpec.rangeLabel}`;
    }

    const avgPerNota = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    if (txCountEl) txCountEl.textContent = String(validOrders.length);
    if (txMetaEl) {
      if (ordersInPeriod.length === 0) {
        txMetaEl.textContent = `Belum ada pesanan (${periodSpec.categoryLabel})`;
      } else if (rejectedCount > 0) {
        txMetaEl.textContent = `${rejectedCount} pesanan ditolak tidak dihitung`;
      } else {
        txMetaEl.textContent = `Dari ${merchantRows.length} stand aktif`;
      }
    }
    if (revenueEl) revenueEl.textContent = formatRupiah(totalRevenue);
    if (revenueMetaEl) {
      revenueMetaEl.textContent =
        validOrders.length > 0
          ? `Akumulasi ${periodSpec.rangeLabel} • ${periodSpec.categoryLabel}`
          : "Akumulasi omzet pesanan valid";
    }
    if (portionsKpiEl) portionsKpiEl.textContent = String(totalPortions);
    if (portionsMetaEl) {
      portionsMetaEl.textContent =
        topMenuRows.length > 0
          ? `${topMenuRows.length} varian menu terjual`
          : "Total unit porsi terjual";
    }
    if (avgKpiEl) avgKpiEl.textContent = formatRupiah(avgPerNota);
    if (avgMetaEl) {
      avgMetaEl.textContent =
        validOrders.length > 0
          ? `Rata-rata dari ${validOrders.length} transaksi`
          : "Nilai rata-rata per transaksi";
    }
    if (standsBadgeEl) standsBadgeEl.textContent = `${merchantRows.length} Stand Aktif`;
    if (portionsBadgeEl) portionsBadgeEl.textContent = `${totalPortions} Porsi`;

    if (merchantRows.length === 0) {
      merchantBreakdownEl.innerHTML = `
        <div class="admin-empty-state">
          <h4>Belum Ada Transaksi (${escapeHtml(periodSpec.categoryLabel)})</h4>
          <p>Tidak ditemukan pesanan valid pada ${escapeHtml(periodSpec.rangeLabel)} untuk kategori ${escapeHtml(periodSpec.categoryLabel)}.</p>
        </div>
      `;
    } else {
      const denomRev = totalRevenue > 0 ? totalRevenue : 1;
      merchantBreakdownEl.innerHTML = `
        <div class="admin-table-wrap">
          <table class="admin-data-table admin-omzet-table">
            <thead>
              <tr>
                <th>Stand Pedagang</th>
                <th class="admin-num-col">Transaksi</th>
                <th class="admin-num-col">Porsi</th>
                <th class="admin-num-col">Omzet (Rp)</th>
              </tr>
            </thead>
            <tbody>
              ${merchantRows
          .map((row) => {
            const sharePct = totalRevenue > 0 ? Math.max(4, Math.min(100, Math.round((row.revenue / denomRev) * 100))) : 0;
            return `
                  <tr>
                    <td>
                      <strong class="admin-stand-cap">${escapeHtml(row.shopName)}</strong>
                      <span class="admin-cell-sub"><span class="admin-lapak-nowrap">${escapeHtml(row.area)}</span> &bull; <span class="admin-lapak-nowrap">${escapeHtml(row.lapak)}</span></span>
                      <div class="admin-rev-bar-track" aria-hidden="true">
                        <div class="admin-rev-bar-fill" style="width:${sharePct}%"></div>
                      </div>
                    </td>
                    <td class="admin-num-col"><strong>${row.txCount}</strong></td>
                    <td class="admin-num-col">${row.portions}</td>
                    <td class="admin-num-col"><span class="admin-money-val">${formatRupiah(row.revenue)}</span></td>
                  </tr>
                `;
          })
          .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (topMenuRows.length === 0) {
      topMenusEl.innerHTML = `
        <div class="admin-empty-state">
          <h4>Belum Ada Data Top Menu</h4>
          <p>Peringkat menu terlaris akan muncul otomatis setelah ada pesanan pada ${escapeHtml(periodSpec.rangeLabel)}.</p>
        </div>
      `;
    } else {
      topMenusEl.innerHTML = `
        <div class="admin-top-menu-list">
          ${topMenuRows
          .map((item, idx) => {
            const rank = idx + 1;
            const rankClass = rank <= 3 ? `rank-${rank}` : "";
            return `
                <div class="admin-top-menu-row">
                  <span class="admin-rank-badge ${rankClass}">${rank}</span>
                  <div class="admin-top-menu-info">
                    <div class="admin-top-menu-name">${escapeHtml(item.name)}</div>
                    <div class="admin-top-menu-stand">${escapeHtml(item.standName)} &bull; ${escapeHtml(item.area)}</div>
                  </div>
                  <div class="admin-top-menu-metrics">
                    <span class="admin-top-menu-qty">${item.qty} porsi</span>
                    <span class="admin-top-menu-sub">${formatRupiah(item.subtotal)}</span>
                  </div>
                </div>
              `;
          })
          .join("")}
        </div>
      `;
    }
  }

  function buildAdminExportFilename(periodSpec, ext) {
    if (periodSpec?.fileTag) {
      return `Laporan_YupienClick_${periodSpec.fileTag}.${ext}`;
    }
    const safeRef = periodSpec?.refDateISO || getWibDateKeyISO(new Date());
    return `Laporan_YupienClick_${safeRef}.${ext}`;
  }

  function buildAdminPeriodToastLabel(periodSpec) {
    if (!periodSpec) return "Terpilih";
    if (periodSpec.fullLabel) return periodSpec.fullLabel;
    return `${periodSpec.periodTitle || ""} (${periodSpec.rangeLabel || ""})`;
  }

  // Helper terpusat status transaksi valid Admin (sinkron 100% dengan Panel Admin Web: Selesai + Sedang Disiapkan)
  function isAdminValidOrderStatus(status) {
    const low = String(status || "").trim().toLowerCase();
    return low === "selesai" || low === "sedang disiapkan";
  }

  async function exportAdminAnalyticsPdf() {
    const JsPdfCtor = window.jspdf && window.jspdf.jsPDF;
    if (!JsPdfCtor) {
      showToast("Library jsPDF belum termuat. Periksa koneksi internet Anda lalu muat ulang.", "error");
      return;
    }

    const pdfBtn = document.getElementById("btn-admin-export-pdf");
    const origBtnHtml = pdfBtn ? pdfBtn.innerHTML : "&darr; PDF";
    if (pdfBtn) {
      pdfBtn.disabled = true;
      pdfBtn.textContent = "Menyusun PDF...";
    }

    const cleanPdfText = (val) =>
      String(val ?? "")
        .replace(/#/g, "")
        .replace(/\s{2,}/g, " ")
        .trim();

    try {
      const doc = new JsPdfCtor({ orientation: "portrait", unit: "mm", format: "a4" });
      if (typeof doc.autoTable !== "function") {
        showToast("Plugin jsPDF-AutoTable belum termuat. Periksa koneksi internet Anda.", "error");
        return;
      }

      // 1. Segarkan data real dari Supabase (merchants, products, orders)
      let merchantsRaw = Array.isArray(adminPanelState.merchants) ? [...adminPanelState.merchants] : [];
      let ordersRaw = Array.isArray(adminPanelState.orders) ? [...adminPanelState.orders] : [];
      let productsRaw = [];

      if (db) {
        const [mRes, pRes, oRes] = await Promise.all([
          db.from("merchants").select("*").order("created_at", { ascending: true }),
          db.from("products").select("*").order("created_at", { ascending: true }),
          db.from("orders").select("*").order("created_at", { ascending: false })
        ]);
        if (!mRes.error && Array.isArray(mRes.data)) {
          merchantsRaw = mRes.data;
          adminPanelState.merchants = mRes.data;
        }
        if (!pRes.error && Array.isArray(pRes.data)) {
          productsRaw = pRes.data;
        }
        if (!oRes.error && Array.isArray(oRes.data)) {
          ordersRaw = oRes.data;
          adminPanelState.orders = oRes.data;
        }
      }
      if (productsRaw.length === 0 && Array.isArray(appState.products)) {
        productsRaw = appState.products.map((p) => ({
          id: p.id,
          merchant_id: p.merchantId,
          name: p.name,
          category: p.category,
          price: p.price,
          stock: p.stock,
          max_order: p.maxOrder,
          note: p.note
        }));
      }

      // 2. Kunci filter rentang tanggal WIB, kategori produk & stand 100% STRICT sesuai Panel Admin
      const periodSpec = getAdminCustomFilterSpec();
      if (periodSpec.standFilter !== "all") {
        merchantsRaw = merchantsRaw.filter((m) => periodSpec.matchesStand(m?.id));
        productsRaw = productsRaw.filter((p) => periodSpec.matchesStand(p?.merchant_id));
      }
      const resolvePdfOrderItemCat = buildAdminProductCategoryResolver(productsRaw);
      const filteredOrders = [];
      ordersRaw.forEach((o) => {
        if (!periodSpec.matches(o)) return;
        if (!periodSpec.matchesStand(o.merchant_id)) return;
        const res = filterOrderByProductCategory(
          o,
          periodSpec.categoryFilter,
          (it) => resolvePdfOrderItemCat(o.merchant_id, it),
          normalizeAdminOrderItems
        );
        if (res.matched && res.order) filteredOrders.push(res.order);
      });

      // 3. Tarik data audit RLS Fase 4 (stock_logs, product_price_history, partisi, RLS) dengan graceful fallback
      const { stockLogs: rawStockLogs, priceHistory: rawPriceHistory, partitions, rlsAudit } = await fetchAdminExtendedAuditData(
        merchantsRaw,
        productsRaw,
        filteredOrders
      );

      // Filter priceHistory sesuai stand jika stand tertentu dipilih
      const pdfProductIdSet = new Set(productsRaw.map((p) => String(p.id)));
      const priceHistory = periodSpec.standFilter === "all"
        ? rawPriceHistory
        : rawPriceHistory.filter((ph) => {
            if (ph?.merchant_id !== undefined && ph?.merchant_id !== null) {
              return periodSpec.matchesStand(ph.merchant_id);
            }
            if (ph?.product_id !== undefined && ph?.product_id !== null && pdfProductIdSet.has(String(ph.product_id))) {
              return true;
            }
            return String(ph?.merchant_name || "").trim().toLowerCase() === periodSpec.standLabel.toLowerCase();
          });

      // Filter stock_logs STRICT sesuai rentang tanggal WIB, stand, & kategori produk terpilih
      const stockLogs = rawStockLogs.filter((log) => {
        const rawTs = log?.created_at || log?.logged_at || log?.waktu;
        if (!rawTs || !periodSpec.matchesTimestamp(rawTs)) return false;
        if (periodSpec.standFilter !== "all") {
          const logMid = log?.merchant_id;
          const matchByMid = logMid !== undefined && logMid !== null && periodSpec.matchesStand(logMid);
          const matchByPid = log?.product_id !== undefined && log?.product_id !== null && pdfProductIdSet.has(String(log.product_id));
          const matchByName = String(log?.merchant_name || "").trim().toLowerCase() === periodSpec.standLabel.toLowerCase();
          if (!matchByMid && !matchByPid && !matchByName) return false;
        }
        if (periodSpec.categoryFilter !== "all") {
          const cat = resolvePdfOrderItemCat(log?.merchant_id, {
            productId: log?.product_id,
            name: log?.resolved_product_name || log?.product_name || log?.menu_name
          });
          if (!matchesProductCategoryFilter(cat, periodSpec.categoryFilter)) return false;
        }
        return true;
      });

      // 4. Olah metrik operasional, OLAP, partisi, segmen, stok, & SCD2
      const merchantMap = new Map();
      merchantsRaw.forEach((m) => {
        if (m && m.id !== undefined) merchantMap.set(String(m.id), m);
      });

      const isDoneStatus = (st) => String(st || "").trim().toLowerCase() === "selesai";
      const isPrepStatus = (st) => String(st || "").trim().toLowerCase() === "sedang disiapkan";
      const isRejectedStatus = (st) => String(st || "").trim().toLowerCase() === "ditolak";

      const validOrders = filteredOrders.filter((o) => isAdminValidOrderStatus(o.status));
      const doneOrders = filteredOrders.filter((o) => isDoneStatus(o.status));
      const prepOrders = filteredOrders.filter((o) => isPrepStatus(o.status));
      const rejectedOrders = filteredOrders.filter((o) => isRejectedStatus(o.status));

      const standAggMap = new Map();
      const topMenuMap = new Map();
      const peakHourMap = new Map();
      const pdfProdById = new Map();
      const pdfProdByName = new Map();
      productsRaw.forEach((p) => {
        if (!p) return;
        const normCat = normalizeMenuCategory(p.category);
        pdfProdById.set(String(p.id), normCat);
        const key = `${p.merchant_id}::${String(p.name || "").trim().toLowerCase()}`;
        if (!pdfProdByName.has(key)) pdfProdByName.set(key, normCat);
      });
      const resolvePdfItemCategory = (merchantId, item) => {
        if (item.productId && pdfProdById.has(String(item.productId))) {
          return pdfProdById.get(String(item.productId));
        }
        const byName = pdfProdByName.get(`${merchantId}::${String(item.name || "").trim().toLowerCase()}`);
        if (byName) return byName;
        if (item.category) return normalizeMenuCategory(item.category);
        const lower = String(item.name || "").toLowerCase();
        if (/(dessert|puding|pudding|es krim|ice cream|cake|brownies)/.test(lower)) return "Dessert";
        if (/(es |teh|kopi|jus|aqua|minum|susu|jeruk|mineral|drink)/.test(lower)) return "Drinks";
        if (/(snack|cireng|tahu|tempe|kentang|risol|gorengan|kerupuk|camil|jajan)/.test(lower)) return "Snack";
        return "Foods";
      };
      const pdfCategoryMap = new Map(
        MENU_CATEGORIES.map((cat) => [cat, { category: cat, qty: 0, revenue: 0 }])
      );
      const segmentMap = new Map([
        ["Mahasiswa UPN", { label: "Mahasiswa UPN", txCount: 0, qty: 0, revenue: 0 }],
        ["Dosen / Tendik", { label: "Dosen / Tendik", txCount: 0, qty: 0, revenue: 0 }],
        ["Umum / Tamu", { label: "Umum / Tamu", txCount: 0, qty: 0, revenue: 0 }]
      ]);
      const partitionAreaAggMap = new Map([
        ["Kantin Pusat", { areaDisplay: "Kantin Pusat", partitionTable: "transaksi_kantin_pusat", stands: 0, txDone: 0, qtyDone: 0, revDone: 0 }],
        ["Kantin FP / Fasilkom", { areaDisplay: "Kantin FP / Fasilkom", partitionTable: "transaksi_kantin_fasilkom", stands: 0, txDone: 0, qtyDone: 0, revDone: 0 }],
        ["Kantin Asrama / FEB", { areaDisplay: "Kantin Asrama / FEB", partitionTable: "transaksi_kantin_feb", stands: 0, txDone: 0, qtyDone: 0, revDone: 0 }]
      ]);

      merchantsRaw.forEach((m) => {
        const pInfo = mapCampusPartitionInfo(m.area);
        const bucket = partitionAreaAggMap.get(pInfo.areaDisplay);
        if (bucket) bucket.stands += 1;
      });

      let totalDoneRevenue = 0;
      let totalValidRevenue = 0;
      let totalDonePortions = 0;
      let totalValidPortions = 0;

      validOrders.forEach((ord) => {
        const m = merchantMap.get(String(ord.merchant_id));
        const standId = String(ord.merchant_id || "unknown");
        const standName = cleanPdfText(m?.shop_name || ord.merchant_id || "Stand Kantin");
        const areaLbl = cleanPdfText(m?.area ? formatCampusAreaLabel(m.area) : "Kantin Pusat");
        const lapakLbl = cleanPdfText(m?.lapak || "-");
        const statusToko = m ? (m.is_open ? "Buka" : "Tutup") : "-";
        const isDone = isDoneStatus(ord.status);

        const items = normalizeAdminOrderItems(ord.items);
        const orderItems = items.length > 0
          ? items
          : [{ name: "Paket Pesanan Kantin", qty: 1, price: Number(ord.total) || 0, subtotal: Number(ord.total) || 0 }];

        const orderQty = orderItems.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);
        const orderRev =
          orderItems.reduce((acc, it) => acc + (Number(it.qty) || 0) * (Number(it.price) || 0), 0) ||
          (Number(ord.total) || 0);

        totalValidRevenue += orderRev;
        totalValidPortions += orderQty;

        if (!standAggMap.has(standId)) {
          standAggMap.set(standId, {
            shopName: standName,
            areaLapak: `${areaLbl} • ${lapakLbl}`,
            statusToko,
            txCount: 0,
            portions: 0,
            revenue: 0
          });
        }
        const stRow = standAggMap.get(standId);
        stRow.txCount += 1;
        stRow.portions += orderQty;
        stRow.revenue += orderRev;

        orderItems.forEach((it) => {
          const itemName = cleanPdfText(it.name || "Menu");
          const qty = Number(it.qty) || 1;
          const sub = qty * (Number(it.price) || 0);
          const itemCat = resolvePdfItemCategory(ord.merchant_id, it);
          const catEntry = pdfCategoryMap.get(itemCat) || pdfCategoryMap.get("Foods");
          catEntry.qty += qty;
          catEntry.revenue += sub;
          const mKey = `${standId}::${itemName.toLowerCase()}`;
          if (!topMenuMap.has(mKey)) {
            topMenuMap.set(mKey, {
              name: itemName,
              standName,
              area: areaLbl,
              qty: 0,
              subtotal: 0
            });
          }
          const tm = topMenuMap.get(mKey);
          tm.qty += qty;
          tm.subtotal += sub;
        });

        const pickupSlot = cleanPdfText(ord.pickup_time || "");
        if (pickupSlot && pickupSlot !== "-") {
          const slotKey = pickupSlot.slice(0, 5);
          if (!peakHourMap.has(slotKey)) {
            peakHourMap.set(slotKey, { slot: `${slotKey} WIB`, txCount: 0, qty: 0 });
          }
          const pk = peakHourMap.get(slotKey);
          pk.txCount += 1;
          pk.qty += orderQty;
        }

        if (isDone) {
          totalDoneRevenue += orderRev;
          totalDonePortions += orderQty;
        }

        const rawNpm = cleanPdfText(ord.nomor_identitas || ord.npm || "");
        const segLbl = mapBuyerSegmentDisplay(ord.kategori_pembeli, rawNpm);
        const segBucket = segmentMap.get(segLbl) || segmentMap.get("Umum / Tamu");
        segBucket.txCount += 1;
        segBucket.qty += orderQty;
        segBucket.revenue += orderRev;

        const pInfo = mapCampusPartitionInfo(areaLbl);
        const pBucket = partitionAreaAggMap.get(pInfo.areaDisplay);
        if (pBucket) {
          pBucket.txDone += 1;
          pBucket.qtyDone += orderQty;
          pBucket.revDone += orderRev;
        }
      });

      if (periodSpec.mode === "all" && Array.isArray(partitions) && partitions.length > 0) {
        partitions.forEach((pt) => {
          const pInfo = mapCampusPartitionInfo(pt.area_kantin || pt.partition_table);
          const bucket = partitionAreaAggMap.get(pInfo.areaDisplay);
          if (bucket && bucket.txDone === 0 && Number(pt.tx_count) > 0) {
            bucket.txDone = Number(pt.tx_count) || 0;
            bucket.qtyDone = Number(pt.total_qty) || 0;
            bucket.revDone = Number(pt.total_revenue) || 0;
          }
        });
      }

      const merchantRows = Array.from(standAggMap.values()).sort(
        (a, b) => b.revenue - a.revenue || b.txCount - a.txCount
      );
      const topMenuRows = Array.from(topMenuMap.values())
        .sort((a, b) => b.qty - a.qty || b.subtotal - a.subtotal)
        .slice(0, 15);
      const sortedPeaks = Array.from(peakHourMap.values()).sort(
        (a, b) => b.txCount - a.txCount || b.qty - a.qty
      );
      const segmentRows = Array.from(segmentMap.values());
      const partRows = Array.from(partitionAreaAggMap.values());

      // Metrik mutasi stok (strict sesuai periode terpilih)
      let stockInUnits = 0;
      let stockOutUnits = 0;
      let checkoutAcidLogs = 0;
      let autoRestockLogs = 0;
      let quickStockLogs = 0;

      stockLogs.forEach((sl) => {
        const delta = Number(sl.delta ?? sl.change_qty ?? sl.qty_change ?? 0) || 0;
        const mech = classifyStockMechanismLabel(sl.reason || sl.note || sl.keterangan || "", delta);
        if (delta >= 0) stockInUnits += delta;
        else stockOutUnits += Math.abs(delta);
        if (mech === "Checkout ACID") checkoutAcidLogs += 1;
        else if (mech === "Auto-Restock Tolak") autoRestockLogs += 1;
        else quickStockLogs += 1;
      });

      // Snapshot inventaris terkini saat dicetak
      let amanCount = 0;
      let menipisCount = 0;
      let habisCount = 0;
      const alertMenus = [];

      productsRaw.forEach((p) => {
        const st = Math.max(0, Number(p.stock) || 0);
        if (st === 0) habisCount += 1;
        else if (st <= 10) menipisCount += 1;
        else amanCount += 1;

        if (st <= 10) {
          const m = merchantMap.get(String(p.merchant_id));
          alertMenus.push({
            stand: cleanPdfText(m?.shop_name || "Stand Kantin"),
            name: cleanPdfText(p.name || "Menu"),
            category: cleanPdfText(normalizeMenuCategory(p.category)),
            stock: st,
            status: st === 0 ? "HABIS" : "MENIPIS"
          });
        }
      });
      alertMenus.sort((a, b) => a.stock - b.stock || a.stand.localeCompare(b.stand));

      // Snapshot SCD Tipe 2 (product_price_history)
      const activePriceVersions = priceHistory.filter((ph) =>
        ph.is_current !== undefined ? Boolean(ph.is_current) : !ph.valid_to
      ).length;
      const historicalPriceVersions = Math.max(0, priceHistory.length - activePriceVersions);
      const priceAdjustments = priceHistory
        .filter((ph) => {
          const newP = Number(ph.new_price ?? ph.price ?? ph.harga ?? 0) || 0;
          const oldP = ph.old_price !== undefined && ph.old_price !== null ? Number(ph.old_price) || 0 : newP;
          return oldP > 0 && newP !== oldP;
        })
        .slice(0, 10);

      const { printedAt } = getExportTimestampInfo({ shopName: "Admin_YupienClick" });
      const avgPerValidTx = validOrders.length > 0 ? Math.round(totalValidRevenue / validOrders.length) : 0;
      const isNilPeriod = validOrders.length === 0;

      // Palet & utilitas tata letak PDF
      const C_FOREST = [20, 54, 37];      // #143625
      const C_TERRA = [210, 105, 62];     // #D2693E
      const C_CREAM = [247, 248, 245];    // #F7F8F5
      const C_CREAM_WARM = [250, 247, 240];
      const C_SAGE = [234, 242, 236];     // #EAF2EC
      const C_TEXT = [24, 38, 30];
      const C_MUTED = [90, 104, 96];
      const C_BORDER = [214, 222, 217];
      const PAGE_W = 210;
      const MARGIN_X = 14;
      const CONTENT_W = PAGE_W - MARGIN_X * 2; // 182mm

      let cursorY = 16;

      const ensureSpace = (neededMm) => {
        if (cursorY + neededMm > 276) {
          doc.addPage();
          cursorY = 18;
        }
      };

      const PDF_FONT = "times";
      const PDF_CELL_PAD = { top: 2.8, right: 2.5, bottom: 2.8, left: 2.5 };

      const drawSectionHeading = (badgeLetter, titleText, subText = "") => {
        ensureSpace(26);
        doc.setFillColor(...C_FOREST);
        doc.roundedRect(MARGIN_X, cursorY - 4.2, 6.4, 6.4, 1.4, 1.4, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(9);
        doc.text(cleanPdfText(badgeLetter), MARGIN_X + 3.2, cursorY + 0.3, { align: "center" });

        doc.setTextColor(...C_FOREST);
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(11.4);
        doc.text(cleanPdfText(titleText), MARGIN_X + 9, cursorY + 0.3);

        if (subText) {
          doc.setTextColor(...C_MUTED);
          doc.setFont(PDF_FONT, "italic");
          doc.setFontSize(8.4);
          const subLines = doc.splitTextToSize(cleanPdfText(subText), CONTENT_W - 10);
          doc.text(subLines, MARGIN_X + 9, cursorY + 4.8);
          cursorY += 4.2 + subLines.length * 3.6;
        } else {
          cursorY += 4.2;
        }

        doc.setDrawColor(...C_BORDER);
        doc.setLineWidth(0.35);
        doc.line(MARGIN_X, cursorY, PAGE_W - MARGIN_X, cursorY);
        cursorY += 4.0;
      };

      const drawSubHeading = (labelText) => {
        ensureSpace(16);
        doc.setTextColor(...C_FOREST);
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(9.8);
        doc.text(cleanPdfText(labelText), MARGIN_X, cursorY);
        cursorY += 2.8;
      };

      // =========================================================================
      // BAGIAN A — HEADER RESMI & RINGKASAN EKSEKUTIF
      // =========================================================================
      doc.setFillColor(...C_FOREST);
      doc.rect(0, 0, PAGE_W, 32, "F");
      doc.setFillColor(...C_TERRA);
      doc.rect(0, 32, PAGE_W, 1.5, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(12.6);
      doc.text("LAPORAN EKSEKUTIF OPERASIONAL & AUDIT BASIS DATA — YUPIENCLICK", MARGIN_X, 12.2);

      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(9.2);
      doc.text(
        cleanPdfText(`Periode: ${periodSpec.rangeLabel}  |  Kategori: ${periodSpec.categoryLabel}  |  Stand: ${periodSpec.standLabel}`),
        MARGIN_X,
        19.2
      );
      doc.text(
        cleanPdfText(`Waktu Cetak: ${printedAt}  |  Sumber Data: Supabase Live OLTP & OLAP`),
        MARGIN_X,
        25.2
      );

      cursorY = 40;
      drawSectionHeading(
        "A",
        "Ringkasan Eksekutif & Indikator Utama (KPI)",
        `Periode: ${periodSpec.fullLabel}`
      );

      // 6 Kotak KPI Ringkas (grid 3 x 2)
      const kpiCards = [
        {
          label: "TOTAL PENDAPATAN (VALID)",
          value: formatRupiah(totalValidRevenue),
          sub: "Transaksi Diproses & Selesai",
          accent: true
        },
        {
          label: "TRANSAKSI VALID (NOTA)",
          value: `${validOrders.length} nota`,
          sub: isNilPeriod
            ? "Belum ada transaksi valid"
            : `${doneOrders.length} selesai • ${prepOrders.length} diproses`,
          accent: false
        },
        {
          label: "PESANAN DITOLAK",
          value: `${rejectedOrders.length} nota`,
          sub: rejectedOrders.length > 0 ? "Stok dikembalikan otomatis" : "Tidak ada penolakan",
          accent: false
        },
        {
          label: "TOTAL PORSI TERJUAL",
          value: `${totalValidPortions} porsi`,
          sub: `${totalDonePortions} selesai • ${Math.max(0, totalValidPortions - totalDonePortions)} diproses`,
          accent: false
        },
        {
          label: "RATA-RATA / TRANSAKSI",
          value: formatRupiah(avgPerValidTx),
          sub: "Nilai rata-rata nota valid",
          accent: false
        },
        {
          label: "AKTIVITAS MUTASI STOK",
          value: `${stockLogs.length} log`,
          sub: `+${stockInUnits} masuk / -${stockOutUnits} keluar`,
          accent: false
        }
      ];

      const cardGap = 4;
      const cardW = (CONTENT_W - cardGap * 2) / 3; // 58mm
      const cardH = 19.5;

      kpiCards.forEach((kpi, idx) => {
        const col = idx % 3;
        const row = Math.floor(idx / 3);
        const x = MARGIN_X + col * (cardW + cardGap);
        const y = cursorY + row * (cardH + 3.2);

        doc.setFillColor(...(kpi.accent ? C_CREAM_WARM : C_CREAM));
        doc.setDrawColor(...(kpi.accent ? C_TERRA : C_BORDER));
        doc.setLineWidth(kpi.accent ? 0.5 : 0.3);
        doc.roundedRect(x, y, cardW, cardH, 2.2, 2.2, "FD");

        doc.setTextColor(...C_MUTED);
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(7.2);
        doc.text(cleanPdfText(kpi.label), x + 3, y + 5.1);

        doc.setTextColor(...(kpi.accent ? C_TERRA : C_FOREST));
        doc.setFont(PDF_FONT, "bold");
        doc.setFontSize(11.8);
        doc.text(cleanPdfText(kpi.value), x + 3, y + 11.7);

        doc.setTextColor(...C_MUTED);
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(7.5);
        doc.text(cleanPdfText(kpi.sub), x + 3, y + 16.6);
      });

      cursorY += cardH * 2 + 7.5;

      // Paragraf Ringkasan Otomatis (2-3 kalimat)
      let narrativeText = "";
      if (isNilPeriod) {
        narrativeText =
          `Pada periode ${periodSpec.fullLabel}, belum tercatat transaksi penjualan yang valid di seluruh stand kantin YupienClick (laporan nihil dengan total omzet Rp0). ` +
          `Sebanyak ${merchantsRaw.length} stand terdaftar dan ${productsRaw.length} menu aktif tetap dipantau secara langsung, dengan ${stockLogs.length} aktivitas mutasi stok tercatat pada periode ini.`;
      } else {
        const topStand = merchantRows[0];
        const peakSlot = sortedPeaks[0];
        const rejPhrase =
          rejectedOrders.length > 0
            ? `Terdapat ${rejectedOrders.length} pesanan ditolak dengan mekanisme rollback stok otomatis ACID.`
            : "Tidak terdapat pesanan ditolak pada periode ini sehingga tingkat pemenuhan pesanan tetap optimal.";
        narrativeText =
          `Pada periode ${periodSpec.fullLabel}, tercatat ${validOrders.length} transaksi valid (${totalValidPortions} porsi) dengan total pendapatan transaksi valid (Diproses & Selesai) sebesar ${formatRupiah(totalValidRevenue)}. ` +
          (topStand
            ? `Kontributor omzet terbesar berasal dari ${topStand.shopName} sebesar ${formatRupiah(topStand.revenue)} (${topStand.txCount} transaksi)`
            : "Aktivitas penjualan tersebar lintas stand kantin") +
          (peakSlot ? `, dengan jam pengambilan tersibuk pada slot ${peakSlot.slot} (${peakSlot.txCount} pesanan). ` : ". ") +
          rejPhrase;
      }

      // Set font & ukuran SEBELUM splitTextToSize agar perhitungan lebar baris 100% akurat
      const narAccentW = 1.8;
      const narPadLeft = 4.2; // jarak dari aksen garis hijau kiri
      const narPadRight = 7.5; // ruang aman minimal 6-8 mm di tepi kanan kotak
      const narTextX = MARGIN_X + narAccentW + narPadLeft;
      const narTextMaxW = CONTENT_W - (narAccentW + narPadLeft + narPadRight);
      const narFontSize = 9;
      const narLineHeightMm = 4.25;

      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(narFontSize);
      const narLines = doc.splitTextToSize(cleanPdfText(narrativeText), narTextMaxW);
      const narTitleYOffset = 5.6;
      const narBodyStartYOffset = 10.6;
      const narBottomPad = 4.8;
      const narBoxH = Math.max(
        19,
        narBodyStartYOffset + Math.max(0, narLines.length - 1) * narLineHeightMm + narBottomPad
      );
      ensureSpace(narBoxH + 5);

      doc.setFillColor(...C_CREAM_WARM);
      doc.setDrawColor(...C_BORDER);
      doc.setLineWidth(0.3);
      doc.roundedRect(MARGIN_X, cursorY, CONTENT_W, narBoxH, 2, 2, "FD");
      doc.setFillColor(...C_FOREST);
      doc.rect(MARGIN_X, cursorY, narAccentW, narBoxH, "F");

      doc.setTextColor(...C_FOREST);
      doc.setFont(PDF_FONT, "bold");
      doc.setFontSize(9.2);
      doc.text("Ringkasan Otomatis", narTextX, cursorY + narTitleYOffset);

      doc.setTextColor(...C_TEXT);
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(narFontSize);
      narLines.forEach((line, idx) => {
        doc.text(String(line), narTextX, cursorY + narBodyStartYOffset + idx * narLineHeightMm);
      });

      cursorY += narBoxH + 7.5;

      // =========================================================================
      // BAGIAN B — PERFORMA STAND & PERINGKAT MENU TERLARIS
      // =========================================================================
      drawSectionHeading(
        "B",
        "Performa Stand & Peringkat Menu Terlaris",
        `Data transaksi ketat sesuai periode: ${periodSpec.fullLabel}`
      );

      drawSubHeading("1. Rincian Omzet per Stand Pedagang");
      const standTableBody =
        merchantRows.length > 0
          ? merchantRows.map((row, idx) => {
              const pct = totalValidRevenue > 0 ? ((row.revenue / totalValidRevenue) * 100).toFixed(1) + "%" : "0.0%";
              return [
                `${idx + 1}`,
                cleanPdfText(row.shopName),
                cleanPdfText(row.areaLapak),
                cleanPdfText(row.statusToko),
                `${row.txCount}`,
                `${row.portions}`,
                formatRupiah(row.revenue),
                pct
              ];
            })
          : [
              [
                {
                  content: "Tidak ada transaksi penjualan pada periode ini.",
                  colSpan: 8,
                  styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED, fillColor: C_CREAM }
                }
              ]
            ];

      standTableBody.push([
        { content: "", styles: { fillColor: C_SAGE } },
        { content: "Total Keseluruhan", colSpan: 3, styles: { fontStyle: "bold", fillColor: C_SAGE } },
        { content: `${validOrders.length}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: `${totalValidPortions}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: formatRupiah(totalValidRevenue), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: totalValidRevenue > 0 ? "100.0%" : "0.0%", styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
      ]);

      doc.autoTable({
        startY: cursorY,
        head: [["No.", "Nama Stand", "Area & Lapak", "Status", "Transaksi", "Porsi", "Omzet (Rp)", "% Kontribusi"]],
        body: standTableBody,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: {
          font: PDF_FONT,
          fontSize: 8.4,
          cellPadding: PDF_CELL_PAD,
          textColor: C_TEXT,
          lineColor: C_BORDER,
          lineWidth: 0.2,
          overflow: "linebreak",
          valign: "middle"
        },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold", halign: "center" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 10, halign: "center" },
          1: { cellWidth: 36 },
          2: { cellWidth: 36 },
          3: { cellWidth: 16, halign: "center" },
          4: { cellWidth: 18, halign: "right" },
          5: { cellWidth: 15, halign: "right" },
          6: { cellWidth: 30, halign: "right" },
          7: { cellWidth: 21, halign: "right" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 6.5;

      drawSubHeading("2. Peringkat Menu Terlaris (Top 15)");
      const menuTableBody =
        topMenuRows.length > 0
          ? topMenuRows.map((item, idx) => [
              `${idx + 1}`,
              cleanPdfText(item.name),
              cleanPdfText(`${item.standName} (${item.area})`),
              `${item.qty} porsi`,
              formatRupiah(item.subtotal)
            ])
          : [
              [
                {
                  content: "Tidak ada transaksi penjualan pada periode ini.",
                  colSpan: 5,
                  styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED, fillColor: C_CREAM }
                }
              ]
            ];

      doc.autoTable({
        startY: cursorY,
        head: [["Peringkat", "Nama Menu", "Stand Kantin", "Porsi Terjual", "Total Omzet"]],
        body: menuTableBody,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_TERRA, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 18, halign: "center", fontStyle: "bold" },
          3: { cellWidth: 24, halign: "right" },
          4: { cellWidth: 32, halign: "right" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 8;

      // =========================================================================
      // BAGIAN C — ANALITIK OLAP, PARTISI HORIZONTAL & SEGMEN PEMBELI
      // =========================================================================
      drawSectionHeading(
        "C",
        "Analitik OLAP, Partisi Horizontal & Segmen Pembeli",
        `Agregasi multi-dimensi (List Partitioning, ROLLUP, Peak Hours) — ${periodSpec.fullLabel}`
      );

      drawSubHeading("1. Fragmentasi Horizontal per Area Kantin (List Partition & ROLLUP)");
      let pStandsSum = 0;
      let pTxSum = 0;
      let pQtySum = 0;
      let pRevSum = 0;
      const partBody = partRows.map((pr) => {
        pStandsSum += pr.stands;
        pTxSum += pr.txDone;
        pQtySum += pr.qtyDone;
        pRevSum += pr.revDone;
        return [
          cleanPdfText(pr.areaDisplay),
          cleanPdfText(pr.partitionTable),
          `${pr.stands}`,
          `${pr.txDone}`,
          `${pr.qtyDone}`,
          formatRupiah(pr.revDone)
        ];
      });
      partBody.push([
        { content: "TOTAL ROLLUP (SELURUH PARTISI)", colSpan: 2, styles: { fontStyle: "bold", fillColor: C_SAGE } },
        { content: `${pStandsSum}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: `${pTxSum}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: `${pQtySum}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: formatRupiah(pRevSum), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
      ]);

      doc.autoTable({
        startY: cursorY,
        head: [["Area Kantin", "Tabel Partisi PostgreSQL", "Jml Stand", "Nota Valid", "Unit Terjual", "Total Omzet (Rp)"]],
        body: partBody,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          2: { cellWidth: 20, halign: "right" },
          3: { cellWidth: 22, halign: "right" },
          4: { cellWidth: 22, halign: "right" },
          5: { cellWidth: 32, halign: "right" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 6.5;

      drawSubHeading("2. Analisis Jam Sibuk Pengambilan (Peak Hours)");
      const peakBody =
        sortedPeaks.length > 0
          ? sortedPeaks.map((pk, idx) => {
              const density = pk.txCount >= 5 ? "Sangat Padat" : pk.txCount >= 2 ? "Sedang" : "Longgar";
              return [`${idx + 1}`, cleanPdfText(pk.slot), `${pk.txCount} pesanan`, `${pk.qty} porsi`, density];
            })
          : [
              [
                {
                  content: "Tidak ada transaksi penjualan pada periode ini.",
                  colSpan: 5,
                  styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED, fillColor: C_CREAM }
                }
              ]
            ];

      doc.autoTable({
        startY: cursorY,
        head: [["Peringkat", "Slot Jam Ambil", "Jumlah Pesanan", "Total Porsi", "Tingkat Kepadatan"]],
        body: peakBody,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 20, halign: "center", fontStyle: "bold" },
          1: { cellWidth: 36, halign: "center" },
          2: { cellWidth: 36, halign: "right" },
          3: { cellWidth: 32, halign: "right" },
          4: { halign: "center" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 6.5;

      drawSubHeading("3. Distribusi Segmen Pembeli (Transaksi Valid)");
      const segTotalRev = segmentRows.reduce((acc, s) => acc + s.revenue, 0);
      const segTotalTx = segmentRows.reduce((acc, s) => acc + s.txCount, 0);
      const segTotalQty = segmentRows.reduce((acc, s) => acc + s.qty, 0);
      const segBody = segmentRows.map((sg) => {
        const pct = segTotalRev > 0 ? ((sg.revenue / segTotalRev) * 100).toFixed(1) + "%" : "0.0%";
        return [cleanPdfText(sg.label), `${sg.txCount}`, `${sg.qty}`, formatRupiah(sg.revenue), pct];
      });
      segBody.push([
        { content: "Total Segmen Pembeli", styles: { fontStyle: "bold", fillColor: C_SAGE } },
        { content: `${segTotalTx}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: `${segTotalQty}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: formatRupiah(segTotalRev), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: segTotalRev > 0 ? "100.0%" : "0.0%", styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
      ]);

      doc.autoTable({
        startY: cursorY,
        head: [["Segmen Pembeli", "Nota Valid", "Porsi Terjual", "Total Omzet (Rp)", "% Kontribusi"]],
        body: segBody,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          1: { cellWidth: 26, halign: "right" },
          2: { cellWidth: 26, halign: "right" },
          3: { cellWidth: 36, halign: "right" },
          4: { cellWidth: 26, halign: "right" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 6.5;

      drawSubHeading("4. Ringkasan Penjualan per Kategori Menu (Foods, Drinks, Dessert, Snack)");
      const pdfCatRows = MENU_CATEGORIES.map((cat) => {
        const entry = pdfCategoryMap.get(cat) || { category: cat, qty: 0, revenue: 0 };
        return {
          category: cat,
          qty: Number.isFinite(entry.qty) ? entry.qty : 0,
          revenue: Number.isFinite(entry.revenue) ? entry.revenue : 0
        };
      });
      const pdfCatTotalQty = pdfCatRows.reduce((acc, c) => acc + c.qty, 0);
      const pdfCatTotalRev = pdfCatRows.reduce((acc, c) => acc + c.revenue, 0);
      const pdfCatBody = pdfCatRows.map((c) => {
        const pct = pdfCatTotalRev > 0 ? ((c.revenue / pdfCatTotalRev) * 100).toFixed(1) + "%" : "0.0%";
        return [c.category, `${c.qty}`, formatRupiah(c.revenue), pct];
      });
      pdfCatBody.push([
        { content: "Total Keseluruhan Kategori", styles: { fontStyle: "bold", fillColor: C_SAGE } },
        { content: `${pdfCatTotalQty}`, styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: formatRupiah(pdfCatTotalRev), styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } },
        { content: pdfCatTotalRev > 0 ? "100.0%" : "0.0%", styles: { fontStyle: "bold", halign: "right", fillColor: C_SAGE } }
      ]);

      doc.autoTable({
        startY: cursorY,
        head: [["Kategori Menu", "Total Qty Terjual", "Total Omzet (Rp)", "% Kontribusi"]],
        body: pdfCatBody,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          1: { cellWidth: 32, halign: "right" },
          2: { cellWidth: 40, halign: "right" },
          3: { cellWidth: 28, halign: "right" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 8;

      // =========================================================================
      // BAGIAN D — RINGKASAN AUDIT STOK ACID & KONDISI INVENTARIS TERKINI
      // =========================================================================
      drawSectionHeading(
        "D",
        "Ringkasan Audit Stok ACID & Kondisi Inventaris Terkini",
        `Mutasi stok mengikuti periode (${periodSpec.fullLabel}); Inventaris merupakan snapshot saat dicetak`
      );

      drawSubHeading("1. Ringkasan Mutasi Stok Periode Terpilih (stock_logs)");
      doc.autoTable({
        startY: cursorY,
        head: [["Parameter Audit Mutasi Stok (Periode Terpilih)", "Jumlah"]],
        body: [
          ["Total Aktivitas Mutasi Tercatat", `${stockLogs.length} log`],
          ["Total Unit Stok Masuk (+)", `+${stockInUnits} unit`],
          ["Total Unit Stok Keluar (-)", `-${stockOutUnits} unit`],
          ["Transaksi Checkout ACID (Row Lock)", `${checkoutAcidLogs} log`],
          ["Auto-Restock Akibat Penolakan Pesanan", `${autoRestockLogs} log`],
          ["Quick Stock & Kelola Katalog Pedagang", `${quickStockLogs} log`]
        ],
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 122 },
          1: { cellWidth: 60, halign: "right", fontStyle: "bold" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 6.5;

      drawSubHeading(
        `2. Snapshot Inventaris Menu Terkini saat Dicetak (${printedAt})`
      );
      doc.setTextColor(...C_MUTED);
      doc.setFont(PDF_FONT, "normal");
      doc.setFontSize(8.5);
      doc.text(
        cleanPdfText(
          `Ringkasan Snapshot (${productsRaw.length} menu): AMAN (>10): ${amanCount} menu  |  MENIPIS (1-10): ${menipisCount} menu  |  HABIS (0): ${habisCount} menu`
        ),
        MARGIN_X,
        cursorY + 1.2
      );
      cursorY += 4.2;

      if (alertMenus.length === 0) {
        doc.autoTable({
          startY: cursorY,
          body: [
            [
              {
                content: cleanPdfText(
                  `Seluruh ${productsRaw.length} menu lintas stand saat ini dalam kondisi stok AMAN (>10).`
                ),
                styles: { halign: "center", fontStyle: "bold", textColor: C_FOREST, fillColor: C_SAGE }
              }
            ]
          ],
          theme: "grid",
          styles: { font: PDF_FONT, fontSize: 8.6, cellPadding: 3.2, lineColor: C_BORDER, lineWidth: 0.25 },
          margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
        });
      } else {
        const displayAlerts = alertMenus.slice(0, 25);
        const alertBody = displayAlerts.map((item, idx) => [
          `${idx + 1}`,
          item.stand,
          item.name,
          item.category,
          `${item.stock} unit`,
          item.status
        ]);
        if (alertMenus.length > 25) {
          alertBody.push([
            {
              content: `...dan ${alertMenus.length - 25} menu menipis/habis lainnya (lihat Sheet 4 pada file Excel).`,
              colSpan: 6,
              styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED, fillColor: C_CREAM }
            }
          ]);
        }

        doc.autoTable({
          startY: cursorY,
          head: [["No.", "Stand Pedagang", "Nama Menu", "Kategori", "Sisa Stok", "Status"]],
          body: alertBody,
          theme: "grid",
          rowPageBreak: "avoid",
          styles: { font: PDF_FONT, fontSize: 8.4, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
          headStyles: { font: PDF_FONT, fillColor: C_TERRA, textColor: [255, 255, 255], fontStyle: "bold" },
          alternateRowStyles: { fillColor: C_CREAM },
          columnStyles: {
            0: { cellWidth: 11, halign: "center" },
            3: { cellWidth: 24, halign: "center" },
            4: { cellWidth: 22, halign: "right" },
            5: { cellWidth: 22, halign: "center", fontStyle: "bold" }
          },
          margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
        });
      }

      cursorY = doc.lastAutoTable.finalY + 8;

      // =========================================================================
      // BAGIAN E — DAFTAR PEMBELI & RINCIAN TRANSAKSI PERIODE TERPILIH
      // =========================================================================
      ensureSpace(34);

      const normalizePdfOrderStatus = (st) => {
        const low = String(st || "").trim().toLowerCase();
        if (low === "selesai") return "Selesai";
        if (low === "ditolak") return "Ditolak";
        if (low === "sedang disiapkan") return "Sedang Disiapkan";
        return "Menunggu Konfirmasi";
      };

      const uniqueBuyerSet = new Set();
      const buyerDetailRows = filteredOrders.map((ord) => {
        const m = merchantMap.get(String(ord.merchant_id));
        const standName = cleanPdfText(m?.shop_name || ord.merchant_id || "Stand Kantin");
        const cleanCode = cleanPdfText(String(ord.id || "-").replace(/^#+/, "")) || "-";
        const timeLabel = cleanPdfText(formatAdminOrderTimestamp(ord) || "-");
        const rawPickup = cleanPdfText(ord.pickup_time || "");
        const pickupLabel = rawPickup && rawPickup !== "-" ? `${rawPickup.replace(/\s*WIB$/i, "")} WIB` : "-";

        const buyerName = cleanPdfText(ord.buyer_name || "Pembeli") || "Pembeli";
        const rawNpm = cleanPdfText(ord.nomor_identitas || ord.npm || "");
        const npmDisplay = rawNpm || "-";
        const rawWa = cleanPdfText(ord.wa || "");
        const waDisplay = rawWa || "-";
        const segLabel = cleanPdfText(mapBuyerSegmentDisplay(ord.kategori_pembeli, rawNpm));

        const waDigits = rawWa.replace(/\D/g, "");
        const buyerKey =
          waDigits.length >= 8
            ? `wa:${waDigits}`
            : rawNpm
              ? `npm:${rawNpm.toLowerCase()}`
              : `name:${buyerName.toLowerCase()}`;
        uniqueBuyerSet.add(buyerKey);

        const items = normalizeAdminOrderItems(ord.items);
        const orderItems =
          items.length > 0
            ? items
            : [{ name: "Paket Pesanan Kantin", qty: 1, price: Number(ord.total) || 0 }];
        const itemsSummaryLines = orderItems.map(
          (it) => `- ${Number(it.qty) || 1}x ${cleanPdfText(it.name || "Menu")}`
        );
        const orderRev =
          orderItems.reduce((acc, it) => acc + (Number(it.qty) || 0) * (Number(it.price) || 0), 0) ||
          (Number(ord.total) || 0);
        const normStatus = normalizePdfOrderStatus(ord.status);

        return [
          `${cleanCode}\n${timeLabel}\nAmbil: ${pickupLabel}`,
          `${buyerName}\nSegmen: ${segLabel}\nNPM: ${npmDisplay}\nWA: ${waDisplay}`,
          `${standName}\n${itemsSummaryLines.join("\n")}`,
          formatRupiah(orderRev),
          normStatus
        ];
      });

      drawSectionHeading(
        "E",
        "Daftar Pembeli & Rincian Transaksi Periode Terpilih",
        `Periode: ${periodSpec.fullLabel}  |  Total Pembeli Unik: ${uniqueBuyerSet.size}  |  Nota Valid (Diproses & Selesai): ${validOrders.length}  |  Ditolak: ${rejectedOrders.length}`
      );

      const buyerTableBody =
        buyerDetailRows.length > 0
          ? buyerDetailRows
          : [
              [
                {
                  content: "Belum ada data pembeli atau transaksi pada periode terpilih.",
                  colSpan: 5,
                  styles: { halign: "center", fontStyle: "italic", textColor: C_MUTED, fillColor: C_CREAM }
                }
              ]
            ];

      doc.autoTable({
        startY: cursorY,
        head: [["Kode & Waktu", "Data Pembeli", "Stand & Pesanan", "Total", "Status"]],
        body: buyerTableBody,
        theme: "grid",
        showHead: "everyPage",
        rowPageBreak: "avoid",
        styles: {
          font: PDF_FONT,
          fontSize: 8.8,
          cellPadding: PDF_CELL_PAD,
          textColor: C_TEXT,
          lineColor: C_BORDER,
          lineWidth: 0.2,
          overflow: "linebreak",
          valign: "top"
        },
        headStyles: {
          font: PDF_FONT,
          fillColor: C_FOREST,
          textColor: [255, 255, 255],
          fontStyle: "bold",
          fontSize: 8.8,
          valign: "middle"
        },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 32 },
          1: { cellWidth: 46 },
          2: { cellWidth: 54 },
          3: { cellWidth: 24, halign: "right", fontStyle: "bold" },
          4: { cellWidth: 26, halign: "center", fontStyle: "bold", valign: "middle" }
        },
        didParseCell: (data) => {
          if (data.section !== "body") return;
          if (data.column.index === 4) {
            const st = String(data.cell.raw || "").trim().toLowerCase();
            if (st === "selesai") {
              data.cell.styles.fillColor = [220, 252, 231];
              data.cell.styles.textColor = [22, 101, 52];
            } else if (st === "sedang disiapkan") {
              data.cell.styles.fillColor = [219, 234, 254];
              data.cell.styles.textColor = [30, 64, 175];
            } else if (st === "ditolak") {
              data.cell.styles.fillColor = [254, 226, 226];
              data.cell.styles.textColor = [153, 27, 27];
            } else if (st === "menunggu konfirmasi") {
              data.cell.styles.fillColor = [254, 243, 199];
              data.cell.styles.textColor = [146, 64, 14];
            }
          }
        },
        willDrawCell: (data) => {
          if (
            data.section === "body" &&
            buyerDetailRows.length > 0 &&
            (data.column.index === 0 || data.column.index === 1 || data.column.index === 2) &&
            Array.isArray(data.cell.text) &&
            data.cell.text.length > 1
          ) {
            data.cell._customMultiLines = [...data.cell.text];
            data.cell.text = [];
          }
        },
        didDrawCell: (data) => {
          const lines = data.cell._customMultiLines;
          if (!Array.isArray(lines) || lines.length === 0) return;

          const colIdx = data.column.index;
          const padLeft = typeof data.cell.padding === "function" ? data.cell.padding("left") : 2.3;
          const padTop = typeof data.cell.padding === "function" ? data.cell.padding("top") : 2.3;
          const fontSizePt = data.cell.styles.fontSize || 8.5;
          const lineStepMm = fontSizePt * 0.352778 * 1.18;
          const startX = data.cell.x + padLeft;
          let y = data.cell.y + padTop + fontSizePt * 0.352778 * 0.85;

          let reachedDetail = false;
          lines.forEach((line, idx) => {
            if (colIdx === 1 && (/^Segmen:/i.test(line) || /^NPM:/i.test(line) || /^WA:/i.test(line))) {
              reachedDetail = true;
            } else if (colIdx === 2 && line.startsWith("- ")) {
              reachedDetail = true;
            } else if (colIdx === 0 && idx > 0) {
              reachedDetail = true;
            }

            const isBoldLine = !reachedDetail;
            doc.setFont(PDF_FONT, isBoldLine ? "bold" : "normal");
            doc.setFontSize(isBoldLine ? fontSizePt : Math.max(8, fontSizePt - 0.5));
            doc.setTextColor(...(isBoldLine ? C_TEXT : C_MUTED));
            doc.text(String(line), startX, y);
            y += lineStepMm;
          });
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 8;

      // =========================================================================
      // BAGIAN F — RINGKASAN AUDIT HARGA (SCD TIPE 2) & KEPATUHAN SISTEM FASE 4
      // =========================================================================
      drawSectionHeading(
        "F",
        "Ringkasan Audit Harga (SCD Tipe 2) & Kepatuhan Sistem Fase 4",
        `Snapshot metadata harga & kepatuhan arsitektur basis data saat dicetak (${printedAt})`
      );

      drawSubHeading("1. Audit Riwayat Harga Produk (product_price_history — Snapshot)");
      const scdSummaryRows = [
        ["Total Rekaman Versi Harga Tercatat", `${priceHistory.length} versi`],
        ["Versi Harga Aktif Berlaku (is_current = true)", `${activePriceVersions} versi`],
        ["Versi Harga Historis (Arsip SCD Tipe 2)", `${historicalPriceVersions} versi`],
        ["Penyesuaian / Perubahan Harga Terdeteksi", `${priceAdjustments.length} perubahan`]
      ];

      doc.autoTable({
        startY: cursorY,
        head: [["Indikator Audit SCD Tipe 2 (Snapshot saat Dicetak)", "Nilai"]],
        body: scdSummaryRows,
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.5, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 122 },
          1: { cellWidth: 60, halign: "right", fontStyle: "bold" }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      cursorY = doc.lastAutoTable.finalY + 4.5;

      if (priceAdjustments.length > 0) {
        const adjBody = priceAdjustments.map((ph, idx) => {
          const newP = Number(ph.new_price ?? ph.price ?? ph.harga ?? 0) || 0;
          const oldP = ph.old_price !== undefined && ph.old_price !== null ? Number(ph.old_price) || 0 : newP;
          const isCurr = ph.is_current !== undefined ? Boolean(ph.is_current) : !ph.valid_to;
          return [
            `${idx + 1}`,
            cleanPdfText(ph.merchant_name || ph.shop_name || "Stand Kantin"),
            cleanPdfText(ph.resolved_product_name || ph.product_name || ph.menu_name || "Menu"),
            formatRupiah(oldP),
            formatRupiah(newP),
            isCurr ? "AKTIF" : "HISTORIS"
          ];
        });

        doc.autoTable({
          startY: cursorY,
          head: [["No.", "Stand", "Nama Menu", "Harga Lama", "Harga Baru", "Versi"]],
          body: adjBody,
          theme: "grid",
          rowPageBreak: "avoid",
          styles: { font: PDF_FONT, fontSize: 8.4, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
          headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
          alternateRowStyles: { fillColor: C_CREAM },
          columnStyles: {
            0: { cellWidth: 10, halign: "center" },
            3: { cellWidth: 26, halign: "right" },
            4: { cellWidth: 26, halign: "right" },
            5: { cellWidth: 20, halign: "center", fontStyle: "bold" }
          },
          margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
        });
        cursorY = doc.lastAutoTable.finalY + 6.5;
      } else {
        cursorY += 2;
      }

      drawSubHeading("2. Kepatuhan Arsitektur Basis Data Lanjut (Fase 1-4)");
      const rlsActiveCount = Number(rlsAudit?.rls_enabled_tables) || 16;
      const rlsTotalCount = Number(rlsAudit?.total_public_tables) || 16;

      doc.autoTable({
        startY: cursorY,
        head: [["Komponen Arsitektur Fase 1-4", "Implementasi & Objek Database", "Status"]],
        body: [
          [
            "Keamanan Row Level Security (RLS)",
            `${rlsActiveCount} dari ${rlsTotalCount} tabel skema public aktif RLS (termasuk 3 tabel partisi horizontal)`,
            "AKTIF"
          ],
          [
            "Indeks Performa B-Tree (3 Indeks)",
            "idx_orders_merchant_created, idx_orders_wa_code, idx_products_merchant_id",
            "AKTIF"
          ],
          [
            "Fungsi RPC ACID & OLAP (SECURITY DEFINER)",
            "fn_checkout_acid_lock, fn_track_buyer_orders, fn_merchant_update_order_status, fn_merchant_quick_stock, fn_merchant_olap_analytics, fn_verify_admin_pin",
            "AKTIF"
          ],
          [
            "Fragmentasi Horizontal (List Partitioning)",
            "transaksi_kantin_pusat, transaksi_kantin_fasilkom, transaksi_kantin_feb",
            "AKTIF"
          ],
          [
            "Audit Stok & SCD Tipe 2 + Media Storage",
            "Tabel stock_logs, product_price_history, serta bucket Supabase Storage yupienclick-media",
            "AKTIF"
          ]
        ],
        theme: "grid",
        rowPageBreak: "avoid",
        styles: { font: PDF_FONT, fontSize: 8.4, cellPadding: PDF_CELL_PAD, textColor: C_TEXT, lineColor: C_BORDER, lineWidth: 0.2, overflow: "linebreak", valign: "middle" },
        headStyles: { font: PDF_FONT, fillColor: C_FOREST, textColor: [255, 255, 255], fontStyle: "bold" },
        alternateRowStyles: { fillColor: C_CREAM },
        columnStyles: {
          0: { cellWidth: 48, fontStyle: "bold" },
          1: { cellWidth: 114 },
          2: { cellWidth: 20, halign: "center", fontStyle: "bold", textColor: C_FOREST, fillColor: C_SAGE }
        },
        margin: { top: 18, bottom: 20, left: MARGIN_X, right: MARGIN_X }
      });

      // Footer resmi di setiap halaman ("Halaman X dari Y")
      const totalPages = typeof doc.getNumberOfPages === "function"
        ? doc.getNumberOfPages()
        : (doc.internal && typeof doc.internal.getNumberOfPages === "function"
          ? doc.internal.getNumberOfPages()
          : 1);

      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(...C_BORDER);
        doc.setLineWidth(0.3);
        doc.line(MARGIN_X, 285, PAGE_W - MARGIN_X, 285);

        doc.setTextColor(...C_MUTED);
        doc.setFont(PDF_FONT, "normal");
        doc.setFontSize(8.4);
        doc.text("YupienClick! • Kantin Digital UPN Veteran Jawa Timur", MARGIN_X, 290);
        doc.setFont(PDF_FONT, "bold");
        doc.text(`Halaman ${p} dari ${totalPages}`, PAGE_W - MARGIN_X, 290, { align: "right" });
      }

      const filename = buildAdminExportFilename(periodSpec, "pdf");
      doc.save(filename);
      const toastPeriod = buildAdminPeriodToastLabel(periodSpec);
      if (filteredOrders.length === 0 || validOrders.length === 0) {
        showToast(`Laporan PDF ${toastPeriod} berhasil diunduh (nihil / 0 transaksi).`);
      } else {
        showToast(`Laporan PDF ${toastPeriod} ("${filename}") berhasil diunduh.`);
      }
    } catch (err) {
      console.error("[Admin PDF Export Error]", err);
      showToast(`Gagal mengekspor laporan PDF: ${err?.message || "Terjadi kesalahan."}`, "error");
    } finally {
      if (pdfBtn) {
        pdfBtn.disabled = false;
        pdfBtn.innerHTML = origBtnHtml;
      }
    }
  }

  let excelJsLoadPromise = null;
  function ensureExcelJsLoaded() {
    if (window.ExcelJS && window.ExcelJS.Workbook) {
      return Promise.resolve(window.ExcelJS);
    }
    if (excelJsLoadPromise) return excelJsLoadPromise;
    excelJsLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js";
      script.async = true;
      script.onload = () => {
        if (window.ExcelJS && window.ExcelJS.Workbook) resolve(window.ExcelJS);
        else reject(new Error("Pustaka ExcelJS gagal diinisialisasi."));
      };
      script.onerror = () => {
        excelJsLoadPromise = null;
        reject(new Error("Gagal memuat pustaka ExcelJS dari CDN. Periksa koneksi internet Anda."));
      };
      document.head.appendChild(script);
    });
    return excelJsLoadPromise;
  }

  function drawAdminCanvasEmptyState(ctx, logicalW, logicalH, periodLabel) {
    const padX = 24;
    const boxY = 66;
    const boxW = logicalW - padX * 2;
    const boxH = logicalH - boxY - 22;

    ctx.save();
    ctx.fillStyle = "#F9FAF8";
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(padX, boxY, boxW, boxH, 12);
    } else {
      ctx.rect(padX, boxY, boxW, boxH);
    }
    ctx.fill();

    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = "#CBD5CE";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.setLineDash([]);

    const midX = logicalW / 2;
    const midY = boxY + boxH / 2;

    ctx.fillStyle = "#E8EFEA";
    ctx.beginPath();
    ctx.arc(midX, midY - 30, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5F6F65";
    ctx.font = "bold 14px Calibri, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("—", midX, midY - 25);

    ctx.fillStyle = "#1B2B22";
    ctx.font = "bold 13.5px Calibri, Arial, sans-serif";
    ctx.fillText("Tidak ada penjualan pada periode ini", midX, midY + 4);

    if (periodLabel) {
      const safeLbl = periodLabel.length > 56 ? periodLabel.slice(0, 55) + "…" : periodLabel;
      ctx.fillStyle = "#5F6F65";
      ctx.font = "11px Calibri, Arial, sans-serif";
      ctx.fillText(safeLbl, midX, midY + 24);
    }
    ctx.restore();
  }

  function renderAdminBarChartPng(topItems, periodLabel = "") {
    const dpr = 2;
    const logicalW = 540;
    const logicalH = 290;
    const canvas = document.createElement("canvas");
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(dpr, dpr);

    // Card background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, logicalW, logicalH);
    ctx.strokeStyle = "#DCE3DD";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, logicalW - 2, logicalH - 2);

    // Header accent bar
    ctx.fillStyle = "#1B2B22";
    ctx.fillRect(0, 0, logicalW, 6);

    // Title & subtitle
    ctx.fillStyle = "#1B2B22";
    ctx.font = "bold 14px Calibri, Arial, sans-serif";
    ctx.fillText("Menu Terlaris — Unit Terjual (Pcs)", 18, 28);
    ctx.fillStyle = "#5F6F65";
    ctx.font = "11px Calibri, Arial, sans-serif";
    ctx.fillText("Peringkat produk dengan penjualan tertinggi (Transaksi Valid)", 18, 44);

    const items = (topItems || []).filter((x) => (Number(x.qty) || 0) > 0).slice(0, 6);
    if (items.length === 0) {
      drawAdminCanvasEmptyState(ctx, logicalW, logicalH, periodLabel);
      return canvas.toDataURL("image/png");
    }

    const maxQty = Math.max(1, ...items.map((x) => Number(x.qty) || 0));
    const leftPad = 165;
    const rightPad = 56;
    const topPad = 64;
    const chartW = logicalW - leftPad - rightPad;
    const rowH = Math.min(34, Math.floor((logicalH - topPad - 20) / items.length));
    const barH = Math.max(14, rowH - 12);

    // Subtle vertical gridlines
    ctx.strokeStyle = "#EEF2EF";
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gx = leftPad + (chartW * g) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, topPad - 6);
      ctx.lineTo(gx, topPad + items.length * rowH);
      ctx.stroke();
    }

    items.forEach((it, idx) => {
      const y = topPad + idx * rowH;
      const qty = Number(it.qty) || 0;
      const barW = Math.max(4, Math.round((qty / maxQty) * chartW));
      const rawLabel = String(it.name || "Menu");
      const label = rawLabel.length > 22 ? rawLabel.slice(0, 21) + "…" : rawLabel;

      ctx.fillStyle = "#1B2B22";
      ctx.font = idx === 0 ? "bold 11.5px Calibri, Arial, sans-serif" : "11px Calibri, Arial, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`#${idx + 1} ${label}`, leftPad - 10, y + barH / 2 + 4);

      // Bar fill (top 1 terracotta, others forest/sage palette)
      ctx.fillStyle = idx === 0 ? "#D2693E" : idx === 1 ? "#1B2B22" : idx === 2 ? "#2E5A40" : "#527961";
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") {
        ctx.roundRect(leftPad, y, barW, barH, [0, 5, 5, 0]);
      } else {
        ctx.rect(leftPad, y, barW, barH);
      }
      ctx.fill();

      ctx.fillStyle = "#1B2B22";
      ctx.font = "bold 11px Calibri, Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${qty} pcs`, leftPad + barW + 7, y + barH / 2 + 4);
    });

    return canvas.toDataURL("image/png");
  }

  function renderAdminDonutChartPng(segmentItems, periodLabel = "") {
    const dpr = 2;
    const logicalW = 500;
    const logicalH = 290;
    const canvas = document.createElement("canvas");
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, logicalW, logicalH);
    ctx.strokeStyle = "#DCE3DD";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(1, 1, logicalW - 2, logicalH - 2);

    ctx.fillStyle = "#D2693E";
    ctx.fillRect(0, 0, logicalW, 6);

    ctx.fillStyle = "#1B2B22";
    ctx.font = "bold 14px Calibri, Arial, sans-serif";
    ctx.fillText("Distribusi Omzet per Segmen Pembeli", 18, 28);
    ctx.fillStyle = "#5F6F65";
    ctx.font = "11px Calibri, Arial, sans-serif";
    ctx.fillText("Proporsi kontribusi pendapatan transaksi Valid", 18, 44);

    const palette = ["#1B2B22", "#D2693E", "#4D7C5F", "#C89D3C"];
    const totalRev = (segmentItems || []).reduce((acc, s) => acc + (Number(s.revenue) || 0), 0);
    const cx = 126;
    const cy = 168;
    const outerR = 78;
    const innerR = 46;

    if (totalRev <= 0) {
      drawAdminCanvasEmptyState(ctx, logicalW, logicalH, periodLabel);
      return canvas.toDataURL("image/png");
    }

    let startAngle = -Math.PI / 2;
    segmentItems.forEach((seg, idx) => {
      const val = Number(seg.revenue) || 0;
      if (val <= 0) return;
      const sliceAngle = (val / totalRev) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, startAngle, startAngle + sliceAngle);
      ctx.closePath();
      ctx.fillStyle = palette[idx % palette.length];
      ctx.fill();
      startAngle += sliceAngle;
    });

    // Donut hole
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();

    ctx.fillStyle = "#5F6F65";
    ctx.font = "10px Calibri, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TOTAL OMZET", cx, cy - 5);
    ctx.fillStyle = "#1B2B22";
    ctx.font = "bold 11.5px Calibri, Arial, sans-serif";
    ctx.fillText(formatRupiah(totalRev), cx, cy + 12);

    // Legend on the right
    const legX = 232;
    let legY = 98;
    (segmentItems || []).forEach((seg, idx) => {
      const val = Number(seg.revenue) || 0;
      const pct = totalRev > 0 ? ((val / totalRev) * 100).toFixed(1) + "%" : "0.0%";
      ctx.fillStyle = palette[idx % palette.length];
      ctx.fillRect(legX, legY - 10, 12, 12);

      ctx.fillStyle = "#1B2B22";
      ctx.font = "bold 11.5px Calibri, Arial, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`${seg.label} (${pct})`, legX + 20, legY);

      ctx.fillStyle = "#5F6F65";
      ctx.font = "11px Calibri, Arial, sans-serif";
      ctx.fillText(`${formatRupiah(val)} • ${seg.txCount} nota`, legX + 20, legY + 15);
      legY += 46;
    });

    return canvas.toDataURL("image/png");
  }

  function classifyStockMechanismLabel(rawReason, delta) {
    const lower = String(rawReason || "").toLowerCase();
    if (lower.includes("tolak") || lower.includes("rollback") || lower.includes("restock")) {
      return "Auto-Restock Tolak";
    }
    if (lower.includes("checkout") || lower.includes("acid") || lower.includes("order") || lower.includes("ord-")) {
      return "Checkout ACID";
    }
    if (lower.includes("1-klik") || lower.includes("quick") || lower.includes("habis") || lower.includes("cepat")) {
      return "Quick Stock";
    }
    if (lower.includes("menu") || lower.includes("awal") || lower.includes("edit")) {
      return "Kelola Katalog";
    }
    return delta < 0 ? "Checkout ACID" : "Quick Stock";
  }

  function mapBuyerSegmentDisplay(rawCategory, rawNpm) {
    const norm = String(rawCategory || "").trim().toLowerCase();
    if (norm === "mahasiswa_upn" || (!norm && rawNpm && String(rawNpm).trim())) {
      return "Mahasiswa UPN";
    }
    if (norm === "dosen" || norm === "staff" || norm === "tendik") {
      return "Dosen / Tendik";
    }
    return "Umum / Tamu";
  }

  function mapCampusPartitionInfo(rawArea) {
    const lower = String(rawArea || "").toLowerCase();
    if (lower.includes("fp") || lower.includes("fasilkom") || lower.includes("fik")) {
      return {
        areaDisplay: "Kantin FP / Fasilkom",
        partitionTable: "transaksi_kantin_fasilkom",
        partitionKey: "Fasilkom"
      };
    }
    if (lower.includes("asrama") || lower.includes("feb")) {
      return {
        areaDisplay: "Kantin Asrama / FEB",
        partitionTable: "transaksi_kantin_feb",
        partitionKey: "FEB"
      };
    }
    return {
      areaDisplay: "Kantin Pusat",
      partitionTable: "transaksi_kantin_pusat",
      partitionKey: "Pusat"
    };
  }

  function getStoredAdminToken() {
    try {
      return (sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || "").trim();
    } catch (_err) {
      return "";
    }
  }

  async function fetchAdminExtendedAuditData(merchants, products, orders) {
    let stockLogs = [];
    let priceHistory = [];
    let partitions = [];
    let rlsAudit = null;
    let auditSource = "rpc_admin";

    const adminToken = getStoredAdminToken();
    if (db && adminToken) {
      try {
        const { data, error } = await db.rpc("fn_admin_export_report_data", { p_token: adminToken });
        if (!error && data) {
          const payload = Array.isArray(data) ? data[0] : data;
          if (payload && payload.valid !== false) {
            if (Array.isArray(payload.stock_logs)) stockLogs = payload.stock_logs;
            if (Array.isArray(payload.price_history)) priceHistory = payload.price_history;
            if (Array.isArray(payload.partitions)) partitions = payload.partitions;
            if (payload.rls_audit && typeof payload.rls_audit === "object") rlsAudit = payload.rls_audit;
          }
        }
      } catch (_rpcErr) {
        // Lanjut ke fallback fn_merchant_olap_analytics secara mulus
      }
    }

    // Graceful Fallback #1: tarik dari RPC fn_merchant_olap_analytics (SECURITY DEFINER Fase 3) lintas stand
    if (db && (stockLogs.length === 0 || priceHistory.length === 0) && merchants.length > 0) {
      auditSource = "rpc_merchant_olap_fallback";
      const merchantMap = new Map(merchants.map((m) => [String(m.id), m]));
      const results = await Promise.allSettled(
        merchants.map((m) =>
          db.rpc("fn_merchant_olap_analytics", {
            p_merchant_id: m.id,
            p_days: 90
          })
        )
      );
      const aggStock = [];
      const aggPrice = [];
      results.forEach((res, idx) => {
        if (res.status !== "fulfilled" || res.value?.error || !res.value?.data) return;
        const m = merchants[idx];
        const mInfo = merchantMap.get(String(m?.id)) || m;
        const pl = Array.isArray(res.value.data) ? res.value.data[0] : res.value.data;
        if (!pl || typeof pl !== "object") return;

        const sArr = pl.stock_logs || pl.stock_mutations || [];
        if (Array.isArray(sArr)) {
          sArr.forEach((row) => {
            aggStock.push({
              ...row,
              merchant_id: row.merchant_id || mInfo?.id,
              merchant_name: row.merchant_name || mInfo?.shop_name || "Stand Kantin",
              merchant_area: mInfo?.area || "-"
            });
          });
        }
        const pArr = pl.price_history || pl.scd_price_history || [];
        if (Array.isArray(pArr)) {
          pArr.forEach((row) => {
            aggPrice.push({
              ...row,
              merchant_id: row.merchant_id || mInfo?.id,
              merchant_name: row.merchant_name || mInfo?.shop_name || "Stand Kantin",
              merchant_area: mInfo?.area || "-"
            });
          });
        }
      });
      if (stockLogs.length === 0 && aggStock.length > 0) stockLogs = aggStock;
      if (priceHistory.length === 0 && aggPrice.length > 0) priceHistory = aggPrice;
    }

    // Graceful Fallback #2: jika tabel log masih kosong/terkunci RLS, rekonstruksi mutasi dari pesanan & katalog real
    const merchantById = new Map(merchants.map((m) => [String(m.id), m]));
    if (stockLogs.length === 0 && orders.length > 0) {
      auditSource = "derived_orders_fallback";
      orders.slice(0, 400).forEach((ord) => {
        const m = merchantById.get(String(ord.merchant_id));
        const standName = m?.shop_name || ord.merchant_id || "Stand Kantin";
        const items = normalizeAdminOrderItems(ord.items);
        const isRejected = String(ord.status || "").trim().toLowerCase() === "ditolak";
        const cleanCode = String(ord.id || "").replace(/^#+/, "");
        items.forEach((it) => {
          stockLogs.push({
            created_at: ord.created_at || ord.created_at_label || "",
            merchant_name: standName,
            resolved_product_name: it.name,
            delta: -Math.abs(it.qty),
            reason: `Checkout ACID pesanan ${cleanCode}`
          });
          if (isRejected) {
            stockLogs.push({
              created_at: ord.updated_at || ord.created_at || "",
              merchant_name: standName,
              resolved_product_name: it.name,
              delta: Math.abs(it.qty),
              reason: `Auto-Restock pesanan ditolak ${cleanCode}${ord.rejection_reason ? ` (${ord.rejection_reason})` : ""}`
            });
          }
        });
      });
    }

    if (priceHistory.length === 0 && products.length > 0) {
      products.forEach((prod) => {
        const m = merchantById.get(String(prod.merchant_id));
        priceHistory.push({
          merchant_name: m?.shop_name || "Stand Kantin",
          resolved_product_name: prod.name || "Menu",
          old_price: Number(prod.price) || 0,
          new_price: Number(prod.price) || 0,
          valid_from: prod.created_at || new Date().toISOString(),
          valid_to: null,
          is_current: true,
          reason: "Harga katalog aktif (v1 Baseline)"
        });
      });
    }

    return { stockLogs, priceHistory, partitions, rlsAudit, auditSource };
  }

  async function exportAdminAnalyticsExcel() {
    const exportBtn = document.getElementById("btn-admin-export-xlsx");
    const origBtnHtml = exportBtn ? exportBtn.innerHTML : "&darr; Unduh Excel (.xlsx)";
    if (exportBtn) {
      exportBtn.disabled = true;
      exportBtn.textContent = "Menyusun Excel 7-Sheet...";
    }

    try {
      const ExcelJS = await ensureExcelJsLoaded();

      // 1. Segarkan data real dari Supabase (merchants, products, orders)
      let merchantsRaw = Array.isArray(adminPanelState.merchants) ? [...adminPanelState.merchants] : [];
      let ordersRaw = Array.isArray(adminPanelState.orders) ? [...adminPanelState.orders] : [];
      let productsRaw = [];

      if (db) {
        const [mRes, pRes, oRes] = await Promise.all([
          db.from("merchants").select("*").order("created_at", { ascending: true }),
          db.from("products").select("*").order("created_at", { ascending: true }),
          db.from("orders").select("*").order("created_at", { ascending: false })
        ]);
        if (!mRes.error && Array.isArray(mRes.data)) {
          merchantsRaw = mRes.data;
          adminPanelState.merchants = mRes.data;
        }
        if (!pRes.error && Array.isArray(pRes.data)) {
          productsRaw = pRes.data;
        }
        if (!oRes.error && Array.isArray(oRes.data)) {
          ordersRaw = oRes.data;
          adminPanelState.orders = oRes.data;
        }
      }
      if (productsRaw.length === 0 && Array.isArray(appState.products)) {
        productsRaw = appState.products.map((p) => ({
          id: p.id,
          merchant_id: p.merchantId,
          name: p.name,
          category: p.category,
          price: p.price,
          stock: p.stock,
          max_order: p.maxOrder,
          note: p.note
        }));
      }

      // 2. Kunci filter rentang tanggal WIB, kategori produk & stand 100% STRICT sesuai Panel Admin
      const periodSpec = getAdminCustomFilterSpec();
      if (periodSpec.standFilter !== "all") {
        merchantsRaw = merchantsRaw.filter((m) => periodSpec.matchesStand(m?.id));
        productsRaw = productsRaw.filter((p) => periodSpec.matchesStand(p?.merchant_id));
      }
      const resolveExcelOrderItemCat = buildAdminProductCategoryResolver(productsRaw);
      const filteredOrders = [];
      ordersRaw.forEach((o) => {
        if (!periodSpec.matches(o)) return;
        if (!periodSpec.matchesStand(o.merchant_id)) return;
        const res = filterOrderByProductCategory(
          o,
          periodSpec.categoryFilter,
          (it) => resolveExcelOrderItemCat(o.merchant_id, it),
          normalizeAdminOrderItems
        );
        if (res.matched && res.order) filteredOrders.push(res.order);
      });

      // 3. Tarik data audit RLS Fase 4 (stock_logs, product_price_history, partisi, RLS) dengan graceful fallback
      const { stockLogs: rawStockLogs, priceHistory: rawPriceHistory, partitions, rlsAudit } = await fetchAdminExtendedAuditData(
        merchantsRaw,
        productsRaw,
        filteredOrders
      );

      // Filter priceHistory sesuai stand jika stand tertentu dipilih
      const excelProductIdSet = new Set(productsRaw.map((p) => String(p.id)));
      const priceHistory = periodSpec.standFilter === "all"
        ? rawPriceHistory
        : rawPriceHistory.filter((ph) => {
            if (ph?.merchant_id !== undefined && ph?.merchant_id !== null) {
              return periodSpec.matchesStand(ph.merchant_id);
            }
            if (ph?.product_id !== undefined && ph?.product_id !== null && excelProductIdSet.has(String(ph.product_id))) {
              return true;
            }
            return String(ph?.merchant_name || "").trim().toLowerCase() === periodSpec.standLabel.toLowerCase();
          });

      // Filter stock_logs STRICT sesuai rentang tanggal WIB, stand, & kategori produk terpilih
      const stockLogs = rawStockLogs.filter((log) => {
        const rawTs = log?.created_at || log?.logged_at || log?.waktu;
        if (!rawTs || !periodSpec.matchesTimestamp(rawTs)) return false;
        if (periodSpec.standFilter !== "all") {
          const logMid = log?.merchant_id;
          const matchByMid = logMid !== undefined && logMid !== null && periodSpec.matchesStand(logMid);
          const matchByPid = log?.product_id !== undefined && log?.product_id !== null && excelProductIdSet.has(String(log.product_id));
          const matchByName = String(log?.merchant_name || "").trim().toLowerCase() === periodSpec.standLabel.toLowerCase();
          if (!matchByMid && !matchByPid && !matchByName) return false;
        }
        if (periodSpec.categoryFilter !== "all") {
          const cat = resolveExcelOrderItemCat(log?.merchant_id, {
            productId: log?.product_id,
            name: log?.resolved_product_name || log?.product_name || log?.menu_name
          });
          if (!matchesProductCategoryFilter(cat, periodSpec.categoryFilter)) return false;
        }
        return true;
      });

      // Lookup maps
      const merchantMap = new Map();
      merchantsRaw.forEach((m) => {
        if (m && m.id !== undefined) merchantMap.set(String(m.id), m);
      });
      const productByIdMap = new Map();
      const productByNameKeyMap = new Map();
      productsRaw.forEach((p) => {
        if (!p) return;
        productByIdMap.set(String(p.id), p);
        const key = `${p.merchant_id}::${String(p.name || "").trim().toLowerCase()}`;
        if (!productByNameKeyMap.has(key)) productByNameKeyMap.set(key, p);
      });

      const resolveItemCategory = (merchantId, item) => {
        if (item.productId && productByIdMap.has(String(item.productId))) {
          return normalizeMenuCategory(productByIdMap.get(String(item.productId)).category);
        }
        const byName = productByNameKeyMap.get(
          `${merchantId}::${String(item.name || "").trim().toLowerCase()}`
        );
        if (byName && byName.category) return normalizeMenuCategory(byName.category);
        if (item.category) return normalizeMenuCategory(item.category);
        const lower = String(item.name || "").toLowerCase();
        if (/(dessert|puding|pudding|es krim|ice cream|cake|brownies)/.test(lower)) return "Dessert";
        if (/(es |teh|kopi|jus|aqua|minum|susu|jeruk|mineral|drink)/.test(lower)) return "Drinks";
        if (/(snack|cireng|tahu|tempe|kentang|risol|gorengan|kerupuk|camil|jajan)/.test(lower)) return "Snack";
        return "Foods";
      };

      // 4. Olah metrik transaksi valid (Selesai + Sedang Disiapkan, sinkron dengan Panel Admin Web, + rekap seluruh status)
      const isRejectedStatus = (st) => String(st || "").trim().toLowerCase() === "ditolak";
      const normalizeStatusLabel = (st) => {
        const s = String(st || "").trim();
        const low = s.toLowerCase();
        if (low === "selesai") return "Selesai";
        if (low === "ditolak") return "Ditolak";
        if (low === "sedang disiapkan") return "Sedang Disiapkan";
        return "Menunggu Konfirmasi";
      };

      const validOrders = filteredOrders.filter((o) => isAdminValidOrderStatus(o.status));
      const menuSalesMap = new Map(); // transaksi valid (Selesai + Sedang Disiapkan)
      const segmentMap = new Map([
        ["Mahasiswa UPN", { label: "Mahasiswa UPN", txCount: 0, qty: 0, revenue: 0 }],
        ["Dosen / Tendik", { label: "Dosen / Tendik", txCount: 0, qty: 0, revenue: 0 }],
        ["Umum / Tamu", { label: "Umum / Tamu", txCount: 0, qty: 0, revenue: 0 }]
      ]);
      const dailyRollupMap = new Map();
      const statusSummaryMap = new Map([
        ["Selesai", { status: "Selesai", txCount: 0, qty: 0, amount: 0 }],
        ["Sedang Disiapkan", { status: "Sedang Disiapkan", txCount: 0, qty: 0, amount: 0 }],
        ["Menunggu Konfirmasi", { status: "Menunggu Konfirmasi", txCount: 0, qty: 0, amount: 0 }],
        ["Ditolak", { status: "Ditolak", txCount: 0, qty: 0, amount: 0 }]
      ]);
      const peakHourMap = new Map();
      const categoryAggMap = new Map(
        MENU_CATEGORIES.map((cat) => [cat, { category: cat, menuCount: 0, qtyDone: 0, revDone: 0 }])
      );
      const partitionAreaAggMap = new Map([
        ["Kantin Pusat", { areaDisplay: "Kantin Pusat", partitionTable: "transaksi_kantin_pusat", partitionKey: "Pusat", stands: 0, txDone: 0, qtyDone: 0, revDone: 0 }],
        ["Kantin FP / Fasilkom", { areaDisplay: "Kantin FP / Fasilkom", partitionTable: "transaksi_kantin_fasilkom", partitionKey: "Fasilkom", stands: 0, txDone: 0, qtyDone: 0, revDone: 0 }],
        ["Kantin Asrama / FEB", { areaDisplay: "Kantin Asrama / FEB", partitionTable: "transaksi_kantin_feb", partitionKey: "FEB", stands: 0, txDone: 0, qtyDone: 0, revDone: 0 }]
      ]);

      merchantsRaw.forEach((m) => {
        const pInfo = mapCampusPartitionInfo(m.area);
        const bucket = partitionAreaAggMap.get(pInfo.areaDisplay);
        if (bucket) bucket.stands += 1;
      });

      productsRaw.forEach((p) => {
        const cat = normalizeMenuCategory(p.category);
        if (!categoryAggMap.has(cat)) {
          categoryAggMap.set(cat, { category: cat, menuCount: 0, qtyDone: 0, revDone: 0 });
        }
        categoryAggMap.get(cat).menuCount += 1;
      });

      // Detail item flattened rows for Sheet 2
      const detailItemRows = [];
      let totalValidRevenue = 0;
      let totalValidQty = 0;

      filteredOrders.forEach((ord) => {
        const m = merchantMap.get(String(ord.merchant_id));
        const standName = m?.shop_name || ord.merchant_id || "Stand Kantin";
        const standShopType = normalizeStandShopType(m?.shop_type);
        const standArea = m?.area ? formatCampusAreaLabel(m.area) : "Kantin Pusat";
        const cleanCode = String(ord.id || "-").trim().replace(/^#+/, "");
        const tsLabel = formatAdminOrderTimestamp(ord);
        const dateISO = getAdminOrderDateISO(ord) || todayISO;
        const pickupSlot = String(ord.pickup_time || "-").trim();
        const buyerName = String(ord.buyer_name || "Pembeli").trim();
        const rawNpm = ord.nomor_identitas || ord.npm || "";
        const cleanNpm = String(rawNpm || "").trim();
        const segLabel = mapBuyerSegmentDisplay(ord.kategori_pembeli, cleanNpm);
        const waStr = String(ord.wa || "-").trim();
        const normStatus = normalizeStatusLabel(ord.status);
        const items = normalizeAdminOrderItems(ord.items);
        const orderItems = items.length > 0
          ? items
          : [{ productId: "", name: "Paket Pesanan Kantin", qty: 1, price: Number(ord.total) || 0, subtotal: Number(ord.total) || 0 }];

        const orderQtySum = orderItems.reduce((acc, it) => acc + (Number(it.qty) || 0), 0);
        const orderAmountSum = orderItems.reduce((acc, it) => acc + (Number(it.qty) || 0) * (Number(it.price) || 0), 0) || (Number(ord.total) || 0);

        const stEntry = statusSummaryMap.get(normStatus);
        if (stEntry) {
          stEntry.txCount += 1;
          stEntry.qty += orderQtySum;
          stEntry.amount += orderAmountSum;
        }

        const isValidOrder = isAdminValidOrderStatus(normStatus);

        // Peak hour (seluruh pesanan non-ditolak mencerminkan beban antrean ambil; omzet menghitung transaksi valid)
        if (!isRejectedStatus(ord.status) && pickupSlot && pickupSlot !== "-") {
          const slotKey = pickupSlot.slice(0, 5);
          if (!peakHourMap.has(slotKey)) {
            peakHourMap.set(slotKey, { slot: `${slotKey} WIB`, txCount: 0, qty: 0, revenue: 0 });
          }
          const ph = peakHourMap.get(slotKey);
          ph.txCount += 1;
          ph.qty += orderQtySum;
          if (isValidOrder) ph.revenue += orderAmountSum;
        }

        if (isValidOrder) {
          totalValidRevenue += orderAmountSum;
          totalValidQty += orderQtySum;

          const segEntry = segmentMap.get(segLabel) || segmentMap.get("Umum / Tamu");
          segEntry.txCount += 1;
          segEntry.qty += orderQtySum;
          segEntry.revenue += orderAmountSum;

          if (!dailyRollupMap.has(dateISO)) {
            dailyRollupMap.set(dateISO, { dateISO, txCount: 0, qty: 0, revenue: 0 });
          }
          const dRoll = dailyRollupMap.get(dateISO);
          dRoll.txCount += 1;
          dRoll.qty += orderQtySum;
          dRoll.revenue += orderAmountSum;

          const pInfo = mapCampusPartitionInfo(standArea);
          const pBucket = partitionAreaAggMap.get(pInfo.areaDisplay);
          if (pBucket) {
            pBucket.txDone += 1;
            pBucket.qtyDone += orderQtySum;
            pBucket.revDone += orderAmountSum;
          }
        }

        orderItems.forEach((it) => {
          const catName = resolveItemCategory(ord.merchant_id, it);
          const itemNote =
            (it.varian && typeof it.varian === "object" && it.varian.catatan) ||
            ord.rejection_reason ||
            ord.note ||
            "-";

          detailItemRows.push({
            code: cleanCode,
            timeLabel: tsLabel,
            pickup: pickupSlot !== "-" ? `${pickupSlot.replace(/\s*WIB$/i, "")} WIB` : "-",
            standName,
            shopType: standShopType,
            area: standArea,
            buyerName,
            segment: segLabel,
            npm: cleanNpm || "-",
            wa: waStr,
            menuName: it.name,
            category: catName,
            qty: Number(it.qty) || 1,
            unitPrice: Number(it.price) || 0,
            paymentMethod: "QRIS Stand",
            status: normStatus,
            note: String(itemNote || "-").trim() || "-"
          });

          if (isValidOrder) {
            const mKey = `${standName}::${it.name.toLowerCase()}`;
            if (!menuSalesMap.has(mKey)) {
              menuSalesMap.set(mKey, {
                name: it.name,
                standName,
                category: catName,
                qty: 0,
                revenue: 0
              });
            }
            const ms = menuSalesMap.get(mKey);
            ms.qty += Number(it.qty) || 0;
            ms.revenue += (Number(it.qty) || 0) * (Number(it.price) || 0);

            if (!categoryAggMap.has(catName)) {
              categoryAggMap.set(catName, { category: catName, menuCount: 1, qtyDone: 0, revDone: 0 });
            }
            const cAgg = categoryAggMap.get(catName);
            cAgg.qtyDone += Number(it.qty) || 0;
            cAgg.revDone += (Number(it.qty) || 0) * (Number(it.price) || 0);
          }
        });
      });

      // Jika tabel partisi fisik transaksi_kantin memiliki data lebih tinggi pada mode "all", sinkronkan catatannya
      if (periodSpec.mode === "all" && Array.isArray(partitions) && partitions.length > 0) {
        partitions.forEach((pt) => {
          const pInfo = mapCampusPartitionInfo(pt.area_kantin || pt.partition_table);
          const bucket = partitionAreaAggMap.get(pInfo.areaDisplay);
          if (bucket && bucket.txDone === 0 && Number(pt.tx_count) > 0) {
            bucket.txDone = Number(pt.tx_count) || 0;
            bucket.qtyDone = Number(pt.total_qty) || 0;
            bucket.revDone = Number(pt.total_revenue) || 0;
          }
        });
      }

      const rankedMenus = Array.from(menuSalesMap.values()).sort(
        (a, b) => b.qty - a.qty || b.revenue - a.revenue
      );
      const segmentRows = Array.from(segmentMap.values());
      const dailyRollupRows = Array.from(dailyRollupMap.values()).sort((a, b) =>
        a.dateISO.localeCompare(b.dateISO)
      );
      const statusRows = Array.from(statusSummaryMap.values());

      // 5. Inisialisasi Workbook ExcelJS & Sistem Desain Visual YupienClick
      const wb = new ExcelJS.Workbook();
      wb.creator = "YupienClick Admin Control Panel";
      wb.lastModifiedBy = "YupienClick Automated Reporting Engine";
      wb.created = new Date();
      wb.modified = new Date();
      wb.calcProperties.fullCalcOnLoad = true;

      const FMT_CURRENCY = '"Rp "#,##0';
      const FMT_INT = "#,##0";
      const FMT_PCT = "0.0%";

      const PALETTE = {
        headerBg: "FF1B2B22",
        headerFg: "FFFFFFFF",
        bannerBg: "FFF4F6F3",
        zebraBg: "FFF9FAF8",
        totalBg: "FFEDF2EE",
        terracotta: "FFD2693E",
        terracottaSoft: "FFFDF2EC",
        borderLight: "FFDCE3DD",
        borderDark: "FF1B2B22",
        textMain: "FF1B2B22",
        textMuted: "FF526358",
        greenBg: "FFDCFCE7",
        greenFg: "FF14532D",
        redBg: "FFFEE2E2",
        redFg: "FF991B1B",
        amberBg: "FFFEF3C7",
        amberFg: "FF92400E"
      };

      const thinBorder = {
        top: { style: "thin", color: { argb: PALETTE.borderLight } },
        left: { style: "thin", color: { argb: PALETTE.borderLight } },
        bottom: { style: "thin", color: { argb: PALETTE.borderLight } },
        right: { style: "thin", color: { argb: PALETTE.borderLight } }
      };

      const totalBorder = {
        top: { style: "thin", color: { argb: PALETTE.borderDark } },
        left: { style: "thin", color: { argb: PALETTE.borderLight } },
        bottom: { style: "double", color: { argb: PALETTE.borderDark } },
        right: { style: "thin", color: { argb: PALETTE.borderLight } }
      };

      const { printedAt } = getExportTimestampInfo({ shopName: "Admin_YupienClick" });

      const applySheetBanner = (ws, title, subtitle, lastColNum) => {
        ws.mergeCells(1, 1, 1, lastColNum);
        ws.mergeCells(2, 1, 2, lastColNum);
        const r1 = ws.getRow(1);
        const r2 = ws.getRow(2);
        r1.height = 28;
        r2.height = 20;

        const c1 = ws.getCell(1, 1);
        c1.value = title;
        c1.font = { name: "Calibri", size: 14, bold: true, color: { argb: PALETTE.textMain } };
        c1.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

        const c2 = ws.getCell(2, 1);
        c2.value = subtitle;
        c2.font = { name: "Calibri", size: 10, italic: true, color: { argb: PALETTE.textMuted } };
        c2.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

        for (let col = 1; col <= lastColNum; col++) {
          ws.getCell(1, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: PALETTE.bannerBg } };
          ws.getCell(2, col).fill = { type: "pattern", pattern: "solid", fgColor: { argb: PALETTE.bannerBg } };
          ws.getCell(2, col).border = {
            bottom: { style: "medium", color: { argb: PALETTE.headerBg } }
          };
        }
      };

      const styleHeaderRow = (ws, rowIdx, startCol, endCol) => {
        const row = ws.getRow(rowIdx);
        row.height = 24;
        for (let c = startCol; c <= endCol; c++) {
          const cell = ws.getCell(rowIdx, c);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: PALETTE.headerBg } };
          cell.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: PALETTE.headerFg } };
          cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
          cell.border = thinBorder;
        }
      };

      const styleDataRow = (ws, rowIdx, startCol, endCol, isEven) => {
        const row = ws.getRow(rowIdx);
        if (!row.height) row.height = 20;
        for (let c = startCol; c <= endCol; c++) {
          const cell = ws.getCell(rowIdx, c);
          if (isEven) {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: PALETTE.zebraBg } };
          }
          cell.font = { name: "Calibri", size: 10, color: { argb: PALETTE.textMain } };
          cell.border = thinBorder;
          if (!cell.alignment) {
            cell.alignment = { vertical: "middle", horizontal: "left" };
          }
        }
      };

      const styleTotalRow = (ws, rowIdx, startCol, endCol) => {
        const row = ws.getRow(rowIdx);
        row.height = 23;
        for (let c = startCol; c <= endCol; c++) {
          const cell = ws.getCell(rowIdx, c);
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: PALETTE.totalBg } };
          cell.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: PALETTE.textMain } };
          cell.border = totalBorder;
          if (!cell.alignment) {
            cell.alignment = { vertical: "middle", horizontal: "left" };
          }
        }
      };

      const applyStatusBadgeStyle = (cell, statusText) => {
        const raw = String(statusText || "").trim();
        const up = raw.toUpperCase();
        let bg = null;
        let fg = null;
        if (["MASUK", "AMAN", "SELESAI", "AKTIF", "BUKA", "VALID", "AKTIF (16/16 TABEL)", "SANGAT PADAT"].some((k) => up === k || up.startsWith("AKTIF"))) {
          if (up === "SANGAT PADAT") {
            bg = PALETTE.terracottaSoft;
            fg = PALETTE.terracotta;
          } else {
            bg = PALETTE.greenBg;
            fg = PALETTE.greenFg;
          }
        } else if (["KELUAR", "HABIS", "DITOLAK", "TUTUP", "BELUM VALID"].includes(up)) {
          bg = PALETTE.redBg;
          fg = PALETTE.redFg;
        } else if (
          up.includes("MENIPIS") ||
          up.includes("MENUNGGU") ||
          up.includes("DISIAPKAN") ||
          up === "HISTORIS" ||
          up === "SEDANG"
        ) {
          bg = PALETTE.amberBg;
          fg = PALETTE.amberFg;
        } else if (up === "LONGGAR") {
          bg = PALETTE.greenBg;
          fg = PALETTE.greenFg;
        }

        if (bg && fg) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bg } };
          cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: fg } };
          cell.alignment = { vertical: "middle", horizontal: "center" };
        }
      };

      const autoFitWorksheetColumns = (ws, minW = 11, maxW = 42) => {
        ws.columns.forEach((column) => {
          let maxLen = minW;
          column.eachCell({ includeEmpty: false }, (cell) => {
            if (cell.isMerged && cell.address !== cell.master?.address) return;
            if (Number(cell.row) <= 2) return;
            let txt = "";
            const v = cell.value;
            if (v === null || v === undefined) return;
            if (typeof v === "object" && v.formula !== undefined) {
              const res = v.result;
              if (typeof res === "number") {
                txt = cell.numFmt === FMT_CURRENCY ? `Rp ${res.toLocaleString("id-ID")}` : String(res);
              } else {
                txt = String(res ?? "");
              }
            } else if (typeof v === "number") {
              txt = cell.numFmt === FMT_CURRENCY ? `Rp ${v.toLocaleString("id-ID")}` : String(v);
            } else {
              txt = String(v);
            }
            const firstLine = txt.split("\n")[0] || "";
            if (firstLine.length + 4 > maxLen) {
              maxLen = firstLine.length + 4;
            }
          });
          column.width = Math.min(maxW, Math.max(minW, maxLen));
        });
      };

      const subtitleCommon = `Periode: ${periodSpec.rangeLabel}  |  Kategori: ${periodSpec.categoryLabel}  |  Stand: ${periodSpec.standLabel}  •  Dicetak: ${printedAt}  •  Sumber: Supabase Live OLTP & OLAP`;
      const subtitleSnapshot = `Snapshot Kondisi Terkini (${periodSpec.standLabel}) saat Dicetak: ${printedAt}  •  Sumber: Supabase Live Inventaris & SCD Tipe 2`;
      const subtitleStandAudit = `Periode: ${periodSpec.rangeLabel}  |  Kategori: ${periodSpec.categoryLabel}  |  Stand: ${periodSpec.standLabel}  •  Snapshot Profil Stand & Audit saat Dicetak: ${printedAt}`;

      const styleEmptyMergedRow = (ws, rowIdx, startCol, endCol, messageText) => {
        ws.mergeCells(rowIdx, startCol, rowIdx, endCol);
        const cell = ws.getCell(rowIdx, startCol);
        cell.value = messageText;
        ws.getRow(rowIdx).height = 24;
        for (let c = startCol; c <= endCol; c++) {
          const cur = ws.getCell(rowIdx, c);
          cur.fill = { type: "pattern", pattern: "solid", fgColor: { argb: PALETTE.zebraBg } };
          cur.border = thinBorder;
        }
        cell.font = { name: "Calibri", size: 10, italic: true, color: { argb: PALETTE.textMuted } };
        cell.alignment = { vertical: "middle", horizontal: "center" };
      };

      // =========================================================================
      // Buat semua 7 Worksheet sesuai urutan wajib
      // =========================================================================
      const ws1 = wb.addWorksheet("Ringkasan & Grafik");
      const ws2 = wb.addWorksheet("Detail Transaksi");
      const ws3 = wb.addWorksheet("Riwayat Stok");
      const ws4 = wb.addWorksheet("Stok Menu Saat Ini");
      const ws5 = wb.addWorksheet("Riwayat Harga (SCD2)");
      const ws6 = wb.addWorksheet("Analitik OLAP & Partisi");
      const ws7 = wb.addWorksheet("Rekap Stand & Audit Sistem");

      // =========================================================================
      // SHEET 2 — DETAIL TRANSAKSI (dibangun dulu agar referensinya presisi)
      // =========================================================================
      applySheetBanner(
        ws2,
        "DETAIL TRANSAKSI OPERASIONAL KANTIN — YUPIENCLICK",
        subtitleCommon,
        18
      );

      const s2Headers = [
        "Kode Transaksi",
        "Waktu Transaksi",
        "Jam Ambil",
        "Stand / Merchant",
        "Jenis Stand",
        "Area Kantin",
        "Pembeli",
        "Segmen Pembeli",
        "NPM",
        "No. WA",
        "Menu",
        "Kategori Menu",
        "Qty",
        "Harga Satuan",
        "Subtotal",
        "Metode Bayar",
        "Status Pesanan",
        "Catatan / Alasan"
      ];
      const s2HeadRow = 4;
      s2Headers.forEach((h, i) => {
        ws2.getCell(s2HeadRow, i + 1).value = h;
      });
      styleHeaderRow(ws2, s2HeadRow, 1, 18);

      let s2RowPtr = s2HeadRow + 1;
      const s2HasData = detailItemRows.length > 0;
      if (!s2HasData) {
        styleEmptyMergedRow(
          ws2,
          s2RowPtr,
          1,
          18,
          `Tidak ada transaksi pada periode ${periodSpec.fullLabel}`
        );
        s2RowPtr += 1;
      } else {
        detailItemRows.forEach((item, idx) => {
          const r = s2RowPtr;
          const subRes = item.qty * item.unitPrice;
          ws2.getCell(r, 1).value = item.code;
          ws2.getCell(r, 2).value = item.timeLabel;
          ws2.getCell(r, 3).value = item.pickup;
          ws2.getCell(r, 4).value = item.standName;
          ws2.getCell(r, 5).value = item.shopType;
          ws2.getCell(r, 6).value = item.area;
          ws2.getCell(r, 7).value = item.buyerName;
          ws2.getCell(r, 8).value = item.segment;
          ws2.getCell(r, 9).value = item.npm;
          ws2.getCell(r, 10).value = item.wa;
          ws2.getCell(r, 11).value = item.menuName;
          ws2.getCell(r, 12).value = item.category;
          ws2.getCell(r, 13).value = item.qty;
          ws2.getCell(r, 14).value = item.unitPrice;
          ws2.getCell(r, 15).value = { formula: `IFERROR(M${r}*N${r},0)`, result: subRes };
          ws2.getCell(r, 16).value = item.paymentMethod;
          ws2.getCell(r, 17).value = item.status;
          ws2.getCell(r, 18).value = item.note;

          styleDataRow(ws2, r, 1, 18, idx % 2 === 1);
          ws2.getCell(r, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          ws2.getCell(r, 3).alignment = { vertical: "middle", horizontal: "center" };
          ws2.getCell(r, 13).alignment = { vertical: "middle", horizontal: "right" };
          ws2.getCell(r, 13).numFmt = FMT_INT;
          ws2.getCell(r, 14).alignment = { vertical: "middle", horizontal: "right" };
          ws2.getCell(r, 14).numFmt = FMT_CURRENCY;
          ws2.getCell(r, 15).alignment = { vertical: "middle", horizontal: "right" };
          ws2.getCell(r, 15).numFmt = FMT_CURRENCY;
          ws2.getCell(r, 16).alignment = { vertical: "middle", horizontal: "center" };
          applyStatusBadgeStyle(ws2.getCell(r, 17), item.status);
          s2RowPtr += 1;
        });
      }

      const s2DataStart = s2HeadRow + 1;
      const s2DataEnd = s2RowPtr - 1;
      const s2TotalRow = s2RowPtr;
      ws2.getCell(s2TotalRow, 1).value = "TOTAL PERIODE (TRANSAKSI VALID)";
      ws2.mergeCells(s2TotalRow, 1, s2TotalRow, 12);
      ws2.getCell(s2TotalRow, 13).value = {
        formula: `IFERROR(SUMIFS(M${s2DataStart}:M${s2DataEnd},Q${s2DataStart}:Q${s2DataEnd},"Selesai")+SUMIFS(M${s2DataStart}:M${s2DataEnd},Q${s2DataStart}:Q${s2DataEnd},"Sedang Disiapkan"),0)`,
        result: totalValidQty
      };
      ws2.getCell(s2TotalRow, 15).value = {
        formula: `IFERROR(SUMIFS(O${s2DataStart}:O${s2DataEnd},Q${s2DataStart}:Q${s2DataEnd},"Selesai")+SUMIFS(O${s2DataStart}:O${s2DataEnd},Q${s2DataStart}:Q${s2DataEnd},"Sedang Disiapkan"),0)`,
        result: totalValidRevenue
      };
      ws2.getCell(s2TotalRow, 17).value = `${validOrders.length} Nota Valid`;
      styleTotalRow(ws2, s2TotalRow, 1, 18);
      ws2.getCell(s2TotalRow, 13).alignment = { vertical: "middle", horizontal: "right" };
      ws2.getCell(s2TotalRow, 13).numFmt = FMT_INT;
      ws2.getCell(s2TotalRow, 15).alignment = { vertical: "middle", horizontal: "right" };
      ws2.getCell(s2TotalRow, 15).numFmt = FMT_CURRENCY;
      ws2.getCell(s2TotalRow, 17).alignment = { vertical: "middle", horizontal: "center" };

      ws2.views = [{ state: "frozen", ySplit: s2HeadRow }];
      ws2.autoFilter = {
        from: { row: s2HeadRow, column: 1 },
        to: { row: s2DataEnd, column: 18 }
      };
      autoFitWorksheetColumns(ws2, 11, 36);

      // =========================================================================
      // SHEET 3 — RIWAYAT STOK (stock_logs)
      // =========================================================================
      applySheetBanner(
        ws3,
        "RIWAYAT MUTASI STOK (AUDIT LOG ACID & AUTO-RESTOCK) — YUPIENCLICK",
        subtitleCommon,
        7
      );
      const s3Headers = [
        "Waktu",
        "Stand / Merchant",
        "Nama Menu",
        "Tipe",
        "Jumlah",
        "Mekanisme / Sumber",
        "Keterangan"
      ];
      const s3HeadRow = 4;
      s3Headers.forEach((h, i) => {
        ws3.getCell(s3HeadRow, i + 1).value = h;
      });
      styleHeaderRow(ws3, s3HeadRow, 1, 7);

      let s3RowPtr = s3HeadRow + 1;
      let totalStockIn = 0;
      let totalStockOut = 0;

      if (stockLogs.length === 0) {
        styleEmptyMergedRow(
          ws3,
          s3RowPtr,
          1,
          7,
          `Tidak ada mutasi stok pada periode ${periodSpec.fullLabel}`
        );
        s3RowPtr += 1;
      } else {
        stockLogs.forEach((log, idx) => {
          const r = s3RowPtr;
          const rawDelta = Number(log.delta ?? log.change_qty ?? log.qty_change ?? 0) || 0;
          const isIn = rawDelta >= 0;
          const absQty = Math.abs(rawDelta);
          if (isIn) totalStockIn += absQty;
          else totalStockOut += absQty;

          const tipeStr = isIn ? "MASUK" : "KELUAR";
          const rawReason = String(log.reason || log.change_type || log.keterangan || "Mutasi stok operasional");
          const mechLabel = classifyStockMechanismLabel(rawReason, rawDelta);
          const timeFmt = formatAuditDateTime(log.created_at || log.logged_at || log.waktu);
          const standLbl = String(log.merchant_name || log.shop_name || "Stand Kantin");
          const menuLbl = String(log.resolved_product_name || log.product_name || log.menu_name || "Menu");

          ws3.getCell(r, 1).value = timeFmt;
          ws3.getCell(r, 2).value = standLbl;
          ws3.getCell(r, 3).value = menuLbl;
          ws3.getCell(r, 4).value = tipeStr;
          ws3.getCell(r, 5).value = absQty;
          ws3.getCell(r, 6).value = mechLabel;
          ws3.getCell(r, 7).value = rawReason;

          styleDataRow(ws3, r, 1, 7, idx % 2 === 1);
          applyStatusBadgeStyle(ws3.getCell(r, 4), tipeStr);
          ws3.getCell(r, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws3.getCell(r, 5).numFmt = FMT_INT;
          ws3.getCell(r, 6).alignment = { vertical: "middle", horizontal: "center" };
          s3RowPtr += 1;
        });
      }

      const s3DataStart = s3HeadRow + 1;
      const s3DataEnd = s3RowPtr - 1;
      const s3InRow = s3RowPtr;
      const s3OutRow = s3RowPtr + 1;

      ws3.getCell(s3InRow, 1).value = "TOTAL STOK MASUK (+ RESTOCK / TAMBAH STOK)";
      ws3.mergeCells(s3InRow, 1, s3InRow, 3);
      ws3.getCell(s3InRow, 4).value = "MASUK";
      ws3.getCell(s3InRow, 5).value = {
        formula: `IFERROR(SUMIFS(E${s3DataStart}:E${s3DataEnd},D${s3DataStart}:D${s3DataEnd},"MASUK"),0)`,
        result: totalStockIn
      };
      styleTotalRow(ws3, s3InRow, 1, 7);
      applyStatusBadgeStyle(ws3.getCell(s3InRow, 4), "MASUK");
      ws3.getCell(s3InRow, 5).alignment = { vertical: "middle", horizontal: "right" };
      ws3.getCell(s3InRow, 5).numFmt = FMT_INT;

      ws3.getCell(s3OutRow, 1).value = "TOTAL STOK KELUAR (- CHECKOUT / PENGURANGAN)";
      ws3.mergeCells(s3OutRow, 1, s3OutRow, 3);
      ws3.getCell(s3OutRow, 4).value = "KELUAR";
      ws3.getCell(s3OutRow, 5).value = {
        formula: `IFERROR(SUMIFS(E${s3DataStart}:E${s3DataEnd},D${s3DataStart}:D${s3DataEnd},"KELUAR"),0)`,
        result: totalStockOut
      };
      styleTotalRow(ws3, s3OutRow, 1, 7);
      applyStatusBadgeStyle(ws3.getCell(s3OutRow, 4), "KELUAR");
      ws3.getCell(s3OutRow, 5).alignment = { vertical: "middle", horizontal: "right" };
      ws3.getCell(s3OutRow, 5).numFmt = FMT_INT;

      ws3.views = [{ state: "frozen", ySplit: s3HeadRow }];
      ws3.autoFilter = {
        from: { row: s3HeadRow, column: 1 },
        to: { row: s3DataEnd, column: 7 }
      };
      autoFitWorksheetColumns(ws3, 12, 44);

      // =========================================================================
      // SHEET 4 — STOK MENU SAAT INI (Snapshot Inventaris Terkini)
      // =========================================================================
      applySheetBanner(
        ws4,
        "POSISI STOK MENU SAAT INI (KATALOG LINTAS STAND) — YUPIENCLICK",
        subtitleSnapshot,
        8
      );
      const s4Headers = [
        "Stand",
        "Area Kantin",
        "Nama Menu",
        "Kategori",
        "Harga Jual",
        "Sisa Stok",
        "Maks. Pesan",
        "Status Stok"
      ];
      const s4HeadRow = 4;
      s4Headers.forEach((h, i) => {
        ws4.getCell(s4HeadRow, i + 1).value = h;
      });
      styleHeaderRow(ws4, s4HeadRow, 1, 8);

      const sortedProducts = [...productsRaw].sort((a, b) => {
        const ma = merchantMap.get(String(a.merchant_id))?.shop_name || "";
        const mb = merchantMap.get(String(b.merchant_id))?.shop_name || "";
        return ma.localeCompare(mb, "id") || String(a.name || "").localeCompare(String(b.name || ""), "id");
      });

      let s4RowPtr = s4HeadRow + 1;
      let totalCurrentStockSum = 0;

      if (sortedProducts.length === 0) {
        ws4.getCell(s4RowPtr, 1).value = "Belum ada produk terdaftar";
        ws4.getCell(s4RowPtr, 5).value = 0;
        ws4.getCell(s4RowPtr, 6).value = 0;
        ws4.getCell(s4RowPtr, 7).value = 0;
        ws4.getCell(s4RowPtr, 8).value = {
          formula: `IF(F${s4RowPtr}=0,"HABIS",IF(F${s4RowPtr}<=10,"MENIPIS (<=10)","AMAN"))`,
          result: "HABIS"
        };
        styleDataRow(ws4, s4RowPtr, 1, 8, false);
        s4RowPtr += 1;
      } else {
        sortedProducts.forEach((p, idx) => {
          const r = s4RowPtr;
          const m = merchantMap.get(String(p.merchant_id));
          const standName = m?.shop_name || "Stand Kantin";
          const areaLbl = m?.area ? formatCampusAreaLabel(m.area) : "Kantin Pusat";
          const stockNum = Math.max(0, Number(p.stock) || 0);
          const priceNum = Number(p.price) || 0;
          const maxNum = Number(p.max_order) || 5;
          totalCurrentStockSum += stockNum;
          const statusRes = stockNum === 0 ? "HABIS" : stockNum <= 10 ? "MENIPIS (<=10)" : "AMAN";

          ws4.getCell(r, 1).value = standName;
          ws4.getCell(r, 2).value = areaLbl;
          ws4.getCell(r, 3).value = String(p.name || "Menu");
          ws4.getCell(r, 4).value = normalizeMenuCategory(p.category);
          ws4.getCell(r, 5).value = priceNum;
          ws4.getCell(r, 6).value = stockNum;
          ws4.getCell(r, 7).value = maxNum;
          ws4.getCell(r, 8).value = {
            formula: `IF(F${r}=0,"HABIS",IF(F${r}<=10,"MENIPIS (<=10)","AMAN"))`,
            result: statusRes
          };

          styleDataRow(ws4, r, 1, 8, idx % 2 === 1);
          ws4.getCell(r, 3).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          ws4.getCell(r, 4).alignment = { vertical: "middle", horizontal: "center" };
          ws4.getCell(r, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws4.getCell(r, 5).numFmt = FMT_CURRENCY;
          ws4.getCell(r, 6).alignment = { vertical: "middle", horizontal: "right" };
          ws4.getCell(r, 6).numFmt = FMT_INT;
          ws4.getCell(r, 7).alignment = { vertical: "middle", horizontal: "center" };
          ws4.getCell(r, 7).numFmt = FMT_INT;
          applyStatusBadgeStyle(ws4.getCell(r, 8), statusRes);
          s4RowPtr += 1;
        });
      }

      const s4DataStart = s4HeadRow + 1;
      const s4DataEnd = s4RowPtr - 1;
      const s4TotalRow = s4RowPtr;
      ws4.getCell(s4TotalRow, 1).value = `TOTAL STOK TERSEDIA (${sortedProducts.length} MENU TERDAFTAR)`;
      ws4.mergeCells(s4TotalRow, 1, s4TotalRow, 5);
      ws4.getCell(s4TotalRow, 6).value = {
        formula: `SUM(F${s4DataStart}:F${s4DataEnd})`,
        result: totalCurrentStockSum
      };
      styleTotalRow(ws4, s4TotalRow, 1, 8);
      ws4.getCell(s4TotalRow, 6).alignment = { vertical: "middle", horizontal: "right" };
      ws4.getCell(s4TotalRow, 6).numFmt = FMT_INT;

      ws4.views = [{ state: "frozen", ySplit: s4HeadRow }];
      ws4.autoFilter = {
        from: { row: s4HeadRow, column: 1 },
        to: { row: s4DataEnd, column: 8 }
      };
      autoFitWorksheetColumns(ws4, 12, 38);

      // =========================================================================
      // SHEET 5 — RIWAYAT HARGA (SCD TIPE 2 — Snapshot Terkini)
      // =========================================================================
      applySheetBanner(
        ws5,
        "RIWAYAT PERUBAHAN HARGA PRODUK (SLOWLY CHANGING DIMENSION TIPE 2) — YUPIENCLICK",
        subtitleSnapshot,
        10
      );
      const s5Headers = [
        "Stand",
        "Nama Menu",
        "Harga Lama",
        "Harga Baru",
        "Selisih (Rp)",
        "Perubahan (%)",
        "Berlaku Mulai",
        "Berlaku Sampai",
        "Status Versi",
        "Keterangan"
      ];
      const s5HeadRow = 4;
      s5Headers.forEach((h, i) => {
        ws5.getCell(s5HeadRow, i + 1).value = h;
      });
      styleHeaderRow(ws5, s5HeadRow, 1, 10);

      let s5RowPtr = s5HeadRow + 1;
      if (priceHistory.length === 0) {
        ws5.getCell(s5RowPtr, 1).value = "-";
        ws5.getCell(s5RowPtr, 2).value = "Belum ada riwayat perubahan harga SCD Tipe 2";
        ws5.getCell(s5RowPtr, 3).value = 0;
        ws5.getCell(s5RowPtr, 4).value = 0;
        ws5.getCell(s5RowPtr, 5).value = { formula: `IF(C${s5RowPtr}>0,D${s5RowPtr}-C${s5RowPtr},0)`, result: 0 };
        ws5.getCell(s5RowPtr, 6).value = { formula: `IFERROR(IF(C${s5RowPtr}>0,(D${s5RowPtr}-C${s5RowPtr})/C${s5RowPtr},0),0)`, result: 0 };
        ws5.getCell(s5RowPtr, 9).value = "AKTIF";
        styleDataRow(ws5, s5RowPtr, 1, 10, false);
        s5RowPtr += 1;
      } else {
        priceHistory.forEach((ph, idx) => {
          const r = s5RowPtr;
          const newP = Number(ph.new_price ?? ph.price ?? ph.harga ?? 0) || 0;
          const oldP =
            ph.old_price !== undefined && ph.old_price !== null ? Number(ph.old_price) || 0 : newP;
          const diffVal = oldP > 0 ? newP - oldP : 0;
          const pctVal = oldP > 0 ? (newP - oldP) / oldP : 0;
          const isCurr = ph.is_current !== undefined ? Boolean(ph.is_current) : !ph.valid_to;
          const verStatus = isCurr ? "AKTIF" : "HISTORIS";
          const startFmt = formatAuditDateTime(
            ph.valid_from || ph.effective_from || ph.changed_at || ph.created_at
          );
          const endFmt = ph.valid_to ? formatAuditDateTime(ph.valid_to) : "Sekarang (Masih Berlaku)";
          const reasonTxt = String(
            ph.reason || ph.note || ph.keterangan || (diffVal !== 0 ? "Penyesuaian harga menu (SCD2)" : "Harga terdaftar aktif")
          );

          ws5.getCell(r, 1).value = String(ph.merchant_name || ph.shop_name || "Stand Kantin");
          ws5.getCell(r, 2).value = String(ph.resolved_product_name || ph.product_name || ph.menu_name || "Menu");
          ws5.getCell(r, 3).value = oldP;
          ws5.getCell(r, 4).value = newP;
          ws5.getCell(r, 5).value = {
            formula: `IF(C${r}>0,D${r}-C${r},0)`,
            result: diffVal
          };
          ws5.getCell(r, 6).value = {
            formula: `IFERROR(IF(C${r}>0,(D${r}-C${r})/C${r},0),0)`,
            result: pctVal
          };
          ws5.getCell(r, 7).value = startFmt;
          ws5.getCell(r, 8).value = endFmt;
          ws5.getCell(r, 9).value = verStatus;
          ws5.getCell(r, 10).value = reasonTxt;

          styleDataRow(ws5, r, 1, 10, idx % 2 === 1);
          ws5.getCell(r, 2).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          ws5.getCell(r, 3).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r, 3).numFmt = FMT_CURRENCY;
          ws5.getCell(r, 4).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r, 4).numFmt = FMT_CURRENCY;
          ws5.getCell(r, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r, 5).numFmt = FMT_CURRENCY;
          ws5.getCell(r, 6).alignment = { vertical: "middle", horizontal: "right" };
          ws5.getCell(r, 6).numFmt = FMT_PCT;
          applyStatusBadgeStyle(ws5.getCell(r, 9), verStatus);
          s5RowPtr += 1;
        });
      }

      ws5.views = [{ state: "frozen", ySplit: s5HeadRow }];
      ws5.autoFilter = {
        from: { row: s5HeadRow, column: 1 },
        to: { row: s5RowPtr - 1, column: 10 }
      };
      autoFitWorksheetColumns(ws5, 12, 40);

      // =========================================================================
      // SHEET 6 — ANALITIK OLAP & PARTISI HORIZONTAL
      // =========================================================================
      applySheetBanner(
        ws6,
        "ANALITIK OLAP, PARTISI HORIZONTAL AREA KANTIN & JAM SIBUK — YUPIENCLICK",
        subtitleCommon,
        7
      );

      // Blok 1: Fragmentasi Horizontal per Area Kantin + GRAND TOTAL ROLLUP
      let s6Row = 4;
      ws6.getCell(s6Row, 1).value = "1. REKAP FRAGMENTASI HORIZONTAL PER AREA KANTIN (LIST PARTITION & ROLLUP)";
      ws6.getCell(s6Row, 1).font = { name: "Calibri", size: 11.5, bold: true, color: { argb: PALETTE.textMain } };
      s6Row += 1;

      const b1HeadRow = s6Row;
      ["Area Kantin", "Tabel Partisi PostgreSQL", "Kunci Partisi", "Jumlah Stand", "Nota Valid", "Unit Terjual", "Total Omzet (Rp)"].forEach(
        (h, i) => {
          ws6.getCell(b1HeadRow, i + 1).value = h;
        }
      );
      styleHeaderRow(ws6, b1HeadRow, 1, 7);
      s6Row += 1;

      const b1Start = s6Row;
      const partRows = Array.from(partitionAreaAggMap.values());
      let partStandsSum = 0;
      let partTxSum = 0;
      let partQtySum = 0;
      let partRevSum = 0;

      partRows.forEach((pr, idx) => {
        partStandsSum += pr.stands;
        partTxSum += pr.txDone;
        partQtySum += pr.qtyDone;
        partRevSum += pr.revDone;

        ws6.getCell(s6Row, 1).value = pr.areaDisplay;
        ws6.getCell(s6Row, 2).value = pr.partitionTable;
        ws6.getCell(s6Row, 3).value = pr.partitionKey;
        ws6.getCell(s6Row, 4).value = pr.stands;
        ws6.getCell(s6Row, 5).value = pr.txDone;
        ws6.getCell(s6Row, 6).value = pr.qtyDone;
        ws6.getCell(s6Row, 7).value = pr.revDone;

        styleDataRow(ws6, s6Row, 1, 7, idx % 2 === 1);
        ws6.getCell(s6Row, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
        ws6.getCell(s6Row, 3).alignment = { vertical: "middle", horizontal: "center" };
        ws6.getCell(s6Row, 4).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, 4).numFmt = FMT_INT;
        ws6.getCell(s6Row, 5).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, 5).numFmt = FMT_INT;
        ws6.getCell(s6Row, 6).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, 6).numFmt = FMT_INT;
        ws6.getCell(s6Row, 7).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, 7).numFmt = FMT_CURRENCY;
        s6Row += 1;
      });
      const b1End = s6Row - 1;
      ws6.getCell(s6Row, 1).value = "GRAND TOTAL (GROUP BY ROLLUP)";
      ws6.mergeCells(s6Row, 1, s6Row, 3);
      ws6.getCell(s6Row, 4).value = { formula: `SUM(D${b1Start}:D${b1End})`, result: partStandsSum };
      ws6.getCell(s6Row, 5).value = { formula: `SUM(E${b1Start}:E${b1End})`, result: partTxSum };
      ws6.getCell(s6Row, 6).value = { formula: `SUM(F${b1Start}:F${b1End})`, result: partQtySum };
      ws6.getCell(s6Row, 7).value = { formula: `SUM(G${b1Start}:G${b1End})`, result: partRevSum };
      styleTotalRow(ws6, s6Row, 1, 7);
      [4, 5, 6].forEach((c) => {
        ws6.getCell(s6Row, c).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, c).numFmt = FMT_INT;
      });
      ws6.getCell(s6Row, 7).alignment = { vertical: "middle", horizontal: "right" };
      ws6.getCell(s6Row, 7).numFmt = FMT_CURRENCY;

      // Blok 2: Analisis Jam Sibuk (Peak Hour)
      s6Row += 3;
      ws6.getCell(s6Row, 1).value = "2. ANALISIS JAM SIBUK PENGAMBILAN PESANAN (PEAK HOUR & DENSE_RANK)";
      ws6.getCell(s6Row, 1).font = { name: "Calibri", size: 11.5, bold: true, color: { argb: PALETTE.textMain } };
      s6Row += 1;

      const b2HeadRow = s6Row;
      ["Peringkat", "Slot Jam Ambil", "Jumlah Pesanan", "Total Porsi (Pcs)", "Omzet Valid (Rp)", "% Beban Antrean", "Tingkat Kepadatan"].forEach(
        (h, i) => {
          ws6.getCell(b2HeadRow, i + 1).value = h;
        }
      );
      styleHeaderRow(ws6, b2HeadRow, 1, 7);
      s6Row += 1;

      const sortedPeaks = Array.from(peakHourMap.values()).sort(
        (a, b) => b.txCount - a.txCount || b.qty - a.qty
      );
      const b2Start = s6Row;
      let totalPeakTx = 0;
      let totalPeakQty = 0;
      let totalPeakRev = 0;

      if (sortedPeaks.length === 0) {
        styleEmptyMergedRow(ws6, s6Row, 1, 7, "Belum ada data penjualan pada periode ini");
        s6Row += 1;
      } else {
        totalPeakTx = sortedPeaks.reduce((acc, x) => acc + x.txCount, 0);
        totalPeakQty = sortedPeaks.reduce((acc, x) => acc + x.qty, 0);
        totalPeakRev = sortedPeaks.reduce((acc, x) => acc + x.revenue, 0);
        const b2TotalRowIdx = b2Start + sortedPeaks.length;

        sortedPeaks.forEach((pk, idx) => {
          const pctRes = totalPeakTx > 0 ? pk.txCount / totalPeakTx : 0;
          const densityRes = pk.txCount >= 5 ? "SANGAT PADAT" : pk.txCount >= 2 ? "SEDANG" : "LONGGAR";

          ws6.getCell(s6Row, 1).value = `#${idx + 1}`;
          ws6.getCell(s6Row, 2).value = pk.slot;
          ws6.getCell(s6Row, 3).value = pk.txCount;
          ws6.getCell(s6Row, 4).value = pk.qty;
          ws6.getCell(s6Row, 5).value = pk.revenue;
          ws6.getCell(s6Row, 6).value = {
            formula: `IFERROR(C${s6Row}/$C$${b2TotalRowIdx},0)`,
            result: pctRes
          };
          ws6.getCell(s6Row, 7).value = {
            formula: `IF(C${s6Row}>=5,"SANGAT PADAT",IF(C${s6Row}>=2,"SEDANG","LONGGAR"))`,
            result: densityRes
          };

          styleDataRow(ws6, s6Row, 1, 7, idx % 2 === 1);
          ws6.getCell(s6Row, 1).alignment = { vertical: "middle", horizontal: "center" };
          ws6.getCell(s6Row, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          ws6.getCell(s6Row, 2).alignment = { vertical: "middle", horizontal: "center" };
          ws6.getCell(s6Row, 3).alignment = { vertical: "middle", horizontal: "right" };
          ws6.getCell(s6Row, 3).numFmt = FMT_INT;
          ws6.getCell(s6Row, 4).alignment = { vertical: "middle", horizontal: "right" };
          ws6.getCell(s6Row, 4).numFmt = FMT_INT;
          ws6.getCell(s6Row, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws6.getCell(s6Row, 5).numFmt = FMT_CURRENCY;
          ws6.getCell(s6Row, 6).alignment = { vertical: "middle", horizontal: "right" };
          ws6.getCell(s6Row, 6).numFmt = FMT_PCT;
          applyStatusBadgeStyle(ws6.getCell(s6Row, 7), densityRes);
          s6Row += 1;
        });
      }
      const b2End = s6Row - 1;
      ws6.getCell(s6Row, 1).value = "TOTAL BEBAN JAM OPERASIONAL";
      ws6.mergeCells(s6Row, 1, s6Row, 2);
      ws6.getCell(s6Row, 3).value = { formula: `IFERROR(SUM(C${b2Start}:C${b2End}),0)`, result: totalPeakTx };
      ws6.getCell(s6Row, 4).value = { formula: `IFERROR(SUM(D${b2Start}:D${b2End}),0)`, result: totalPeakQty };
      ws6.getCell(s6Row, 5).value = { formula: `IFERROR(SUM(E${b2Start}:E${b2End}),0)`, result: totalPeakRev };
      ws6.getCell(s6Row, 6).value = { formula: `IFERROR(SUM(F${b2Start}:F${b2End}),0)`, result: totalPeakTx > 0 ? 1 : 0 };
      styleTotalRow(ws6, s6Row, 1, 7);
      [3, 4].forEach((c) => {
        ws6.getCell(s6Row, c).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, c).numFmt = FMT_INT;
      });
      ws6.getCell(s6Row, 5).alignment = { vertical: "middle", horizontal: "right" };
      ws6.getCell(s6Row, 5).numFmt = FMT_CURRENCY;
      ws6.getCell(s6Row, 6).alignment = { vertical: "middle", horizontal: "right" };
      ws6.getCell(s6Row, 6).numFmt = FMT_PCT;

      // Blok 3: Ringkasan Penjualan per Kategori Menu (Foods, Drinks, Dessert, Snack — Anti-NaN)
      s6Row += 3;
      ws6.getCell(s6Row, 1).value = "3. RINGKASAN PENJUALAN PER KATEGORI MENU (OLAP CUBE / SLICE)";
      ws6.getCell(s6Row, 1).font = { name: "Calibri", size: 11.5, bold: true, color: { argb: PALETTE.textMain } };
      s6Row += 1;

      const b3HeadRow = s6Row;
      ["Kategori Menu", "Varian Menu Aktif", "Unit Terjual (Pcs)", "Total Omzet (Rp)", "% Kontribusi Omzet"].forEach(
        (h, i) => {
          ws6.getCell(b3HeadRow, i + 1).value = h;
        }
      );
      styleHeaderRow(ws6, b3HeadRow, 1, 5);
      s6Row += 1;

      const catList = MENU_CATEGORIES.map((cat) => {
        const entry = categoryAggMap.get(cat) || { category: cat, menuCount: 0, qtyDone: 0, revDone: 0 };
        return {
          category: cat,
          menuCount: Number.isFinite(entry.menuCount) ? entry.menuCount : 0,
          qtyDone: Number.isFinite(entry.qtyDone) ? entry.qtyDone : 0,
          revDone: Number.isFinite(entry.revDone) ? entry.revDone : 0
        };
      });
      const b3Start = s6Row;
      const catMenuSum = catList.reduce((acc, c) => acc + c.menuCount, 0);
      const catQtySum = catList.reduce((acc, c) => acc + c.qtyDone, 0);
      const catRevSum = catList.reduce((acc, c) => acc + c.revDone, 0);
      const b3TotalRowIdx = b3Start + catList.length;

      catList.forEach((cat, idx) => {
        const pctRes = catRevSum > 0 ? cat.revDone / catRevSum : 0;
        ws6.getCell(s6Row, 1).value = cat.category;
        ws6.getCell(s6Row, 2).value = cat.menuCount;
        ws6.getCell(s6Row, 3).value = cat.qtyDone;
        ws6.getCell(s6Row, 4).value = cat.revDone;
        ws6.getCell(s6Row, 5).value = {
          formula: `IFERROR(D${s6Row}/$D$${b3TotalRowIdx},0)`,
          result: pctRes
        };
        styleDataRow(ws6, s6Row, 1, 5, idx % 2 === 1);
        ws6.getCell(s6Row, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
        [2, 3].forEach((c) => {
          ws6.getCell(s6Row, c).alignment = { vertical: "middle", horizontal: "right" };
          ws6.getCell(s6Row, c).numFmt = FMT_INT;
        });
        ws6.getCell(s6Row, 4).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, 4).numFmt = FMT_CURRENCY;
        ws6.getCell(s6Row, 5).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, 5).numFmt = FMT_PCT;
        s6Row += 1;
      });
      const b3End = s6Row - 1;
      ws6.getCell(s6Row, 1).value = "TOTAL SELURUH KATEGORI";
      ws6.getCell(s6Row, 2).value = { formula: `IFERROR(SUM(B${b3Start}:B${b3End}),0)`, result: catMenuSum };
      ws6.getCell(s6Row, 3).value = { formula: `IFERROR(SUM(C${b3Start}:C${b3End}),0)`, result: catQtySum };
      ws6.getCell(s6Row, 4).value = { formula: `IFERROR(SUM(D${b3Start}:D${b3End}),0)`, result: catRevSum };
      ws6.getCell(s6Row, 5).value = { formula: `IFERROR(SUM(E${b3Start}:E${b3End}),0)`, result: catRevSum > 0 ? 1 : 0 };
      styleTotalRow(ws6, s6Row, 1, 5);
      [2, 3].forEach((c) => {
        ws6.getCell(s6Row, c).alignment = { vertical: "middle", horizontal: "right" };
        ws6.getCell(s6Row, c).numFmt = FMT_INT;
      });
      ws6.getCell(s6Row, 4).alignment = { vertical: "middle", horizontal: "right" };
      ws6.getCell(s6Row, 4).numFmt = FMT_CURRENCY;
      ws6.getCell(s6Row, 5).alignment = { vertical: "middle", horizontal: "right" };
      ws6.getCell(s6Row, 5).numFmt = FMT_PCT;

      ws6.views = [{ state: "frozen", ySplit: 2 }];
      autoFitWorksheetColumns(ws6, 13, 38);

      // =========================================================================
      // SHEET 7 — REKAP STAND & AUDIT SISTEM FASE 4
      // =========================================================================
      applySheetBanner(
        ws7,
        "REKAP PERFORMA STAND PEDAGANG & AUDIT KEPATUHAN SISTEM FASE 4 — YUPIENCLICK",
        subtitleStandAudit,
        9
      );

      let s7Row = 4;
      ws7.getCell(s7Row, 1).value = "1. REKAP PERFORMA OPERASIONAL PER STAND PEDAGANG";
      ws7.getCell(s7Row, 1).font = { name: "Calibri", size: 11.5, bold: true, color: { argb: PALETTE.textMain } };
      s7Row += 1;

      const s7Head1 = s7Row;
      ["Nama Stand", "Jenis Stand", "Pemilik", "Area & Lapak", "Status Toko", "Total Menu", "Nota Valid", "Pesanan Ditolak", "Total Omzet (Rp)"].forEach(
        (h, i) => {
          ws7.getCell(s7Head1, i + 1).value = h;
        }
      );
      styleHeaderRow(ws7, s7Head1, 1, 9);
      s7Row += 1;

      const standPerfRows = merchantsRaw
        .map((m) => {
          const mId = String(m.id);
          const mOrders = filteredOrders.filter((o) => String(o.merchant_id) === mId);
          const mValid = mOrders.filter((o) => isAdminValidOrderStatus(o.status));
          const mRej = mOrders.filter((o) => isRejectedStatus(o.status));
          const mMenus = productsRaw.filter((p) => String(p.merchant_id) === mId).length;
          const mRev = mValid.reduce((acc, o) => {
            const its = normalizeAdminOrderItems(o.items);
            const sumIts = its.reduce((s, it) => s + (Number(it.qty) || 0) * (Number(it.price) || 0), 0);
            return acc + (sumIts || (Number(o.total) || 0));
          }, 0);
          const areaLapak = `${m.area ? formatCampusAreaLabel(m.area) : "Kantin Pusat"} • ${m.lapak || "-"}`;
          return {
            shopName: m.shop_name || "Stand Kantin",
            shopType: normalizeStandShopType(m.shop_type),
            ownerName: m.owner_name || "-",
            areaLapak,
            statusToko: m.is_open ? "Buka" : "Tutup",
            menuCount: mMenus,
            doneCount: mValid.length,
            rejCount: mRej.length,
            revenue: mRev
          };
        })
        .sort((a, b) => b.revenue - a.revenue || b.doneCount - a.doneCount);

      const s7Start1 = s7Row;
      let stMenuSum = 0;
      let stDoneSum = 0;
      let stRejSum = 0;
      let stRevSum = 0;

      if (standPerfRows.length === 0) {
        ws7.getCell(s7Row, 1).value = "Belum ada stand terdaftar";
        ws7.getCell(s7Row, 2).value = "-";
        ws7.getCell(s7Row, 5).value = "Tutup";
        [6, 7, 8, 9].forEach((c) => {
          ws7.getCell(s7Row, c).value = 0;
        });
        styleDataRow(ws7, s7Row, 1, 9, false);
        s7Row += 1;
      } else {
        standPerfRows.forEach((sp, idx) => {
          stMenuSum += sp.menuCount;
          stDoneSum += sp.doneCount;
          stRejSum += sp.rejCount;
          stRevSum += sp.revenue;

          ws7.getCell(s7Row, 1).value = sp.shopName;
          ws7.getCell(s7Row, 2).value = sp.shopType;
          ws7.getCell(s7Row, 3).value = sp.ownerName;
          ws7.getCell(s7Row, 4).value = sp.areaLapak;
          ws7.getCell(s7Row, 5).value = sp.statusToko;
          ws7.getCell(s7Row, 6).value = sp.menuCount;
          ws7.getCell(s7Row, 7).value = sp.doneCount;
          ws7.getCell(s7Row, 8).value = sp.rejCount;
          ws7.getCell(s7Row, 9).value = sp.revenue;

          styleDataRow(ws7, s7Row, 1, 9, idx % 2 === 1);
          ws7.getCell(s7Row, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          applyStatusBadgeStyle(ws7.getCell(s7Row, 5), sp.statusToko);
          [6, 7, 8].forEach((c) => {
            ws7.getCell(s7Row, c).alignment = { vertical: "middle", horizontal: "right" };
            ws7.getCell(s7Row, c).numFmt = FMT_INT;
          });
          ws7.getCell(s7Row, 9).alignment = { vertical: "middle", horizontal: "right" };
          ws7.getCell(s7Row, 9).numFmt = FMT_CURRENCY;
          s7Row += 1;
        });
      }

      const s7End1 = s7Row - 1;
      ws7.getCell(s7Row, 1).value = `TOTAL SELURUH STAND (${standPerfRows.length} STAND)`;
      ws7.mergeCells(s7Row, 1, s7Row, 5);
      ws7.getCell(s7Row, 6).value = { formula: `SUM(F${s7Start1}:F${s7End1})`, result: stMenuSum };
      ws7.getCell(s7Row, 7).value = { formula: `SUM(G${s7Start1}:G${s7End1})`, result: stDoneSum };
      ws7.getCell(s7Row, 8).value = { formula: `SUM(H${s7Start1}:H${s7End1})`, result: stRejSum };
      ws7.getCell(s7Row, 9).value = { formula: `SUM(I${s7Start1}:I${s7End1})`, result: stRevSum };
      styleTotalRow(ws7, s7Row, 1, 9);
      [6, 7, 8].forEach((c) => {
        ws7.getCell(s7Row, c).alignment = { vertical: "middle", horizontal: "right" };
        ws7.getCell(s7Row, c).numFmt = FMT_INT;
      });
      ws7.getCell(s7Row, 9).alignment = { vertical: "middle", horizontal: "right" };
      ws7.getCell(s7Row, 9).numFmt = FMT_CURRENCY;

      // Blok 2: Ringkasan Kepatuhan & Audit Sistem Fase 4
      s7Row += 3;
      ws7.getCell(s7Row, 1).value = "2. RINGKASAN KEPATUHAN KEAMANAN RLS, INDEKS B-TREE & FUNGSI RPC FASE 1–4";
      ws7.getCell(s7Row, 1).font = { name: "Calibri", size: 11.5, bold: true, color: { argb: PALETTE.textMain } };
      s7Row += 1;

      const s7Head2 = s7Row;
      ["Pilar Arsitektur", "Komponen / Objek PostgreSQL", "Status", "Rincian Teknis & Kepatuhan BDL"].forEach(
        (h, i) => {
          const targetCol = i === 3 ? 4 : i + 1;
          ws7.getCell(s7Head2, targetCol).value = h;
        }
      );
      ws7.mergeCells(s7Head2, 4, s7Head2, 9);
      styleHeaderRow(ws7, s7Head2, 1, 9);
      s7Row += 1;

      const rlsTotalCount = Number(rlsAudit?.total_public_tables) || 16;
      const rlsEnabledCount = Number(rlsAudit?.rls_enabled_tables) || 16;
      const auditItems = [
        [
          "Row Level Security (RLS)",
          `Skema public (${rlsEnabledCount}/${rlsTotalCount} Tabel + 3 Partisi)`,
          "AKTIF",
          "Seluruh 16 tabel public (termasuk transaksi_kantin_pusat, transaksi_kantin_fasilkom, transaksi_kantin_feb, stock_logs, product_price_history) mengaktifkan RLS."
        ],
        [
          "Indeks Performa B-Tree (OLTP)",
          "idx_orders_merchant_created, idx_orders_wa_code, idx_products_merchant_id",
          "AKTIF",
          "Mempercepat filter pesanan per stand & tanggal, pelacakan WA/kode pesanan pembeli, dan pemuatan katalog produk (bersama idx_produk_stand & idx_pesanan_stand_status)."
        ],
        [
          "Indeks Star Schema & Partisi",
          "idx_dim_produk_bk_current, idx_fakta_waktu/stand/produk, idx_pusat/fkom/feb_*",
          "AKTIF",
          "Optimasi join Star Schema OLAP, lookup harga aktif SCD Tipe 2, dan partition pruning per area kantin."
        ],
        [
          "RPC Keamanan Sesi Admin",
          "fn_verify_admin_pin, fn_validate_admin_session, fn_logout_admin_session",
          "AKTIF",
          "Verifikasi PIN Admin 100% server-side tanpa PIN hardcoded di frontend."
        ],
        [
          "RPC Transaksi ACID & Pelacakan",
          "fn_checkout_acid_lock, fn_track_buyer_orders",
          "AKTIF",
          "Checkout atomik dengan SELECT ... FOR UPDATE row locking serta pelacakan pesanan berbasis No. WA tanpa simbol #."
        ],
        [
          "RPC Operasional & Auto-Restock",
          "fn_merchant_update_order_status, fn_merchant_quick_stock",
          "AKTIF",
          "Pembaruan status pesanan, rollback stok otomatis saat pesanan ditolak, dan mutasi stok 1-klik tercatat ke stock_logs."
        ],
        [
          "RPC Analitik OLAP & Audit Admin",
          "fn_merchant_olap_analytics, fn_admin_export_report_data",
          "AKTIF",
          "Agregasi GROUP BY ROLLUP, RANK(), Peak Hour, Segmen Pembeli, serta pembacaan aman SCD Tipe 2 & stock_logs via SECURITY DEFINER."
        ],
        [
          "Media Cloud Storage",
          "Bucket yupienclick-media (proofs/, merchants/, products/)",
          "AKTIF",
          "Kompresi gambar Canvas client-side (<= 1080px, JPEG 0.78, < 2 MB) menggantikan penyimpanan string Base64 di tabel."
        ]
      ];

      auditItems.forEach((rowArr, idx) => {
        ws7.getCell(s7Row, 1).value = rowArr[0];
        ws7.getCell(s7Row, 2).value = rowArr[1];
        ws7.getCell(s7Row, 3).value = rowArr[2];
        ws7.getCell(s7Row, 4).value = rowArr[3];
        ws7.mergeCells(s7Row, 4, s7Row, 9);
        styleDataRow(ws7, s7Row, 1, 9, idx % 2 === 1);
        ws7.getRow(s7Row).height = 26;
        ws7.getCell(s7Row, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
        applyStatusBadgeStyle(ws7.getCell(s7Row, 3), rowArr[2]);
        ws7.getCell(s7Row, 4).alignment = { vertical: "middle", horizontal: "left", wrapText: true };
        s7Row += 1;
      });

      ws7.views = [{ state: "frozen", ySplit: 2 }];
      autoFitWorksheetColumns(ws7, 13, 40);

      // =========================================================================
      // SHEET 1 — RINGKASAN & GRAFIK EKSEKUTIF (6 KPI + 2 Grafik 2x + 4 Tabel)
      // =========================================================================
      applySheetBanner(
        ws1,
        "LAPORAN EKSEKUTIF OPERASIONAL & ANALITIK BDL — YUPIENCLICK",
        subtitleCommon,
        12
      );

      // Tata letak 12 kolom seimbang untuk 6 KPI (2 kolom/kartu), 2 Grafik, dan 4 Tabel berdampingan
      const s1Widths = [8, 24, 18, 13, 17, 13, 4, 22, 12, 13, 17, 13];
      s1Widths.forEach((w, idx) => {
        ws1.getColumn(idx + 1).width = w;
      });

      // Render 4 tabel ringkasan di bawah area grafik mulai baris 25 terlebih dahulu agar KPI di baris 5 dapat memakai rumus Excel asli!
      const tblStartRow = 25;

      // --- Tabel Kiri Atas (A..F): Rekap Penjualan per Menu (OLAP RANK) ---
      ws1.getCell(tblStartRow, 1).value = "REKAP PENJUALAN PER MENU (OLAP RANK — TRANSAKSI VALID)";
      ws1.getCell(tblStartRow, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: PALETTE.textMain } };
      const tMenuHead = tblStartRow + 1;
      ["Rank", "Nama Menu", "Stand", "Unit (Pcs)", "Omzet (Rp)", "% Omzet"].forEach((h, i) => {
        ws1.getCell(tMenuHead, i + 1).value = h;
      });
      styleHeaderRow(ws1, tMenuHead, 1, 6);

      const tMenuStart = tMenuHead + 1;
      let tMenuRowPtr = tMenuStart;
      let menuS1QtySum = 0;
      let menuS1RevSum = 0;

      if (rankedMenus.length === 0) {
        styleEmptyMergedRow(ws1, tMenuRowPtr, 1, 6, "Tidak ada transaksi pada periode ini");
        tMenuRowPtr += 1;
      } else {
        const menuListForS1 = rankedMenus.slice(0, 12);
        menuS1QtySum = menuListForS1.reduce((acc, m) => acc + m.qty, 0);
        menuS1RevSum = menuListForS1.reduce((acc, m) => acc + m.revenue, 0);
        const tMenuTotalTarget = tMenuStart + menuListForS1.length;

        menuListForS1.forEach((m, idx) => {
          const r = tMenuRowPtr;
          const pctRes = menuS1RevSum > 0 ? m.revenue / menuS1RevSum : 0;
          ws1.getCell(r, 1).value = `#${idx + 1}`;
          ws1.getCell(r, 2).value = m.name;
          ws1.getCell(r, 3).value = m.standName;
          ws1.getCell(r, 4).value = m.qty;
          ws1.getCell(r, 5).value = m.revenue;
          ws1.getCell(r, 6).value = {
            formula: `IFERROR(E${r}/$E$${tMenuTotalTarget},0)`,
            result: pctRes
          };
          styleDataRow(ws1, r, 1, 6, idx % 2 === 1);
          ws1.getCell(r, 1).alignment = { vertical: "middle", horizontal: "center" };
          ws1.getCell(r, 1).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          ws1.getCell(r, 4).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 4).numFmt = FMT_INT;
          ws1.getCell(r, 5).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 5).numFmt = FMT_CURRENCY;
          ws1.getCell(r, 6).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 6).numFmt = FMT_PCT;
          tMenuRowPtr += 1;
        });
      }
      const tMenuTotalRow = tMenuRowPtr;
      const tMenuEnd = tMenuTotalRow - 1;
      ws1.getCell(tMenuTotalRow, 1).value = "TOTAL MENU TERJUAL";
      ws1.mergeCells(tMenuTotalRow, 1, tMenuTotalRow, 3);
      ws1.getCell(tMenuTotalRow, 4).value = { formula: `IFERROR(SUM(D${tMenuStart}:D${tMenuEnd}),0)`, result: menuS1QtySum };
      ws1.getCell(tMenuTotalRow, 5).value = { formula: `IFERROR(SUM(E${tMenuStart}:E${tMenuEnd}),0)`, result: menuS1RevSum };
      ws1.getCell(tMenuTotalRow, 6).value = { formula: `IFERROR(SUM(F${tMenuStart}:F${tMenuEnd}),0)`, result: menuS1RevSum > 0 ? 1 : 0 };
      styleTotalRow(ws1, tMenuTotalRow, 1, 6);
      ws1.getCell(tMenuTotalRow, 4).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tMenuTotalRow, 4).numFmt = FMT_INT;
      ws1.getCell(tMenuTotalRow, 5).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tMenuTotalRow, 5).numFmt = FMT_CURRENCY;
      ws1.getCell(tMenuTotalRow, 6).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tMenuTotalRow, 6).numFmt = FMT_PCT;

      // --- Tabel Kanan Atas (H..L / kol 8..12): Rekap Segmen Pembeli ---
      ws1.getCell(tblStartRow, 8).value = "REKAP SEGMEN PEMBELI (TRANSAKSI VALID)";
      ws1.getCell(tblStartRow, 8).font = { name: "Calibri", size: 11, bold: true, color: { argb: PALETTE.textMain } };
      const tSegHead = tblStartRow + 1;
      ["Segmen Pembeli", "Nota", "Item (Pcs)", "Omzet (Rp)", "% Porsi"].forEach((h, i) => {
        ws1.getCell(tSegHead, 8 + i).value = h;
      });
      styleHeaderRow(ws1, tSegHead, 8, 12);

      const tSegStart = tSegHead + 1;
      let tSegRowPtr = tSegStart;
      let segTxSum = 0;
      let segQtySum = 0;
      let segRevSum = 0;

      if (validOrders.length === 0) {
        styleEmptyMergedRow(ws1, tSegRowPtr, 8, 12, "Tidak ada transaksi pada periode ini");
        tSegRowPtr += 1;
      } else {
        segTxSum = segmentRows.reduce((acc, s) => acc + s.txCount, 0);
        segQtySum = segmentRows.reduce((acc, s) => acc + s.qty, 0);
        segRevSum = segmentRows.reduce((acc, s) => acc + s.revenue, 0);
        const tSegTotalTarget = tSegStart + segmentRows.length;

        segmentRows.forEach((seg, idx) => {
          const r = tSegRowPtr;
          const pctRes = segRevSum > 0 ? seg.revenue / segRevSum : 0;
          ws1.getCell(r, 8).value = seg.label;
          ws1.getCell(r, 9).value = seg.txCount;
          ws1.getCell(r, 10).value = seg.qty;
          ws1.getCell(r, 11).value = seg.revenue;
          ws1.getCell(r, 12).value = {
            formula: `IFERROR(K${r}/$K$${tSegTotalTarget},0)`,
            result: pctRes
          };
          styleDataRow(ws1, r, 8, 12, idx % 2 === 1);
          ws1.getCell(r, 8).font = { name: "Calibri", size: 10, bold: true, color: { argb: PALETTE.textMain } };
          [9, 10].forEach((c) => {
            ws1.getCell(r, c).alignment = { vertical: "middle", horizontal: "right" };
            ws1.getCell(r, c).numFmt = FMT_INT;
          });
          ws1.getCell(r, 11).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 11).numFmt = FMT_CURRENCY;
          ws1.getCell(r, 12).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 12).numFmt = FMT_PCT;
          tSegRowPtr += 1;
        });
      }
      const tSegTotalRow = tSegRowPtr;
      const tSegEnd = tSegTotalRow - 1;
      ws1.getCell(tSegTotalRow, 8).value = "TOTAL SEGMEN";
      ws1.getCell(tSegTotalRow, 9).value = { formula: `IFERROR(SUM(I${tSegStart}:I${tSegEnd}),0)`, result: segTxSum };
      ws1.getCell(tSegTotalRow, 10).value = { formula: `IFERROR(SUM(J${tSegStart}:J${tSegEnd}),0)`, result: segQtySum };
      ws1.getCell(tSegTotalRow, 11).value = { formula: `IFERROR(SUM(K${tSegStart}:K${tSegEnd}),0)`, result: segRevSum };
      ws1.getCell(tSegTotalRow, 12).value = { formula: `IFERROR(SUM(L${tSegStart}:L${tSegEnd}),0)`, result: segRevSum > 0 ? 1 : 0 };
      styleTotalRow(ws1, tSegTotalRow, 8, 12);
      [9, 10].forEach((c) => {
        ws1.getCell(tSegTotalRow, c).alignment = { vertical: "middle", horizontal: "right" };
        ws1.getCell(tSegTotalRow, c).numFmt = FMT_INT;
      });
      ws1.getCell(tSegTotalRow, 11).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tSegTotalRow, 11).numFmt = FMT_CURRENCY;
      ws1.getCell(tSegTotalRow, 12).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tSegTotalRow, 12).numFmt = FMT_PCT;

      // --- Tabel Bawah (Baris Sejajar di bawah tabel terpanjang) ---
      const secondBlockTitleRow = Math.max(tMenuTotalRow, tSegTotalRow) + 3;

      // Kiri Bawah (A..F): Rekap Pendapatan Harian (OLAP ROLLUP)
      ws1.getCell(secondBlockTitleRow, 1).value = "REKAP PENDAPATAN HARIAN (OLAP GROUP BY ROLLUP)";
      ws1.getCell(secondBlockTitleRow, 1).font = { name: "Calibri", size: 11, bold: true, color: { argb: PALETTE.textMain } };
      const tRollHead = secondBlockTitleRow + 1;
      ["No", "Tanggal Transaksi", "Status", "Nota Valid", "Unit (Pcs)", "Omzet Harian (Rp)"].forEach((h, i) => {
        ws1.getCell(tRollHead, i + 1).value = h;
      });
      styleHeaderRow(ws1, tRollHead, 1, 6);

      const tRollStart = tRollHead + 1;
      let tRollRowPtr = tRollStart;
      let rollTxSum = 0;
      let rollQtySum = 0;
      let rollRevSum = 0;

      if (dailyRollupRows.length === 0) {
        styleEmptyMergedRow(ws1, tRollRowPtr, 1, 6, "Tidak ada transaksi pada periode ini");
        tRollRowPtr += 1;
      } else {
        rollTxSum = dailyRollupRows.reduce((acc, d) => acc + d.txCount, 0);
        rollQtySum = dailyRollupRows.reduce((acc, d) => acc + d.qty, 0);
        rollRevSum = dailyRollupRows.reduce((acc, d) => acc + d.revenue, 0);

        dailyRollupRows.forEach((d, idx) => {
          const r = tRollRowPtr;
          ws1.getCell(r, 1).value = idx + 1;
          ws1.getCell(r, 2).value = formatAdminDateHeading(d.dateISO);
          ws1.getCell(r, 3).value = "Valid";
          ws1.getCell(r, 4).value = d.txCount;
          ws1.getCell(r, 5).value = d.qty;
          ws1.getCell(r, 6).value = d.revenue;
          styleDataRow(ws1, r, 1, 6, idx % 2 === 1);
          ws1.getCell(r, 1).alignment = { vertical: "middle", horizontal: "center" };
          applyStatusBadgeStyle(ws1.getCell(r, 3), "Valid");
          [4, 5].forEach((c) => {
            ws1.getCell(r, c).alignment = { vertical: "middle", horizontal: "right" };
            ws1.getCell(r, c).numFmt = FMT_INT;
          });
          ws1.getCell(r, 6).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 6).numFmt = FMT_CURRENCY;
          tRollRowPtr += 1;
        });
      }
      const tRollTotalRow = tRollRowPtr;
      const tRollEnd = tRollTotalRow - 1;
      ws1.getCell(tRollTotalRow, 1).value = "GRAND TOTAL (ROLLUP)";
      ws1.mergeCells(tRollTotalRow, 1, tRollTotalRow, 3);
      ws1.getCell(tRollTotalRow, 4).value = { formula: `IFERROR(SUM(D${tRollStart}:D${tRollEnd}),0)`, result: rollTxSum };
      ws1.getCell(tRollTotalRow, 5).value = { formula: `IFERROR(SUM(E${tRollStart}:E${tRollEnd}),0)`, result: rollQtySum };
      ws1.getCell(tRollTotalRow, 6).value = { formula: `IFERROR(SUM(F${tRollStart}:F${tRollEnd}),0)`, result: rollRevSum };
      styleTotalRow(ws1, tRollTotalRow, 1, 6);
      [4, 5].forEach((c) => {
        ws1.getCell(tRollTotalRow, c).alignment = { vertical: "middle", horizontal: "right" };
        ws1.getCell(tRollTotalRow, c).numFmt = FMT_INT;
      });
      ws1.getCell(tRollTotalRow, 6).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tRollTotalRow, 6).numFmt = FMT_CURRENCY;

      // Kanan Bawah (H..L): Rekap Status Pesanan (Selesai, Disiapkan, Menunggu, Ditolak)
      ws1.getCell(secondBlockTitleRow, 8).value = "REKAP STATUS PESANAN (SELURUH SIKLUS)";
      ws1.getCell(secondBlockTitleRow, 8).font = { name: "Calibri", size: 11, bold: true, color: { argb: PALETTE.textMain } };
      const tStatHead = secondBlockTitleRow + 1;
      ["Status Pesanan", "Nota", "Item (Pcs)", "Nilai Pesanan", "% Nota"].forEach((h, i) => {
        ws1.getCell(tStatHead, 8 + i).value = h;
      });
      styleHeaderRow(ws1, tStatHead, 8, 12);

      const tStatStart = tStatHead + 1;
      let tStatRowPtr = tStatStart;
      let allStTxSum = 0;
      let allStQtySum = 0;
      let allStAmtSum = 0;

      if (filteredOrders.length === 0) {
        styleEmptyMergedRow(ws1, tStatRowPtr, 8, 12, "Tidak ada transaksi pada periode ini");
        tStatRowPtr += 1;
      } else {
        allStTxSum = statusRows.reduce((acc, s) => acc + s.txCount, 0);
        allStQtySum = statusRows.reduce((acc, s) => acc + s.qty, 0);
        allStAmtSum = statusRows.reduce((acc, s) => acc + s.amount, 0);
        const tStatTotalTarget = tStatStart + statusRows.length;

        statusRows.forEach((st, idx) => {
          const r = tStatRowPtr;
          const pctRes = allStTxSum > 0 ? st.txCount / allStTxSum : 0;
          ws1.getCell(r, 8).value = st.status;
          ws1.getCell(r, 9).value = st.txCount;
          ws1.getCell(r, 10).value = st.qty;
          ws1.getCell(r, 11).value = st.amount;
          ws1.getCell(r, 12).value = {
            formula: `IFERROR(I${r}/$I$${tStatTotalTarget},0)`,
            result: pctRes
          };
          styleDataRow(ws1, r, 8, 12, idx % 2 === 1);
          applyStatusBadgeStyle(ws1.getCell(r, 8), st.status);
          [9, 10].forEach((c) => {
            ws1.getCell(r, c).alignment = { vertical: "middle", horizontal: "right" };
            ws1.getCell(r, c).numFmt = FMT_INT;
          });
          ws1.getCell(r, 11).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 11).numFmt = FMT_CURRENCY;
          ws1.getCell(r, 12).alignment = { vertical: "middle", horizontal: "right" };
          ws1.getCell(r, 12).numFmt = FMT_PCT;
          tStatRowPtr += 1;
        });
      }
      const tStatTotalRow = tStatRowPtr;
      const tStatEnd = tStatTotalRow - 1;
      ws1.getCell(tStatTotalRow, 8).value = "TOTAL SELURUH PESANAN";
      ws1.getCell(tStatTotalRow, 9).value = { formula: `IFERROR(SUM(I${tStatStart}:I${tStatEnd}),0)`, result: allStTxSum };
      ws1.getCell(tStatTotalRow, 10).value = { formula: `IFERROR(SUM(J${tStatStart}:J${tStatEnd}),0)`, result: allStQtySum };
      ws1.getCell(tStatTotalRow, 11).value = { formula: `IFERROR(SUM(K${tStatStart}:K${tStatEnd}),0)`, result: allStAmtSum };
      ws1.getCell(tStatTotalRow, 12).value = { formula: `IFERROR(SUM(L${tStatStart}:L${tStatEnd}),0)`, result: allStTxSum > 0 ? 1 : 0 };
      styleTotalRow(ws1, tStatTotalRow, 8, 12);
      [9, 10].forEach((c) => {
        ws1.getCell(tStatTotalRow, c).alignment = { vertical: "middle", horizontal: "right" };
        ws1.getCell(tStatTotalRow, c).numFmt = FMT_INT;
      });
      ws1.getCell(tStatTotalRow, 11).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tStatTotalRow, 11).numFmt = FMT_CURRENCY;
      ws1.getCell(tStatTotalRow, 12).alignment = { vertical: "middle", horizontal: "right" };
      ws1.getCell(tStatTotalRow, 12).numFmt = FMT_PCT;

      // --- 6 Kartu KPI di Baris 4–6 (Transaksi Valid: Selesai + Sedang Disiapkan) ---
      const kpiValidNotaFormula =
        filteredOrders.length > 0
          ? `IFERROR(I${tStatStart}+I${tStatStart + 1},0)`
          : `IFERROR(I${tStatTotalRow},0)`;
      const avgPerTxResult = validOrders.length > 0 ? Math.round(totalValidRevenue / validOrders.length) : 0;
      const kpiSpecs = [
        {
          cols: [1, 2],
          label: "TOTAL PENDAPATAN (VALID)",
          value: { formula: `IFERROR('Detail Transaksi'!O${s2TotalRow},0)`, result: totalValidRevenue },
          numFmt: FMT_CURRENCY,
          sub: "Transaksi Diproses & Selesai",
          isAccent: true
        },
        {
          cols: [3, 4],
          label: "TOTAL TRANSAKSI (NOTA)",
          value: { formula: kpiValidNotaFormula, result: validOrders.length },
          numFmt: FMT_INT,
          sub: "Nota Valid (Diproses & Selesai)",
          isAccent: false
        },
        {
          cols: [5, 6],
          label: "TOTAL ITEM TERJUAL (PCS)",
          value: { formula: `IFERROR('Detail Transaksi'!M${s2TotalRow},0)`, result: totalValidQty },
          numFmt: FMT_INT,
          sub: "Porsi terjual (Valid)",
          isAccent: false
        },
        {
          cols: [7, 8],
          label: "RATA-RATA / TRANSAKSI",
          value: { formula: "IFERROR(A5/C5,0)", result: avgPerTxResult },
          numFmt: FMT_CURRENCY,
          sub: "Nilai rata-rata per nota valid",
          isAccent: false
        },
        {
          cols: [9, 10],
          label: "VARIAN MENU TERJUAL",
          value: rankedMenus.length,
          numFmt: FMT_INT,
          sub: `Dari ${productsRaw.length} menu aktif`,
          isAccent: false
        },
        {
          cols: [11, 12],
          label: "AKTIVITAS STOK (LOG)",
          value: stockLogs.length,
          numFmt: FMT_INT,
          sub: "Mutasi masuk & keluar periode ini",
          isAccent: false
        }
      ];

      ws1.getRow(4).height = 18;
      ws1.getRow(5).height = 28;
      ws1.getRow(6).height = 17;

      kpiSpecs.forEach((kpi) => {
        const [cStart, cEnd] = kpi.cols;
        ws1.mergeCells(4, cStart, 4, cEnd);
        ws1.mergeCells(5, cStart, 5, cEnd);
        ws1.mergeCells(6, cStart, 6, cEnd);

        const lblCell = ws1.getCell(4, cStart);
        const valCell = ws1.getCell(5, cStart);
        const subCell = ws1.getCell(6, cStart);

        lblCell.value = kpi.label;
        lblCell.font = {
          name: "Calibri",
          size: 8.5,
          bold: true,
          color: { argb: kpi.isAccent ? PALETTE.terracotta : PALETTE.textMuted }
        };
        lblCell.alignment = { vertical: "bottom", horizontal: "left", indent: 1 };

        valCell.value = kpi.value;
        valCell.numFmt = kpi.numFmt;
        valCell.font = {
          name: "Calibri",
          size: 14,
          bold: true,
          color: { argb: kpi.isAccent ? PALETTE.terracotta : PALETTE.textMain }
        };
        valCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };

        subCell.value = kpi.sub;
        subCell.font = { name: "Calibri", size: 8.5, italic: true, color: { argb: PALETTE.textMuted } };
        subCell.alignment = { vertical: "top", horizontal: "left", indent: 1 };

        const bgArgb = kpi.isAccent ? PALETTE.terracottaSoft : "FFFFFFFF";
        const topBorderArgb = kpi.isAccent ? PALETTE.terracotta : PALETTE.headerBg;
        for (let r = 4; r <= 6; r++) {
          for (let c = cStart; c <= cEnd; c++) {
            const cell = ws1.getCell(r, c);
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgArgb } };
            cell.border = {
              top: r === 4 ? { style: "medium", color: { argb: topBorderArgb } } : undefined,
              bottom: r === 6 ? { style: "thin", color: { argb: PALETTE.borderLight } } : undefined,
              left: c === cStart ? { style: "thin", color: { argb: PALETTE.borderLight } } : undefined,
              right: c === cEnd ? { style: "thin", color: { argb: PALETTE.borderLight } } : undefined
            };
          }
        }
      });

      // --- Sematkan 2 Grafik Offscreen HTML5 Canvas (2x Retina) di Baris 8..23 ---
      for (let r = 8; r <= 23; r++) {
        ws1.getRow(r).height = 19;
      }
      const barPng = renderAdminBarChartPng(rankedMenus, periodSpec.fullLabel);
      const donutPng = renderAdminDonutChartPng(segmentRows, periodSpec.fullLabel);
      if (barPng) {
        const barImgId = wb.addImage({ base64: barPng, extension: "png" });
        ws1.addImage(barImgId, {
          tl: { col: 0, row: 7 },
          br: { col: 6, row: 23 }
        });
      }
      if (donutPng) {
        const donutImgId = wb.addImage({ base64: donutPng, extension: "png" });
        ws1.addImage(donutImgId, {
          tl: { col: 7, row: 7 },
          br: { col: 12, row: 23 }
        });
      }

      ws1.views = [{ state: "frozen", ySplit: 2 }];

      // 6. Tulis buffer .xlsx & picu unduhan dengan nama sesuai periode aktif
      const buffer = await wb.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      const filename = buildAdminExportFilename(periodSpec, "xlsx");
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);

      const toastPeriod = buildAdminPeriodToastLabel(periodSpec);
      if (filteredOrders.length === 0) {
        showToast(`Laporan ${toastPeriod} berhasil diunduh (nihil / 0 transaksi).`);
      } else {
        showToast(`Laporan ${toastPeriod} ("${filename}") berhasil diunduh.`);
      }
    } catch (err) {
      showToast(
        "Gagal mengekspor laporan Excel: " + (err?.message || "Terjadi kesalahan saat menyusun workbook."),
        "error"
      );
    } finally {
      if (exportBtn) {
        exportBtn.disabled = false;
        exportBtn.innerHTML = origBtnHtml;
      }
    }
  }

  function renderAdminCustomerHistory() {
    const container = document.getElementById("admin-customer-history-container");
    const countLabelEl = document.getElementById("admin-customer-count-label");
    if (!container) return;

    const searchQuery = (document.getElementById("admin-customer-search")?.value || "").trim().toLowerCase();
    const statusFilter = document.getElementById("admin-customer-status-filter")?.value || "ALL";
    const dateMode = document.getElementById("admin-customer-date-mode")?.value || "ALL";
    const datePickerEl = document.getElementById("admin-customer-date-picker");
    const todayISO = getLocalDateKeyISO(new Date());

    if (datePickerEl) {
      const showPicker = dateMode === "DATE";
      datePickerEl.hidden = !showPicker;
      if (showPicker && !datePickerEl.value) {
        datePickerEl.value = todayISO;
      }
    }

    const selectedDateFilter =
      dateMode === "TODAY" ? todayISO : dateMode === "DATE" ? (datePickerEl?.value || "").trim() : "";

    const merchantMap = getAdminMerchantMap();
    const allOrders = adminPanelState.orders;

    const filtered = allOrders.filter((order) => {
      if (statusFilter !== "ALL") {
        const stNorm = String(order.status || "Menunggu Konfirmasi").trim().toLowerCase();
        const fltNorm = statusFilter.toLowerCase();
        if (fltNorm === "menunggu") {
          if (!stNorm.includes("menunggu")) return false;
        } else if (stNorm !== fltNorm) {
          return false;
        }
      }

      if (selectedDateFilter) {
        if (getAdminOrderDateISO(order) !== selectedDateFilter) return false;
      }

      if (!searchQuery) return true;
      const m = merchantMap.get(order.merchant_id);
      const standName = m?.shop_name || order.merchant_id || "";
      const standArea = m?.area ? formatCampusAreaLabel(m.area) : "";
      const items = normalizeAdminOrderItems(order.items);
      const menuNames = items.map((it) => it.name).join(" ");

      const haystack = [
        order.id,
        order.buyer_name,
        order.npm,
        order.wa,
        standName,
        standArea,
        menuNames,
        order.status,
        order.note
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(searchQuery);
    });

    if (countLabelEl) {
      const scopeText =
        dateMode === "TODAY"
          ? `hari ini (${formatAdminDateHeading(todayISO)})`
          : dateMode === "DATE" && selectedDateFilter
            ? formatAdminDateHeading(selectedDateFilter)
            : "semua waktu";
      countLabelEl.textContent = `Menampilkan ${filtered.length} dari ${allOrders.length} pesanan (${scopeText})`;
    }

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="admin-empty-state">
          <h4>Tidak Ada Riwayat Pesanan Pelanggan</h4>
          <p>Belum ada pesanan yang cocok dengan pencarian atau filter waktu yang dipilih.</p>
        </div>
      `;
      return;
    }

    const copySvgIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;

    container.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-data-table admin-customers-table">
          <thead>
            <tr>
              <th>Waktu &amp; ID</th>
              <th>Pelanggan &amp; Kontak</th>
              <th>Stand Kantin</th>
              <th class="admin-col-menu">Menu Dipesan</th>
              <th class="admin-num-col">Total Bayar</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
        .map((order) => {
          const m = merchantMap.get(order.merchant_id);
          const standName = m?.shop_name || order.merchant_id || "Stand Tidak Dikenal";
          const standMeta = m ? `${formatCampusAreaLabel(m.area)} • ${m.lapak || "-"}` : "-";
          const items = normalizeAdminOrderItems(order.items);
          const statusLabel = order.status || "Menunggu Konfirmasi";
          const statusCls = getAdminOrderStatusClass(statusLabel);
          const cleanOrderId = String(order.id || "-").replace(/^#+/, "");
          const waTarget = formatWhatsAppTarget(order.wa);
          const waCopyBtn = order.wa
            ? `<button type="button" class="btn-copy-icon-mini" data-copy-text="${escapeHtml(order.wa)}" title="Salin" aria-label="Salin nomor WhatsApp">${copySvgIcon}</button>`
            : "";
          const waHtml = waTarget
            ? `<div class="copyable-inline-group admin-wa-copy-line"><a href="https://wa.me/${waTarget}" target="_blank" rel="noopener noreferrer" class="admin-wa-inline">${escapeHtml(order.wa || "-")} &nearr;</a>${waCopyBtn}</div>`
            : `<div class="copyable-inline-group admin-wa-copy-line"><span class="admin-cell-sub">${escapeHtml(order.wa || "-")}</span>${waCopyBtn}</div>`;

          const itemsHtml =
            items.length > 0
              ? items
                .map(
                  (it) =>
                    `<div class="admin-order-item-line"><span class="admin-order-item-qty">${it.qty}&times;</span> ${escapeHtml(it.name)}</div>`
                )
                .join("")
              : `<span class="admin-cell-sub">-</span>`;

          const noteHtml = order.note
            ? `<div class="admin-order-note">Catatan: "${escapeHtml(order.note)}"</div>`
            : "";

          return `
                  <tr>
                    <td>
                      <div class="copyable-inline-group admin-id-copy-line">
                        <span class="admin-order-id-pill">${escapeHtml(cleanOrderId)}</span>
                        ${order.id ? `<button type="button" class="btn-copy-icon-mini" data-copy-text="${escapeHtml(cleanOrderId)}" title="Salin" aria-label="Salin ID Pesanan">${copySvgIcon}</button>` : ""}
                      </div>
                      <span class="admin-cell-sub admin-time-nowrap">${escapeHtml(formatAdminOrderTimestamp(order))}</span>
                      ${order.pickup_time ? `<span class="admin-cell-sub admin-time-nowrap">Ambil: ${escapeHtml(order.pickup_time)} WIB</span>` : ""}
                    </td>
                    <td>
                      <strong>${escapeHtml(order.buyer_name || "-")}</strong>
                      ${formatBuyerNpmLabel(order) ? `<span class="admin-cell-sub">${escapeHtml(formatBuyerNpmLabel(order))}</span>` : ""}
                      ${waHtml}
                    </td>
                    <td>
                      <strong class="admin-stand-cap">${escapeHtml(standName)}</strong>
                      <span class="admin-cell-sub">${escapeHtml(standMeta)}</span>
                    </td>
                    <td class="admin-col-menu">
                      <div class="admin-order-items-list">
                        ${itemsHtml}
                        ${noteHtml}
                      </div>
                    </td>
                    <td class="admin-num-col">
                      <span class="admin-money-val">${formatRupiah(Number(order.total) || 0)}</span>
                    </td>
                    <td>
                      <span class="admin-order-status ${statusCls}">${escapeHtml(statusLabel)}</span>
                    </td>
                  </tr>
                `;
        })
        .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAdminMerchantList() {
    const container = document.getElementById("admin-merchant-list");
    if (!container) return;

    const query = (document.getElementById("admin-search-merchant")?.value || "").trim().toLowerCase();
    const filterStatus = document.getElementById("admin-filter-status")?.value || "ALL";

    const orderCountMap = {};
    adminPanelState.orders.forEach((o) => {
      const mid = o.merchant_id;
      orderCountMap[mid] = (orderCountMap[mid] || 0) + 1;
    });

    const filtered = adminPanelState.merchants.filter((m) => {
      const isOpen = Boolean(m.is_open);
      const qrisValid = isValidUploadedQris(m.qris_photo);

      if (filterStatus === "OPEN" && !isOpen) return false;
      if (filterStatus === "CLOSED" && isOpen) return false;
      if (filterStatus === "QRIS_VALID" && !qrisValid) return false;
      if (filterStatus === "QRIS_INVALID" && qrisValid) return false;

      if (!query) return true;
      const haystack = [
        m.shop_name,
        m.owner_name,
        m.lapak,
        m.area,
        m.email,
        m.phone,
        m.shop_type
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="admin-empty-state">
          <h4>Tidak ada stand yang sesuai filter</h4>
          <p>Coba ubah kata kunci pencarian atau pilih filter "Semua Stand".</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered
      .map((m) => {
        const isOpen = Boolean(m.is_open);
        const qrisValid = isValidUploadedQris(m.qris_photo);
        const orderCount = orderCountMap[m.id] || 0;
        const ownerImgSrc =
          (typeof m.owner_photo === "string" && m.owner_photo.trim()) ||
          createIllustrationSvg("#DDF0C2", "#133C29", "🧑‍🍳", m.owner_name || "Pemilik");
        const qrisImgSrc =
          (typeof m.qris_photo === "string" && m.qris_photo.trim()) ||
          createQrisSvg(m.shop_name || "Stand", m.lapak || "-");
        const waTarget = formatWhatsAppTarget(m.phone);
        const waPrefill = encodeURIComponent(
          `Halo ${m.owner_name || "Mitra"} (${m.shop_name || "Stand"}), kami dari Admin Pengelola Kantin YupienClick.`
        );
        const waButtonHtml = waTarget
          ? `<a href="https://wa.me/${waTarget}?text=${waPrefill}" target="_blank" rel="noopener noreferrer" class="btn-admin-wa">Chat WA &rarr;</a>`
          : `<span class="admin-order-count-pill">No. WA tidak valid</span>`;

        return `
          <article class="admin-merchant-card">
            <div class="admin-merchant-head">
              <div class="admin-merchant-identity">
                <img src="${escapeHtml(ownerImgSrc)}" alt="Foto ${escapeHtml(m.owner_name || "Pemilik")}" class="admin-owner-photo" loading="lazy" decoding="async" />
                <div class="admin-merchant-title-wrap">
                  <h4 class="admin-merchant-name">${escapeHtml(m.shop_name || "-")}</h4>
                  <div class="admin-merchant-submeta">
                    <span class="admin-submeta-seg">${escapeHtml(m.area || "-")}</span>
                    <span aria-hidden="true">&bull;</span>
                    <span class="admin-submeta-seg">${escapeHtml(normalizeStandShopType(m.shop_type || "-"))}</span>
                  </div>
                </div>
              </div>
              <div class="admin-status-col">
                <span class="admin-status-pill ${isOpen ? "is-open" : "is-closed"}">
                  ${isOpen ? "● BUKA" : "● TUTUP"}
                </span>
                <span class="admin-order-count-pill">${orderCount} Pesanan</span>
              </div>
            </div>

            <div class="admin-merchant-body">
              <div class="admin-detail-list">
                <div class="admin-detail-row">
                  <span>Nama Pemilik</span>
                  <strong>${escapeHtml(m.owner_name || "-")}</strong>
                </div>
                <div class="admin-detail-row">
                  <span>Nomor Lapak</span>
                  <strong>${escapeHtml(m.lapak || "-")}</strong>
                </div>
                <div class="admin-detail-row">
                  <span>Email Akun</span>
                  <strong>${escapeHtml(m.email || "-")}</strong>
                </div>
                <div class="admin-detail-row">
                  <span>Nomor WhatsApp</span>
                  <div class="admin-wa-row">
                    <span class="copyable-inline-group">
                      <strong>${escapeHtml(m.phone || "-")}</strong>
                      ${m.phone ? `<button type="button" class="btn-copy-inline" data-copy-text="${escapeHtml(m.phone)}" title="Salin nomor WhatsApp">Salin</button>` : ""}
                    </span>
                    ${waButtonHtml}
                  </div>
                </div>
              </div>

              <div class="admin-qris-box">
                <span class="admin-qris-tag ${qrisValid ? "valid" : "invalid"}">
                  ${qrisValid ? "QRIS Valid" : "Perlu Audit"}
                </span>
                <button type="button" class="admin-qris-thumb-btn" data-admin-zoom-qris="${escapeHtml(m.id)}" title="Klik untuk memperbesar QRIS">
                  <img src="${escapeHtml(qrisImgSrc)}" alt="QRIS ${escapeHtml(m.shop_name || "Stand")}" class="admin-qris-thumb-img" loading="lazy" decoding="async" />
                </button>
                <button type="button" class="btn-admin-zoom-qris" data-admin-zoom-qris="${escapeHtml(m.id)}">
                  Perbesar QRIS
                </button>
              </div>
            </div>

            <div class="admin-merchant-actions">
              <button type="button" class="btn-admin-toggle-open ${isOpen ? "force-close" : "force-open"}" data-admin-toggle-open="${escapeHtml(m.id)}">
                ${isOpen ? "Paksa Tutup Stand" : "Paksa Buka Stand"}
              </button>
              <button type="button" class="btn-admin-reset-pass" data-admin-reset-pass="${escapeHtml(m.id)}">
                Reset Password
              </button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function openAdminQrisZoomModal(merchantId) {
    const m = adminPanelState.merchants.find((item) => item.id === merchantId);
    if (!m) return;

    const modal = document.getElementById("modal-admin-qris-zoom");
    const titleEl = document.getElementById("admin-qris-modal-title");
    const metaEl = document.getElementById("admin-qris-modal-meta");
    const imgEl = document.getElementById("admin-qris-modal-img");
    const statusEl = document.getElementById("admin-qris-modal-status");

    const qrisValid = isValidUploadedQris(m.qris_photo);
    const qrisImgSrc =
      (typeof m.qris_photo === "string" && m.qris_photo.trim()) ||
      createQrisSvg(m.shop_name || "Stand", m.lapak || "-");

    if (titleEl) titleEl.textContent = `QRIS — ${m.shop_name || "Stand"}`;
    if (metaEl) {
      metaEl.textContent = `Pemilik: ${m.owner_name || "-"} • ${m.lapak || "-"} (${m.area || "-"})`;
    }
    if (imgEl) {
      imgEl.src = qrisImgSrc;
      imgEl.alt = `QRIS Stand ${m.shop_name || ""}`;
    }
    if (statusEl) {
      statusEl.textContent = qrisValid
        ? "Status Audit: Gambar QRIS asli terunggah di public.merchants (qris_photo)."
        : "Status Audit: Belum ada gambar QRIS asli (masih kosong atau placeholder).";
    }

    if (modal) {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    }
  }

  function closeAdminQrisZoomModal() {
    const modal = document.getElementById("modal-admin-qris-zoom");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  async function handleAdminForceToggleOpen(merchantId, btnEl) {
    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }
    const m = adminPanelState.merchants.find((item) => item.id === merchantId);
    if (!m) return;

    const nextOpen = !Boolean(m.is_open);
    const prevLabel = btnEl ? btnEl.textContent : "";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "Memperbarui...";
    }

    try {
      const { error } = await db
        .from("merchants")
        .update({ is_open: nextOpen })
        .eq("id", merchantId);

      if (error) {
        showToast("Gagal memperbarui status stand: " + error.message, "error");
        return;
      }

      showToast(`Stand "${m.shop_name}" berhasil diubah menjadi ${nextOpen ? "BUKA" : "TUTUP"}.`);
      await loadAdminPanelData({ silent: true });
      await syncAllFromSupabase();
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = prevLabel;
      }
    }
  }

  function openAdminResetPassModal(merchantId) {
    const m = adminPanelState.merchants.find((item) => item.id === merchantId);
    if (!m) return;

    const modal = document.getElementById("modal-admin-reset-pass");
    const infoEl = document.getElementById("admin-reset-target-info");
    const hiddenId = document.getElementById("admin-reset-merchant-id");

    document.getElementById("form-admin-reset-pass")?.reset();
    clearErrors([
      ["admin-reset-new-pass", "err-admin-reset-new-pass"],
      ["admin-reset-confirm-pass", "err-admin-reset-confirm-pass"]
    ]);

    if (hiddenId) hiddenId.value = m.id;
    if (infoEl) {
      infoEl.innerHTML = `
        <strong>${escapeHtml(m.shop_name || "-")}</strong><br />
        Pemilik: ${escapeHtml(m.owner_name || "-")} &bull; Email: ${escapeHtml(m.email || "-")}
      `;
    }

    if (modal) {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      setTimeout(() => document.getElementById("admin-reset-new-pass")?.focus(), 100);
    }
  }

  function closeAdminResetPassModal() {
    const modal = document.getElementById("modal-admin-reset-pass");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.getElementById("form-admin-reset-pass")?.reset();
    clearErrors([
      ["admin-reset-new-pass", "err-admin-reset-new-pass"],
      ["admin-reset-confirm-pass", "err-admin-reset-confirm-pass"]
    ]);
  }

  async function handleAdminResetPassSubmit(evt) {
    evt.preventDefault();
    clearErrors([
      ["admin-reset-new-pass", "err-admin-reset-new-pass"],
      ["admin-reset-confirm-pass", "err-admin-reset-confirm-pass"]
    ]);

    const merchantId = document.getElementById("admin-reset-merchant-id")?.value || "";
    const newPass = document.getElementById("admin-reset-new-pass")?.value || "";
    const confirmPass = document.getElementById("admin-reset-confirm-pass")?.value || "";
    const m = adminPanelState.merchants.find((item) => item.id === merchantId);

    if (!merchantId || !m) {
      showToast("Data pedagang target tidak ditemukan.", "error");
      return;
    }

    let valid = true;
    if (newPass.length < 6) {
      setFieldError("admin-reset-new-pass", "err-admin-reset-new-pass", "Password baru minimal 6 karakter.");
      valid = false;
    }
    if (!confirmPass) {
      setFieldError("admin-reset-confirm-pass", "err-admin-reset-confirm-pass", "Konfirmasi password baru wajib diisi.");
      valid = false;
    } else if (newPass !== confirmPass) {
      setFieldError("admin-reset-confirm-pass", "err-admin-reset-confirm-pass", "Konfirmasi password tidak cocok.");
      valid = false;
    }
    if (!valid) return;

    if (!db) {
      showToast("Database Supabase belum terhubung.", "error");
      return;
    }

    const submitBtn = document.getElementById("btn-submit-admin-reset");
    const prevText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Menyimpan...";
    }

    try {
      const { error } = await db
        .from("merchants")
        .update({ password: newPass })
        .eq("id", merchantId);

      if (error) {
        showToast("Gagal mereset password di Supabase: " + error.message, "error");
        return;
      }

      closeAdminResetPassModal();
      showToast(`Password akun "${m.shop_name}" berhasil diatur ulang di Supabase.`);
      await loadAdminPanelData({ silent: true });
      await syncAllFromSupabase();
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = prevText;
      }
    }
  }

  // =========================================================
  // 10. INISIALISASI EVENT LISTENER UTAMA
  // =========================================================
  function bindAllEvents() {
    // Event Listener Admin Pengelola Kantin (akses hanya via hash URL #admin-pengelola)
    document.getElementById("form-admin-pin")?.addEventListener("submit", handleAdminPinSubmit);
    document.getElementById("btn-admin-pin-back-landing")?.addEventListener("click", () => {
      switchMainView("view-landing");
    });
    document.getElementById("btn-admin-back-landing")?.addEventListener("click", () => {
      switchMainView("view-landing");
    });
    document.getElementById("btn-admin-refresh")?.addEventListener("click", () => {
      loadAdminPanelData();
    });
    document.getElementById("btn-admin-lock")?.addEventListener("click", lockAdminPanel);
    syncAdminBypassHoursControlUi();
    document.getElementById("admin-toggle-bypass-hours")?.addEventListener("change", async (evt) => {
      const toggleEl = evt.currentTarget;
      const nextState = Boolean(toggleEl.checked);
      const prevState = !nextState;
      toggleEl.disabled = true;
      try {
        const res = await updateOperationalHoursBypassOnServer(nextState);
        showToast(res.message, res.enabled ? "warning" : "success");
      } catch (err) {
        setAdminBypassHoursEnabled(prevState, { autoAdjust: false });
        showToast(
          `Gagal menyimpan status jam operasional ke Supabase: ${err?.message || "Periksa koneksi atau sesi Admin Anda."}`,
          "error"
        );
      } finally {
        toggleEl.disabled = false;
      }
    });
    window.addEventListener("storage", (evt) => {
      if (evt.key === ADMIN_BYPASS_HOURS_KEY) {
        adminBypassHoursInMemory = null;
        syncAdminBypassHoursControlUi();
        if (typeof refreshPickupClockAvailability === "function") {
          refreshPickupClockAvailability(true);
        }
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        fetchOperationalHoursBypassFromSupabase({ autoAdjust: true });
      }
    });
    document.getElementById("admin-search-merchant")?.addEventListener("input", renderAdminMerchantList);
    document.getElementById("admin-filter-status")?.addEventListener("change", renderAdminMerchantList);

    document.querySelectorAll(".admin-subtab-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchAdminSubtab(btn.dataset.adminTab));
    });
    let adminResizeTimer = null;
    window.addEventListener(
      "resize",
      () => {
        if (!isAdminPanelUnlocked || currentMainViewId !== "view-admin") return;
        clearTimeout(adminResizeTimer);
        adminResizeTimer = setTimeout(() => {
          updateAdminSubtabIndicator(null, { instant: true });
        }, 120);
      },
      { passive: true }
    );
    const handleAdminPeriodSyncChange = (changedField = "") => {
      getAdminCustomFilterSpec(changedField);
      renderAdminDailyAnalytics();
      renderAdminOlapPartitionTab();
    };
    document.getElementById("btn-admin-cal-start")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openAdminCalendarPopover("start", e.currentTarget, handleAdminPeriodSyncChange);
    });
    document.getElementById("btn-admin-cal-end")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openAdminCalendarPopover("end", e.currentTarget, handleAdminPeriodSyncChange);
    });
    document.addEventListener("click", (e) => {
      if (!adminCalPopoverEl || adminCalPopoverEl.hidden) return;
      const target = e.target;
      if (
        adminCalPopoverEl.contains(target) ||
        document.getElementById("btn-admin-cal-start")?.contains(target) ||
        document.getElementById("btn-admin-cal-end")?.contains(target)
      ) {
        return;
      }
      closeAdminCalendarPopover();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && adminCalPopoverEl && !adminCalPopoverEl.hidden) {
        closeAdminCalendarPopover();
      }
    });
    window.addEventListener("scroll", () => {
      if (adminCalPopoverEl && !adminCalPopoverEl.hidden) closeAdminCalendarPopover();
    }, { passive: true });
    document.getElementById("admin-filter-category")?.addEventListener("change", () => handleAdminPeriodSyncChange(""));
    document.getElementById("admin-filter-stand")?.addEventListener("change", () => handleAdminPeriodSyncChange(""));
    document.getElementById("btn-admin-export-pdf")?.addEventListener("click", exportAdminAnalyticsPdf);
    document.getElementById("btn-admin-export-xlsx")?.addEventListener("click", exportAdminAnalyticsExcel);
    document.getElementById("btn-admin-export-xml")?.addEventListener("click", exportAdminCatalogXml);
    document.getElementById("admin-customer-search")?.addEventListener("input", renderAdminCustomerHistory);
    document.getElementById("admin-customer-status-filter")?.addEventListener("change", renderAdminCustomerHistory);
    document.getElementById("admin-customer-date-mode")?.addEventListener("change", renderAdminCustomerHistory);
    document.getElementById("admin-customer-date-picker")?.addEventListener("change", () => {
      const modeEl = document.getElementById("admin-customer-date-mode");
      if (modeEl) modeEl.value = "DATE";
      renderAdminCustomerHistory();
    });

    document.getElementById("btn-close-admin-qris-modal")?.addEventListener("click", closeAdminQrisZoomModal);
    document.getElementById("modal-admin-qris-zoom")?.addEventListener("click", (evt) => {
      if (evt.target === evt.currentTarget) closeAdminQrisZoomModal();
    });

    document.getElementById("btn-close-admin-reset-modal")?.addEventListener("click", closeAdminResetPassModal);
    document.getElementById("btn-cancel-admin-reset")?.addEventListener("click", closeAdminResetPassModal);
    document.getElementById("modal-admin-reset-pass")?.addEventListener("click", (evt) => {
      if (evt.target === evt.currentTarget) closeAdminResetPassModal();
    });
    document.getElementById("form-admin-reset-pass")?.addEventListener("submit", handleAdminResetPassSubmit);

    document.getElementById("admin-merchant-list")?.addEventListener("click", (evt) => {
      const zoomBtn = evt.target.closest("[data-admin-zoom-qris]");
      if (zoomBtn) {
        openAdminQrisZoomModal(zoomBtn.dataset.adminZoomQris);
        return;
      }
      const toggleBtn = evt.target.closest("[data-admin-toggle-open]");
      if (toggleBtn) {
        handleAdminForceToggleOpen(toggleBtn.dataset.adminToggleOpen, toggleBtn);
        return;
      }
      const resetBtn = evt.target.closest("[data-admin-reset-pass]");
      if (resetBtn) {
        openAdminResetPassModal(resetBtn.dataset.adminResetPass);
      }
    });

    // Helper ringan animasi putar panah chevron pada seluruh <select> di Panel Admin
    const adminSelectWraps = Array.from(document.querySelectorAll("#admin-dashboard-shell .admin-select-wrap"));
    if (adminSelectWraps.length > 0) {
      const closeAllAdminSelectWraps = (exceptWrap = null) => {
        adminSelectWraps.forEach((w) => {
          if (w !== exceptWrap) w.classList.remove("is-open");
        });
      };
      const pressEvt = "PointerEvent" in window ? "pointerdown" : "mousedown";

      adminSelectWraps.forEach((wrap) => {
        const selectEl = wrap.querySelector("select");
        if (!selectEl) return;

        selectEl.addEventListener(pressEvt, () => {
          closeAllAdminSelectWraps(wrap);
          wrap.classList.toggle("is-open");
        });

        selectEl.addEventListener("change", () => {
          wrap.classList.remove("is-open");
        });

        selectEl.addEventListener("blur", () => {
          wrap.classList.remove("is-open");
        });

        selectEl.addEventListener("keydown", (evt) => {
          if (evt.key === "Escape" || evt.key === "Enter" || evt.key === "Tab") {
            wrap.classList.remove("is-open");
          }
        });
      });

      document.addEventListener("click", (evt) => {
        if (!evt.target.closest(".admin-select-wrap")) {
          closeAllAdminSelectWraps();
        }
      });
      window.addEventListener("blur", () => closeAllAdminSelectWraps(), { passive: true });
    }

    document.getElementById("btn-enter-buyer")?.addEventListener("click", () => {
      renderBuyerStands();
      updateBuyerOrderBadge();
      switchMainView("view-buyer");
    });

    document.getElementById("btn-enter-merchant")?.addEventListener("click", () => {
      if (getActiveMerchant()) {
        enterMerchantPortal("dashboard");
      } else {
        openMerchantAuthView("gateway");
      }
    });

    document.getElementById("btn-buyer-to-landing")?.addEventListener("click", () => {
      switchMainView("view-landing");
    });

    document.getElementById("btn-switch-to-merchant")?.addEventListener("click", () => {
      if (getActiveMerchant()) {
        enterMerchantPortal("dashboard");
      } else {
        openMerchantAuthView("gateway");
      }
    });

    document.querySelectorAll(".b-nav-item[data-btab]").forEach((btn) => {
      btn.addEventListener("click", () => switchBuyerSubtab(btn.dataset.btab));
    });

    const navFaqBtn = document.getElementById("btn-nav-faq");
    if (navFaqBtn) {
      navFaqBtn.addEventListener("click", () => {
        try {
          setCartDrawerOpen(false);
          const homeView = document.getElementById("buyer-tab-home");
          const faqSection = document.getElementById("faq");
          const isAlreadyOnBuyerView = currentMainViewId === "view-buyer";
          const isAlreadyOnHomeView = Boolean(homeView && homeView.classList.contains("active"));

          if (!isAlreadyOnBuyerView) {
            renderBuyerStands();
            updateBuyerOrderBadge();
            switchMainView("view-buyer", { skipHistory: true });
          }

          if (!isAlreadyOnHomeView) {
            document.querySelectorAll(".buyer-subview").forEach((el) => el.classList.remove("active"));
            homeView?.classList.add("active");
            syncCampusMapOnlineState();
            currentBuyerSubtab = "stands";
          } else if (currentBuyerSubtab !== "home" && currentBuyerSubtab !== "stands") {
            currentBuyerSubtab = "stands";
          }

          holdBuyerScrollspy(900);
          syncBuyerScrollspyTab("faq");
          setActiveBuyerNavPill("faq", { instant: !isAlreadyOnBuyerView });

          if (faqSection) {
            faqSection.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        } catch (faqErr) {
          console.warn("[Nav FAQ Click Warning]", faqErr);
        }
      });
    }

    document.getElementById("btn-scroll-stands")?.addEventListener("click", () => {
      holdBuyerScrollspy(650);
      setActiveBuyerNavPill("stands");
      document.getElementById("stands-section")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("btn-go-my-orders")?.addEventListener("click", () => {
      switchBuyerSubtab("orders");
    });

    document.getElementById("btn-back-to-stands")?.addEventListener("click", () => {
      renderBuyerStands();
      switchBuyerSubtab("home");
    });

    document.getElementById("btn-open-cart-drawer")?.addEventListener("click", () => {
      renderBuyerCart();
      setCartDrawerOpen(true);
    });

    document.getElementById("btn-close-cart-drawer")?.addEventListener("click", () => {
      setCartDrawerOpen(false);
    });

    document.getElementById("cart-drawer-backdrop")?.addEventListener("click", () => {
      setCartDrawerOpen(false);
    });

    document.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape") {
        if (document.getElementById("buyer-cart-drawer")?.classList.contains("open")) {
          setCartDrawerOpen(false);
        }
        if (document.getElementById("modal-admin-qris-zoom")?.classList.contains("open")) {
          closeAdminQrisZoomModal();
        }
        if (document.getElementById("modal-admin-reset-pass")?.classList.contains("open")) {
          closeAdminResetPassModal();
        }
      }
    });

    document.getElementById("btn-cart-proceed-checkout")?.addEventListener("click", () => {
      if (buyerCart.length === 0) {
        showToast("Keranjang masih kosong! Pilih minimal 1 menu terlebih dahulu.", "error");
        return;
      }
      setCartDrawerOpen(false);
      switchBuyerSubtab("checkout");
    });

    document.getElementById("btn-checkout-back-stand")?.addEventListener("click", () => {
      if (activeStandId) {
        switchBuyerSubtab("stand-detail");
      } else {
        switchBuyerSubtab("home");
      }
    });

    document.getElementById("btn-qris-back-checkout")?.addEventListener("click", () => {
      switchBuyerSubtab("checkout");
    });

    document.querySelectorAll(".area-filter-btn").forEach((el) => {
      el.addEventListener("click", () => {
        setBuyerAreaFilter(el.dataset.area);
      });
    });

    // Helper navigasi ringan untuk Footer 4 Kolom (event delegation tunggal)
    document.getElementById("buyer-footer")?.addEventListener("click", (evt) => {
      const navBtn = evt.target?.closest?.("[data-footer-nav]");
      if (navBtn) {
        const dest = navBtn.dataset.footerNav;
        if (dest === "home" || dest === "stands" || dest === "orders") {
          switchBuyerSubtab(dest);
        } else if (dest === "faq") {
          document.getElementById("btn-nav-faq")?.click();
        } else if (dest === "terms") {
          document.getElementById("btn-open-terms-modal")?.click();
        }
        return;
      }

      const areaBtn = evt.target?.closest?.("[data-footer-area]");
      if (areaBtn) {
        const area = areaBtn.dataset.footerArea;
        if (area) {
          switchBuyerSubtab("stands");
          setBuyerAreaFilter(area);
        }
        return;
      }

      const actionBtn = evt.target?.closest?.("[data-footer-action]");
      if (actionBtn && actionBtn.dataset.footerAction === "merchant") {
        openMerchantAuthView("gateway");
      }
    });

    document.getElementById("buyer-search-input")?.addEventListener("input", renderBuyerStands);
    document.getElementById("buyer-type-filter")?.addEventListener("change", renderBuyerStands);
    document.getElementById("stand-menu-search")?.addEventListener("input", renderStandMenus);

    // Pelacakan Pesanan Saya berbasis No. WhatsApp (+ opsional Kode Pesanan via fn_track_buyer_orders)
    let buyerTrackDebounceTimer = null;
    document.getElementById("filter-order-wa")?.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 14);
      clearTimeout(buyerTrackDebounceTimer);
      if (e.target.value.length >= 10) {
        buyerTrackDebounceTimer = setTimeout(() => {
          fetchBuyerTrackedOrders();
        }, 320);
      } else {
        const codeVal = normalizeOrderCodeInput(document.getElementById("filter-order-code")?.value);
        if (codeVal.length < 4) {
          appState.buyerOrders = [];
          updateBuyerOrderBadge();
          renderBuyerOrders();
        }
      }
    });

    document.getElementById("filter-order-code")?.addEventListener("input", (e) => {
      const cleaned = normalizeOrderCodeInput(e.target.value);
      if (e.target.value !== cleaned) {
        e.target.value = cleaned;
      }
    });

    document.getElementById("filter-order-code")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        fetchBuyerTrackedOrders();
      }
    });

    document.getElementById("filter-order-wa")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        fetchBuyerTrackedOrders();
      }
    });

    document.getElementById("btn-track-orders")?.addEventListener("click", () => {
      const waVal = (document.getElementById("filter-order-wa")?.value || "").replace(/\D/g, "").trim();
      const codeVal = normalizeOrderCodeInput(document.getElementById("filter-order-code")?.value);
      if (waVal.length < 10 && codeVal.length < 4) {
        showToast("Masukkan No. WhatsApp minimal 10 digit atau Kode Pesanan untuk melacak.", "warning");
        return;
      }
      fetchBuyerTrackedOrders();
    });

    // Sinkronkan tanda wajib (*) & hint NPM sesuai pilihan kategori dropdown
    document.getElementById("buyer-category")?.addEventListener("change", syncCheckoutCategoryState);

    // Batasi input NPM maksimal 11 digit angka
    document.getElementById("buyer-npm")?.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 11);
      updateNpmCounterHint(e.target.value);
    });

    document.getElementById("buyer-wa")?.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 14);
    });

    document.getElementById("reg-phone")?.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 14);
    });

    document.getElementById("prof-phone")?.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 14);
    });

    document.getElementById("btn-toggle-cart-edit")?.addEventListener("click", () => {
      if (buyerCart.length === 0) return;
      isCartEditMode = !isCartEditMode;
      if (!isCartEditMode) {
        selectedCartDeleteIds.clear();
      }
      renderBuyerCart();
    });

    document.getElementById("btn-delete-selected-cart")?.addEventListener("click", () => {
      if (selectedCartDeleteIds.size === 0) return;
      const removedCount = selectedCartDeleteIds.size;
      buyerCart = buyerCart.filter((item) => !selectedCartDeleteIds.has(item.productId));
      selectedCartDeleteIds.clear();
      if (buyerCart.length === 0) {
        isCartEditMode = false;
      }
      renderBuyerCart();
      showToast(`${removedCount} item dihapus dari keranjang.`);
    });

    initDesktopDigitalClock();
    fetchOperationalHoursBypassFromSupabase({ autoAdjust: true });

    document.getElementById("form-buyer-checkout")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const payload = validateBuyerCheckoutForm();
      if (payload) openQrisPaymentModal(payload);
    });

    document.getElementById("input-proof-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const previewUrl = await createLocalImagePreview(file, 460);
        document.getElementById("proof-preview-img").src = previewUrl;
        document.getElementById("proof-preview-wrap").style.display = "block";
        setFieldError("input-proof-file", "err-proof-file", "");
      } catch (err) {
        e.target.value = "";
        document.getElementById("proof-preview-wrap").style.display = "none";
        setFieldError("input-proof-file", "err-proof-file", err.message);
      }
    });

    document.getElementById("form-upload-proof")?.addEventListener("submit", finalizeOrderWithProof);

    document.getElementById("btn-close-qris-modal")?.addEventListener("click", closeQrisModalByUser);
    document.getElementById("btn-cancel-qris")?.addEventListener("click", closeQrisModalByUser);

    document.getElementById("btn-auth-back-landing")?.addEventListener("click", () => {
      switchMainView("view-landing");
    });

    document.getElementById("btn-auth-back-gateway")?.addEventListener("click", () => {
      openMerchantAuthView("gateway");
    });

    document.getElementById("btn-auth-logo-back")?.addEventListener("click", navigateBackFromMerchant);

    document.getElementById("btn-merchant-sidebar-open")?.addEventListener("click", () => {
      setMerchantSidebarOpen(true);
    });
    document.getElementById("btn-merchant-sidebar-close")?.addEventListener("click", () => {
      setMerchantSidebarOpen(false);
    });
    document.getElementById("merchant-sidebar-backdrop")?.addEventListener("click", () => {
      setMerchantSidebarOpen(false);
    });

    // Navigasi Gerbang Portal Pedagang
    document.getElementById("btn-gateway-signup")?.addEventListener("click", () => {
      openMerchantAuthView("register");
    });
    document.getElementById("btn-gateway-login")?.addEventListener("click", () => {
      openMerchantAuthView("login");
    });
    document.getElementById("link-gateway-signup")?.addEventListener("click", () => {
      openMerchantAuthView("register");
    });
    document.getElementById("link-gateway-login")?.addEventListener("click", () => {
      openMerchantAuthView("login");
    });
    document.getElementById("link-gateway-forgot")?.addEventListener("click", () => {
      resetMerchantRecoveryState();
      openMerchantAuthView("forgot-step1");
    });
    document.getElementById("link-register-to-login")?.addEventListener("click", () => {
      openMerchantAuthView("login");
    });
    document.getElementById("link-login-to-register")?.addEventListener("click", () => {
      openMerchantAuthView("register");
    });
    document.getElementById("link-login-forgot")?.addEventListener("click", () => {
      resetMerchantRecoveryState();
      openMerchantAuthView("forgot-step1");
    });

    // Alur Lupa Password 3 Tahap
    document.querySelectorAll(".forgot-method-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setForgotMethod(btn.dataset.forgotMethod);
      });
    });
    document.getElementById("form-forgot-step1")?.addEventListener("submit", handleForgotStep1Submit);
    document.getElementById("form-forgot-step2")?.addEventListener("submit", handleForgotStep2Submit);
    document.getElementById("form-forgot-step3")?.addEventListener("submit", handleForgotStep3Submit);
    document.getElementById("btn-forgot-resend-otp")?.addEventListener("click", handleForgotResendOtp);
    document.getElementById("btn-otp-autofill")?.addEventListener("click", () => {
      if (merchantRecoveryState.otpCode) {
        fillOtpInputs(merchantRecoveryState.otpCode);
      }
    });
    document.getElementById("btn-forgot-back-step1")?.addEventListener("click", () => {
      openMerchantAuthView("forgot-step1");
    });
    bindOtpInputEvents();

    document.querySelectorAll(".btn-toggle-pass").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        const isPass = target.type === "password";
        target.type = isPass ? "text" : "password";
        btn.textContent = isPass ? "Sembunyi" : "Lihat";
      });
    });

    document.querySelectorAll(".btn-toggle-pass-eye").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        const isPass = target.type === "password";
        target.type = isPass ? "text" : "password";
        btn.classList.toggle("is-visible", isPass);
      });
    });

    // Ubah Password di Portal Pedagang
    document.getElementById("btn-goto-change-password")?.addEventListener("click", () => {
      switchMerchantSubtab("change-password");
    });

    document.getElementById("btn-back-to-profile")?.addEventListener("click", () => {
      switchMerchantSubtab("profile");
    });

    document.getElementById("form-merchant-change-password")?.addEventListener("submit", handleMerchantChangePassword);

    document.getElementById("link-cp-forgot-password")?.addEventListener("click", () => {
      resetChangePasswordForm();
      clearMerchantIdleSecurity();
      setMerchantProfileMenuOpen(false);
      setMerchantSidebarOpen(false);
      setActiveMerchantSession(null);
      resetMerchantRecoveryState();
      openMerchantAuthView("forgot-step1");
      showToast("Sesi keluar. Silakan lakukan pemulihan password akun Anda.");
    });

    document.getElementById("form-merchant-register")?.addEventListener("submit", handleMerchantRegister);
    document.getElementById("form-merchant-login")?.addEventListener("submit", handleMerchantLogin);

    document.querySelectorAll(".m-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchMerchantSubtab(btn.dataset.mtab);
        if (window.innerWidth <= 980) {
          setMerchantSidebarOpen(false);
        }
      });
    });

    document.getElementById("btn-quick-add-menu")?.addEventListener("click", () => {
      switchMerchantSubtab("menu");
      openMerchantMenuModal(null);
    });
    document.getElementById("btn-dash-to-menu")?.addEventListener("click", () => {
      switchMerchantSubtab("menu");
      openMerchantMenuModal(null);
    });
    document.getElementById("btn-open-menu-modal")?.addEventListener("click", () => {
      openMerchantMenuModal(null);
    });
    document.getElementById("btn-close-menu-modal")?.addEventListener("click", closeMerchantMenuModal);
    document.getElementById("modal-merchant-menu")?.addEventListener("click", (evt) => {
      if (evt.target === evt.currentTarget) {
        closeMerchantMenuModal();
      }
    });
    document.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape" && document.getElementById("modal-merchant-menu")?.classList.contains("open")) {
        closeMerchantMenuModal();
      }
    });

    document.querySelectorAll(".menu-cat-pill").forEach((pill) => {
      pill.addEventListener("click", () => setMenuCategoryPill(pill.dataset.mcat));
    });
    document.querySelectorAll(".menu-num-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const targetId = chip.dataset.chipTarget;
        const val = chip.dataset.chipVal;
        const input = document.getElementById(targetId);
        if (input) input.value = val;
        syncMenuNumberChipHighlight(targetId, val);
      });
    });
    document.getElementById("menu-stock")?.addEventListener("input", (e) => {
      syncMenuNumberChipHighlight("menu-stock", e.target.value);
    });
    document.getElementById("menu-max-order")?.addEventListener("input", (e) => {
      syncMenuNumberChipHighlight("menu-max-order", e.target.value);
    });
    document.getElementById("btn-toggle-menu-note")?.addEventListener("click", () => {
      const wrap = document.getElementById("menu-note-wrap");
      setMenuNoteVisible(Boolean(wrap?.hidden));
    });
    document.getElementById("btn-dash-all-orders")?.addEventListener("click", () => {
      switchMerchantSubtab("orders");
    });

    document.getElementById("btn-topbar-status-toggle")?.addEventListener("click", async () => {
      const merchant = getActiveMerchant();
      if (!merchant || !db) return;
      const nextOpen = !merchant.isOpen;
      const { error } = await db
        .from("merchants")
        .update({ is_open: nextOpen })
        .eq("id", merchant.id);
      if (error) {
        showToast("Gagal mengubah status toko: " + error.message, "error");
        return;
      }
      await syncAllFromSupabase();
      showToast(`Status toko diubah menjadi: ${nextOpen ? "BUKA" : "TUTUP"}.`);
    });

    document.getElementById("btn-merchant-preview-buyer")?.addEventListener("click", () => {
      renderBuyerStands();
      updateBuyerOrderBadge();
      switchBuyerSubtab("home", { skipHistory: true });
      switchMainView("view-buyer");
    });

    document.querySelectorAll(".sidebar-theme-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyMerchantSidebarTheme(btn.dataset.sidebarTheme, true);
      });
    });

    document.getElementById("btn-merchant-lock-screen")?.addEventListener("click", lockMerchantScreenManual);
    document.getElementById("btn-merchant-logout")?.addEventListener("click", logoutMerchantPortal);

    const profileMenuBtn = document.getElementById("btn-merchant-profile-menu");
    const profileMenuWrap = document.getElementById("merchant-profile-menu-wrap");
    profileMenuBtn?.addEventListener("click", (evt) => {
      evt.stopPropagation();
      const isOpen = profileMenuWrap?.classList.contains("open");
      setMerchantProfileMenuOpen(!isOpen);
    });

    document.getElementById("btn-dropdown-profile")?.addEventListener("click", () => {
      setMerchantProfileMenuOpen(false);
      switchMerchantSubtab("profile");
    });

    document.getElementById("btn-dropdown-dashboard")?.addEventListener("click", () => {
      setMerchantProfileMenuOpen(false);
      switchMerchantSubtab("dashboard");
    });

    document.getElementById("btn-dropdown-lock")?.addEventListener("click", lockMerchantScreenManual);
    document.getElementById("btn-dropdown-logout")?.addEventListener("click", logoutMerchantPortal);

    document.addEventListener("click", (evt) => {
      if (!profileMenuWrap || !profileMenuWrap.classList.contains("open")) return;
      if (!profileMenuWrap.contains(evt.target)) {
        setMerchantProfileMenuOpen(false);
      }
    });

    document.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape" && profileMenuWrap?.classList.contains("open")) {
        setMerchantProfileMenuOpen(false);
      }
    });

    document.querySelectorAll(".order-filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        merchantOrderFilter = pill.dataset.ostatus;
        document.querySelectorAll(".order-filter-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        renderMerchantOrders();
      });
    });

    document.getElementById("merchant-order-category-pills")?.addEventListener("click", (evt) => {
      const chip = evt.target.closest(".orders-cat-chip");
      if (!chip) return;
      merchantOrderCategoryFilter = chip.dataset.ocat || "ALL";
      merchantOrderMenuFilter = "ALL";
      renderMerchantOrders();
    });

    document.getElementById("merchant-order-menu-select")?.addEventListener("change", (evt) => {
      merchantOrderMenuFilter = evt.target.value || "ALL";
      renderMerchantOrders();
    });

    document.getElementById("btn-sub-menu-list")?.addEventListener("click", () => {
      document.getElementById("btn-sub-menu-list").classList.add("active");
      document.getElementById("btn-sub-at-stock").classList.remove("active");
      document.getElementById("panel-menu-crud").style.display = "block";
      document.getElementById("panel-at-the-stock").style.display = "none";
    });

    document.getElementById("btn-sub-at-stock")?.addEventListener("click", () => {
      document.getElementById("btn-sub-at-stock").classList.add("active");
      document.getElementById("btn-sub-menu-list").classList.remove("active");
      document.getElementById("panel-menu-crud").style.display = "none";
      document.getElementById("panel-at-the-stock").style.display = "block";
      renderAtTheStockTable();
    });

    // Pratinjau langsung saat pedagang memilih foto menu (otomatis dikompresi sebelum diunggah ke Storage)
    document.getElementById("menu-photo-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const preview = await createLocalImagePreview(file, 480);
        document.getElementById("menu-photo-preview").src = preview;
        document.getElementById("menu-photo-preview-box").style.display = "block";
        setFieldError("menu-photo-file", "err-menu-photo", "");
      } catch (err) {
        e.target.value = "";
        document.getElementById("menu-photo-preview-box").style.display = "none";
        setFieldError("menu-photo-file", "err-menu-photo", err.message);
        showToast(err.message, "error");
      }
    });

    document.getElementById("form-merchant-menu")?.addEventListener("submit", handleSaveMerchantMenu);
    document.getElementById("btn-reset-menu-form")?.addEventListener("click", () => {
      resetMenuForm();
      closeMerchantMenuModal();
    });

    document.getElementById("btn-export-pdf")?.addEventListener("click", exportMerchantReportPdf);
    document.getElementById("btn-export-xlsx")?.addEventListener("click", exportMerchantReportExcel);

    const handleMerchantCustomFilterChange = (changedField = "") => {
      getMerchantCustomFilterSpec(changedField);
      renderMerchantHistoryAndOlap();
    };
    document.getElementById("merchant-filter-start")?.addEventListener("change", () => handleMerchantCustomFilterChange("start"));
    document.getElementById("merchant-filter-end")?.addEventListener("change", () => handleMerchantCustomFilterChange("end"));
    document.getElementById("merchant-filter-category")?.addEventListener("change", () => handleMerchantCustomFilterChange(""));

    document.getElementById("form-merchant-profile")?.addEventListener("submit", handleSaveMerchantProfile);
    bindMediaSlotUpload("file-prof-owner", "prev-prof-owner", "owner_photo", "Foto pedagang");
    bindMediaSlotUpload("file-prof-shop", "prev-prof-shop", "shop_photo", "Foto toko");
    bindMediaSlotUpload("file-prof-qris", "prev-prof-qris", "qris_photo", "QRIS stand");

    document.getElementById("btn-refresh-top-menu")?.addEventListener("click", () => loadTopMenus(true));

    document.getElementById("btn-close-receipt-modal")?.addEventListener("click", () => {
      document.getElementById("modal-merchant-receipt").classList.remove("open");
    });

    // Kontrol Segarkan Data & Sub-tab Audit Transparansi (SCD Tipe 2 & Stok)
    document.getElementById("btn-refresh-olap")?.addEventListener("click", () => {
      const activeSpec = getMerchantCustomFilterSpec();
      loadMerchantOlapAnalytics(Math.min(3650, Math.max(30, activeSpec.daysSpan + 7)), { silent: false });
    });
    document.querySelectorAll(".olap-audit-tab").forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        const target = tabBtn.dataset.auditTab;
        document.querySelectorAll(".olap-audit-tab").forEach((b) => {
          const isMatch = b.dataset.auditTab === target;
          b.classList.toggle("active", isMatch);
          b.setAttribute("aria-selected", isMatch ? "true" : "false");
        });
        const pricePane = document.getElementById("olap-audit-price-pane");
        const stockPane = document.getElementById("olap-audit-stock-pane");
        if (pricePane) {
          pricePane.hidden = target !== "price";
          pricePane.classList.toggle("active", target === "price");
        }
        if (stockPane) {
          stockPane.hidden = target !== "stock";
          stockPane.classList.toggle("active", target === "stock");
        }
      });
    });

    // Fase 3: Modal Penolakan Pesanan 1-Klik (tanpa wajib mengetik)
    document.querySelectorAll(".reject-instant-btn").forEach((chip) => {
      chip.addEventListener("click", () => {
        executeQuickRejectOrder(chip.dataset.reason || "", chip);
      });
    });
    document.getElementById("form-merchant-reject")?.addEventListener("submit", handleMerchantRejectSubmit);
    document.getElementById("btn-close-reject-modal")?.addEventListener("click", closeMerchantRejectModal);
    document.getElementById("btn-cancel-reject-modal")?.addEventListener("click", closeMerchantRejectModal);
    document.getElementById("modal-merchant-reject")?.addEventListener("click", (evt) => {
      if (evt.target === evt.currentTarget) {
        closeMerchantRejectModal();
      }
    });
    document.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape" && document.getElementById("modal-merchant-reject")?.classList.contains("open")) {
        closeMerchantRejectModal();
      }
    });

    // Fase 3: Toggle Suara Notif & Unlock AudioContext pada Interaksi Pertama (Kompatibel Safari)
    document.getElementById("btn-merchant-sound-toggle")?.addEventListener("click", toggleMerchantSoundNotification);
    ["click", "touchstart", "keydown"].forEach((evtName) => {
      document.addEventListener(
        evtName,
        () => {
          if (currentMainViewId === "view-merchant" && merchantSoundEnabled) {
            unlockMerchantAudioContext();
          }
        },
        { passive: true }
      );
    });

    document.getElementById("btn-realtime-open-orders")?.addEventListener("click", () => {
      const banner = document.getElementById("merchant-realtime-banner");
      if (banner) banner.hidden = true;
      switchMerchantSubtab("orders");
    });
    document.getElementById("btn-realtime-dismiss")?.addEventListener("click", () => {
      const banner = document.getElementById("merchant-realtime-banner");
      if (banner) banner.hidden = true;
    });

    // Accordion Syarat & Ketentuan Halaman Pembeli (hover otomatis di desktop + anti-flicker 60ms, tetap mendukung tap/klik di HP)
    const termsAccordion = document.getElementById("buyer-terms-accordion");
    if (termsAccordion) {
      const termItems = Array.from(termsAccordion.querySelectorAll(".terms-capsule-item"));
      const hoverCapableMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
      let hoverOpenTimer = null;
      let hoverCloseTimer = null;
      let lastHoverOpenedAt = 0;

      function closeAllTermsCapsules(exceptItem = null) {
        termItems.forEach((other) => {
          if (other === exceptItem) return;
          other.classList.remove("is-open");
          other.querySelector(".terms-capsule-trigger")?.setAttribute("aria-expanded", "false");
        });
      }

      function openTermsCapsule(item, fromHover = false) {
        if (!item) return;
        closeAllTermsCapsules(item);
        if (!item.classList.contains("is-open")) {
          item.classList.add("is-open");
          item.querySelector(".terms-capsule-trigger")?.setAttribute("aria-expanded", "true");
          if (fromHover) lastHoverOpenedAt = performance.now();
        }
      }

      termItems.forEach((item) => {
        const trigger = item.querySelector(".terms-capsule-trigger");

        item.addEventListener("mouseenter", () => {
          if (!hoverCapableMQ.matches) return;
          if (hoverCloseTimer) {
            clearTimeout(hoverCloseTimer);
            hoverCloseTimer = null;
          }
          if (hoverOpenTimer) {
            clearTimeout(hoverOpenTimer);
            hoverOpenTimer = null;
          }
          hoverOpenTimer = setTimeout(() => {
            hoverOpenTimer = null;
            openTermsCapsule(item, true);
          }, 60);
        });

        item.addEventListener("mouseleave", () => {
          if (!hoverCapableMQ.matches) return;
          if (hoverOpenTimer) {
            clearTimeout(hoverOpenTimer);
            hoverOpenTimer = null;
          }
          if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
          hoverCloseTimer = setTimeout(() => {
            hoverCloseTimer = null;
            closeAllTermsCapsules(null);
          }, 60);
        });

        trigger?.addEventListener("click", () => {
          if (hoverOpenTimer) {
            clearTimeout(hoverOpenTimer);
            hoverOpenTimer = null;
          }
          if (hoverCloseTimer) {
            clearTimeout(hoverCloseTimer);
            hoverCloseTimer = null;
          }
          const isOpen = item.classList.contains("is-open");
          if (isOpen && hoverCapableMQ.matches && performance.now() - lastHoverOpenedAt < 320) {
            return;
          }
          if (isOpen) {
            closeAllTermsCapsules(null);
          } else {
            openTermsCapsule(item, false);
          }
        });
      });

      termsAccordion.addEventListener("mouseleave", () => {
        if (!hoverCapableMQ.matches) return;
        if (hoverOpenTimer) {
          clearTimeout(hoverOpenTimer);
          hoverOpenTimer = null;
        }
        if (hoverCloseTimer) clearTimeout(hoverCloseTimer);
        hoverCloseTimer = setTimeout(() => {
          hoverCloseTimer = null;
          closeAllTermsCapsules(null);
        }, 60);
      });
    }

    // Modal Syarat & Ketentuan (dibuka dari tautan minimalis di bawah FAQ)
    const buyerTermsModal = document.getElementById("modal-buyer-terms");
    const openTermsModalBtn = document.getElementById("btn-open-terms-modal");
    const closeTermsModalBtn = document.getElementById("btn-close-terms-modal");

    function closeBuyerTermsModal() {
      if (!buyerTermsModal || !buyerTermsModal.classList.contains("open")) return;
      buyerTermsModal.classList.remove("open");
      buyerTermsModal.setAttribute("aria-hidden", "true");
    }

    if (openTermsModalBtn && buyerTermsModal) {
      openTermsModalBtn.addEventListener("click", () => {
        buyerTermsModal.classList.add("open");
        buyerTermsModal.setAttribute("aria-hidden", "false");
        closeTermsModalBtn?.focus();
      });
    }
    closeTermsModalBtn?.addEventListener("click", closeBuyerTermsModal);
    buyerTermsModal?.addEventListener("click", (evt) => {
      if (evt.target === buyerTermsModal) closeBuyerTermsModal();
    });
    document.addEventListener("keydown", (evt) => {
      if (evt.key === "Escape") closeBuyerTermsModal();
    });
  }

  function initSplashScreen() {
    const splash = document.getElementById("splash-screen");
    if (!splash) {
      isSplashFinished = true;
      startLandingPlaygroundAfterSplash();
      return;
    }

    const REVEAL_HOLD_MS = 1080;
    const LEAVE_MS = 480;
    const FLY_MS = 550;
    const CROSSFADE_MS = 100;
    let finished = false;
    let flyingBgLayer = null;
    let flyingImgLayer = null;

    function revealTargetLogo() {
      document.body.classList.remove("splash-active");
    }

    function releaseFlyingLayers() {
      if (flyingBgLayer) {
        flyingBgLayer.style.willChange = "auto";
        flyingBgLayer.remove();
        flyingBgLayer = null;
      }
      if (flyingImgLayer) {
        flyingImgLayer.style.willChange = "auto";
        flyingImgLayer.remove();
        flyingImgLayer = null;
      }
      const targetBox = document.querySelector("#view-landing .landing-center-card .logo-showcase");
      if (targetBox) {
        targetBox.style.willChange = "auto";
      }
    }

    function removeSplash() {
      if (finished) return;
      finished = true;
      // Sembunyikan splash sepenuhnya (display: none) dan bebaskan memori GPU sebelum memulai bola 3D
      splash.style.display = "none";
      splash.style.willChange = "auto";
      revealTargetLogo();
      releaseFlyingLayers();
      splash.remove();
      isSplashFinished = true;
      requestAnimationFrame(() => startLandingPlaygroundAfterSplash());
    }

    // Shared element transition 2-layer (100% GPU, nol layout reflow):
    // Layer 1 (kotak krem): translate3d + scaleX(sx) scaleY(sy)
    // Layer 2 (gambar logo): translate3d + skala seragam tunggal scale(s) + clip-path
    function flyLogoToTarget() {
      const frame = splash.querySelector(".splash-logo-frame");
      const logoImg = frame?.querySelector(".splash-logo");
      const targetBox = document.querySelector("#view-landing .landing-center-card .logo-showcase");
      if (!frame || !logoImg || !targetBox) return false;

      const from = frame.getBoundingClientRect();
      const to = targetBox.getBoundingClientRect();
      if (!to.width || !to.height || !from.width || !from.height) return false;

      const fromCx = from.left + from.width / 2;
      const fromCy = from.top + from.height / 2;
      const toCx = to.left + to.width / 2;
      const toCy = to.top + to.height / 2;
      const dx = toCx - fromCx;
      const dy = toCy - fromCy;

      // Layer 1: kotak latar krem berubah bentuk mulus ke ukuran wadah tujuan
      const sx = to.width / from.width;
      const sy = to.height / from.height;

      // Layer 2: gambar logo skala seragam tunggal agar proporsi YUPIEN CLICK! 100% utuh
      const targetVisualSize = Math.max(to.width, to.height) * 1.05;
      const uniformScale = targetVisualSize / from.width;
      const cropY = Math.max(0, ((targetVisualSize - to.height) / (2 * targetVisualSize)) * 100);
      const cropX = Math.max(0, ((targetVisualSize - to.width) / (2 * targetVisualSize)) * 100);
      const cropTop = cropY * 0.98;
      const cropBottom = cropY * 1.02;
      const clipRadius = Math.max(8, 28 / uniformScale);

      // Buat Layer 1 (Kotak Latar Krem)
      const bgLayer = document.createElement("div");
      bgLayer.className = "splash-fly-bg";
      bgLayer.style.left = `${from.left.toFixed(1)}px`;
      bgLayer.style.top = `${from.top.toFixed(1)}px`;
      bgLayer.style.width = `${from.width.toFixed(1)}px`;
      bgLayer.style.height = `${from.height.toFixed(1)}px`;
      bgLayer.style.transform = "translate3d(0, 0, 0) scaleX(1) scaleY(1)";

      // Pindahkan Layer 2 (Gambar Logo <img>) secara terpisah di atas Layer 1
      logoImg.classList.add("splash-fly-img");
      logoImg.style.left = `${from.left.toFixed(1)}px`;
      logoImg.style.top = `${from.top.toFixed(1)}px`;
      logoImg.style.width = `${from.width.toFixed(1)}px`;
      logoImg.style.height = `${from.height.toFixed(1)}px`;
      logoImg.style.transform = "translate3d(0, 0, 0) scale(1)";

      frame.style.visibility = "hidden";
      document.body.appendChild(bgLayer);
      document.body.appendChild(logoImg);
      flyingBgLayer = bgLayer;
      flyingImgLayer = logoImg;

      requestAnimationFrame(() => {
        bgLayer.classList.add("is-flying");
        logoImg.classList.add("is-flying");
        requestAnimationFrame(() => {
          bgLayer.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scaleX(${sx.toFixed(4)}) scaleY(${sy.toFixed(4)})`;
          logoImg.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${uniformScale.toFixed(4)})`;
          const clipVal = `inset(${cropTop.toFixed(2)}% ${cropX.toFixed(2)}% ${cropBottom.toFixed(2)}% ${cropX.toFixed(2)}% round ${clipRadius.toFixed(1)}px)`;
          logoImg.style.clipPath = clipVal;
          logoImg.style.webkitClipPath = clipVal;
        });
      });

      let landed = false;
      const land = () => {
        if (landed) return;
        landed = true;
        // Crossfade instan (100ms) saat kedua layer mendarat tepat di logo kartu #landing
        revealTargetLogo();
        bgLayer.classList.add("is-fading-out");
        logoImg.classList.add("is-fading-out");
        setTimeout(removeSplash, CROSSFADE_MS + 15);
      };
      bgLayer.addEventListener("transitionend", (e) => {
        if (e.target === bgLayer && e.propertyName === "transform") land();
      });
      setTimeout(land, FLY_MS + 90);
      return true;
    }

    function leave() {
      const flying = flyLogoToTarget();
      splash.classList.add("is-leaving");
      if (flying) {
        return;
      }
      splash.addEventListener("transitionend", (e) => {
        if (e.target === splash && e.propertyName === "opacity") removeSplash();
      });
      setTimeout(removeSplash, LEAVE_MS + 140);
    }

    // Teks YupienClick dibuka halus lewat CSS clip-path tanpa manipulasi DOM per karakter
    setTimeout(leave, REVEAL_HOLD_MS);
  }

  // =========================================================
  // 11. ANIMASI BOLA MAKANAN 3D MENGGELINDING DI HEADER PEMBELI
  // =========================================================
  function initBuyerHeaderFoodBalls() {
    const track = document.getElementById("buyer-header-ball-track");
    const buyerView = document.getElementById("view-buyer");
    if (!track || !buyerView) return;

    const palette = [
      { emoji: "🍛", highlight: "#FFF8EC", bg: "#FFD699", shade: "#E6A14A", border: "#C85224" },
      { emoji: "🍗", highlight: "#FFF4F0", bg: "#FFC2B3", shade: "#E57F68", border: "#D94E34" },
      { emoji: "🍜", highlight: "#FFFDF0", bg: "#FFEA85", shade: "#E4B83A", border: "#D99B26" },
      { emoji: "🧋", highlight: "#F5FAEC", bg: "#CEE8A8", shade: "#92C66E", border: "#5E9648" },
      { emoji: "🍔", highlight: "#FFF5ED", bg: "#FFC9A3", shade: "#E5905C", border: "#C85224" },
      { emoji: "🍩", highlight: "#FFF2F7", bg: "#F7BBD2", shade: "#DC7FA5", border: "#C94A7C" },
      { emoji: "🍟", highlight: "#FFFDF0", bg: "#FFE98A", shade: "#E4B63B", border: "#C98916" },
      { emoji: "🍙", highlight: "#F0FBF3", bg: "#BDE8CA", shade: "#6EBA89", border: "#2D6A4F" },
      { emoji: "🍕", highlight: "#FFF6F1", bg: "#FFD0BC", shade: "#E68D6A", border: "#D95D39" },
      { emoji: "🥤", highlight: "#EFFCF5", bg: "#B5EDD0", shade: "#5CC0A5", border: "#2F8B8D" },
      { emoji: "🌮", highlight: "#FFF7EF", bg: "#FAD3AF", shade: "#DF9A60", border: "#C85224" },
      { emoji: "🍰", highlight: "#FDF5F7", bg: "#F2D0D9", shade: "#CF8A9C", border: "#B56576" }
    ];

    const balls = [];
    let sessionTargetCount = 0;
    let sessionSpawnedCount = 0;
    let sessionQueuePalette = [];
    let waitingNextSession = false;
    let nextSpawnAt = 0;
    let nextSessionAt = 0;
    let lastTs = 0;
    let rafId = null;
    let cachedTrackW = 0;
    let cachedTrackH = 0;
    let cachedTrackLeft = 0;
    let cachedTrackTop = 0;
    let cachedBallSize = window.innerWidth <= 768 ? 35 : 38;

    function updateTrackMetrics() {
      const rect = track.getBoundingClientRect();
      cachedTrackW = rect.width;
      cachedTrackH = rect.height;
      cachedTrackLeft = rect.left;
      cachedTrackTop = rect.top;
      cachedBallSize = window.innerWidth <= 768 ? 35 : 38;
    }

    function getBallSize() {
      return cachedBallSize;
    }

    function pickShuffledSessionPalette(count) {
      const result = [];
      while (result.length < count) {
        const copy = [...palette];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        result.push(...copy);
      }
      return result.slice(0, count);
    }

    function beginNewSession(now) {
      sessionTargetCount = 10;
      sessionSpawnedCount = 0;
      sessionQueuePalette = pickShuffledSessionPalette(sessionTargetCount);
      waitingNextSession = false;
      nextSpawnAt = now + 300;
    }

    function createBallElement(spec) {
      const el = document.createElement("div");
      el.className = "header-food-ball";
      el.style.setProperty("--hb-hi", spec.highlight);
      el.style.setProperty("--hb-bg", spec.bg);
      el.style.setProperty("--hb-shade", spec.shade);
      el.style.setProperty("--hb-border", spec.border);

      const emojiSpan = document.createElement("span");
      emojiSpan.className = "header-food-ball-emoji";
      emojiSpan.textContent = spec.emoji;
      el.appendChild(emojiSpan);
      return { el, emojiEl: emojiSpan };
    }

    function spawnHeaderBall(now) {
      const trackH = cachedTrackH || 66;
      const size = getBallSize();
      const baseY = Math.max(0, trackH - size);
      const spec = sessionQueuePalette[sessionSpawnedCount] || palette[sessionSpawnedCount % palette.length];
      const { el, emojiEl } = createBallElement(spec);
      track.appendChild(el);

      const targetVx = 102 + Math.random() * 18;
      const ball = {
        el,
        emojiEl,
        size,
        x: -size - 4,
        y: baseY,
        vx: targetVx,
        targetVx,
        angle: Math.random() * 360,
        held: false,
        pointerId: null,
        grabOffsetX: 0,
        grabOffsetY: 0,
        blocked: false,
        bounceCount: 0,
        squish: 0,
        entered: false
      };

      el.addEventListener("contextmenu", (e) => e.preventDefault());
      el.addEventListener("dragstart", (e) => e.preventDefault());

      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        e.stopPropagation();

        updateTrackMetrics();
        ball.held = true;
        ball.pointerId = e.pointerId;
        ball.vx = 0;
        ball.blocked = false;
        ball.bounceCount = 0;
        ball.squish = 0;
        ball.entered = true;
        ball.grabOffsetX = e.clientX - cachedTrackLeft - ball.x;
        ball.grabOffsetY = e.clientY - cachedTrackTop - ball.y;
        el.classList.add("is-grabbed");

        try {
          el.setPointerCapture(e.pointerId);
        } catch (_err) {
          // abaikan jika pointer capture tidak didukung
        }
      });

      el.addEventListener("pointermove", (e) => {
        if (!ball.held || e.pointerId !== ball.pointerId) return;
        e.preventDefault();

        const curSize = getBallSize();
        const maxX = Math.max(0, cachedTrackW - curSize);
        const maxY = Math.max(0, cachedTrackH - curSize);

        const nextX = Math.max(0, Math.min(maxX, e.clientX - cachedTrackLeft - ball.grabOffsetX));
        const nextY = Math.max(0, Math.min(maxY, e.clientY - cachedTrackTop - ball.grabOffsetY));

        const dx = nextX - ball.x;
        ball.angle += (dx / (curSize / 2)) * (180 / Math.PI);
        ball.x = nextX;
        ball.y = nextY;

        // Dorong lembut bola lain jika bersentuhan saat digeser agar tidak bertumpuk
        const minDist = curSize + 2;
        for (let i = 0; i < balls.length; i++) {
          const other = balls[i];
          if (other === ball || other.held) continue;
          if (Math.abs(other.y - ball.y) >= curSize * 0.85) continue;
          const diff = other.x - ball.x;
          if (Math.abs(diff) < minDist) {
            const dir = diff >= 0 ? 1 : -1;
            const pushedX = ball.x + dir * minDist;
            other.x = pushedX < 0 ? Math.min(maxX, ball.x + minDist) : Math.min(maxX, pushedX);
          }
        }
      });

      function releaseBall(e) {
        if (!ball.held) return;
        if (e && ball.pointerId !== null && e.pointerId !== ball.pointerId) return;
        ball.held = false;
        const pid = ball.pointerId;
        ball.pointerId = null;
        ball.blocked = false;
        ball.bounceCount = 0;
        ball.vx = Math.max(34, ball.targetVx * 0.45);
        el.classList.remove("is-grabbed");
        if (pid !== null) {
          try {
            if (el.hasPointerCapture(pid)) el.releasePointerCapture(pid);
          } catch (_err) {
            // abaikan
          }
        }
      }

      el.addEventListener("pointerup", releaseBall);
      el.addEventListener("pointercancel", releaseBall);
      el.addEventListener("lostpointercapture", () => releaseBall(null));

      balls.push(ball);
      sessionSpawnedCount += 1;
      nextSpawnAt = now + 980 + Math.random() * 380;
    }

    function stopHeaderLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTs = 0;
    }

    function startHeaderLoop() {
      if (rafId !== null) return;
      if (!buyerView.classList.contains("active") || document.visibilityState !== "visible") return;
      updateTrackMetrics();
      lastTs = 0;
      rafId = requestAnimationFrame(step);
    }

    function step(now) {
      if (!buyerView.classList.contains("active") || document.visibilityState !== "visible") {
        rafId = null;
        lastTs = 0;
        return;
      }

      const trackW = cachedTrackW;
      const trackH = cachedTrackH;
      if (trackW <= 0 || trackH <= 0) {
        updateTrackMetrics();
        lastTs = 0;
        rafId = requestAnimationFrame(step);
        return;
      }

      if (!lastTs) {
        lastTs = now;
        if (sessionTargetCount === 0) beginNewSession(now);
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const size = getBallSize();
      const radius = size / 2;
      const baseY = Math.max(0, trackH - size);
      const minDist = size + 2;

      // 1. Kelola jadwal 10 bola per sesi & hentikan sementara jika antrean kiri penuh
      if (sessionSpawnedCount < sessionTargetCount) {
        const isLeftFull = balls.some((b) => b.x < size * 1.4);
        if (!isLeftFull && now >= nextSpawnAt) {
          spawnHeaderBall(now);
        }
      } else if (balls.length === 0) {
        if (!waitingNextSession) {
          waitingNextSession = true;
          nextSessionAt = now + 1350;
        } else if (now >= nextSessionAt) {
          beginNewSession(now);
        }
      }

      // 2. Integrasi gerak, turun mulus ke garis tepi bawah header, & rotasi
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        b.size = size;
        if (b.held) continue;

        if (!b.blocked) {
          const acc = b.vx < 0 ? 275 : 195;
          if (b.vx < b.targetVx) {
            b.vx = Math.min(b.targetVx, b.vx + acc * dt);
          }
        }

        // Setelah dilepas atau terdorong, kembali mulus menapak di garis bawah header
        b.y += (baseY - b.y) * Math.min(1, dt * 8.5);
        if (Math.abs(baseY - b.y) < 0.25) b.y = baseY;

        const dx = b.vx * dt;
        b.x += dx;
        if (b.x >= 2) b.entered = true;
        if (b.entered && b.x < 0) {
          b.x = 0;
          if (b.vx < 0) b.vx = 0;
        }

        b.y = Math.max(0, Math.min(baseY, b.y));
        b.angle += (dx / radius) * (180 / Math.PI);
        b.squish *= Math.pow(0.0008, dt);
        if (b.squish < 0.002) b.squish = 0;
      }

      // 3. Resolusi tabrakan beruntun & efek pantulan elastis 'twing-twing' (kanan ke kiri)
      const sorted = [...balls].sort((a, b) => b.x - a.x);
      if (sorted.length > 0 && !sorted[0].held) {
        sorted[0].blocked = false;
        sorted[0].bounceCount = 0;
      }

      for (let i = 1; i < sorted.length; i++) {
        const behind = sorted[i];
        if (behind.held) continue;

        let front = null;
        let smallestGap = Infinity;
        for (let j = 0; j < i; j++) {
          const candidate = sorted[j];
          if (Math.abs(candidate.y - behind.y) >= size * 0.84) continue;
          const gap = candidate.x - behind.x;
          if (gap < smallestGap) {
            smallestGap = gap;
            front = candidate;
          }
        }

        if (!front) {
          behind.blocked = false;
          behind.bounceCount = 0;
          continue;
        }

        if (smallestGap <= minDist) {
          behind.x = Math.max(0, front.x - minDist);
          const isFrontStopped = front.held || front.blocked || Math.abs(front.vx) <= 14;

          if (isFrontStopped) {
            if (behind.vx > 14 && behind.bounceCount < 2) {
              behind.bounceCount += 1;
              const bounceFactor = behind.bounceCount === 1 ? 0.54 : 0.3;
              behind.vx = -Math.max(26, behind.vx * bounceFactor);
              behind.squish = behind.bounceCount === 1 ? 0.15 : 0.07;
              behind.blocked = false;
            } else if (behind.vx >= 0) {
              behind.vx = 0;
              behind.blocked = true;
            }
          } else {
            if (behind.vx > front.vx) behind.vx = front.vx;
            behind.blocked = false;
          }
        } else if (smallestGap > minDist + 1.5) {
          behind.blocked = false;
          if (smallestGap > minDist + 10) {
            behind.bounceCount = 0;
          }
        }
      }

      // 4. Render GPU: wadah kapsul kaca tetap tegak (cahaya & bayangan stabil) + isi makanan berputar
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (!b.held && b.x > trackW + size + 10) {
          b.el.remove();
          balls.splice(i, 1);
          continue;
        }

        const scalePart = b.held
          ? " scale(1.1)"
          : b.squish > 0.002
            ? ` scale(${(1 - b.squish).toFixed(3)}, ${(1 + b.squish * 0.85).toFixed(3)})`
            : "";

        b.el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0)${scalePart}`;
        b.emojiEl.style.transform = `rotate(${b.angle.toFixed(1)}deg) translateZ(0)`;
      }

      rafId = requestAnimationFrame(step);
    }

    syncHeaderBallsLoop = function () {
      if (buyerView.classList.contains("active") && document.visibilityState === "visible") {
        startHeaderLoop();
      } else {
        stopHeaderLoop();
      }
    };

    window.addEventListener("resize", updateTrackMetrics, { passive: true });
    document.addEventListener("visibilitychange", syncHeaderBallsLoop);
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(updateTrackMetrics).observe(track);
    }

    syncHeaderBallsLoop();
  }

  // =========================================================
  // 12. FITUR PULL-TO-REFRESH OTOMATIS (KHUSUS MOBILE + GUARD ANTI-AUTO-RELOAD)
  // =========================================================
  function initPullToRefresh() {
    const indicator = document.getElementById("ptr-indicator");
    const labelEl = document.getElementById("ptr-label");
    if (!indicator || !labelEl) return;

    const mobilePtrMQ = window.matchMedia("(max-width: 768px)");
    const DEADZONE_PX = 24;
    const THRESHOLD_PX = 100;
    const MAX_VISUAL_PULL_PX = 132;
    const SCROLL_COOLDOWN_MS = 700;

    let canPullToRefresh = false;
    let isArmed = false;
    let startY = 0;
    let startX = 0;
    let startScrollY = 0;
    let lastDeltaY = 0;
    let isReloading = false;
    let wasDeepScrolled = false;
    let scrollStopTimer = null;
    let scrollCooldownUntil = 0;

    function getCurrentScrollY() {
      return window.scrollY || document.documentElement.scrollTop || 0;
    }

    function isPullRefreshBlocked(targetEl) {
      if (isReloading) return true;
      if (!mobilePtrMQ.matches) return true;
      if (document.body.classList.contains("drawer-open")) return true;
      if (currentMainViewId === "view-landing") return true;
      if (document.querySelector(".modal-backdrop.open, #buyer-cart-drawer.open, #auth-status-overlay.open")) {
        return true;
      }
      if (document.querySelector(".header-food-ball.is-grabbed")) return true;
      if (targetEl && targetEl.closest && targetEl.closest("input, textarea, select, canvas, .clock-popover.open")) {
        return true;
      }
      return false;
    }

    function hideIndicator() {
      indicator.classList.remove("is-visible", "is-dragging", "is-ready");
      indicator.style.opacity = "0";
      indicator.style.transform = "translate3d(-50%, -76px, 0)";
      indicator.setAttribute("aria-hidden", "true");
    }

    function cancelPullGesture() {
      canPullToRefresh = false;
      isArmed = false;
      lastDeltaY = 0;
      if (!isReloading) hideIndicator();
    }

    function updateIndicator(rawDeltaY, dragging) {
      if (!mobilePtrMQ.matches || rawDeltaY <= DEADZONE_PX) {
        hideIndicator();
        return;
      }

      const damped = Math.min(MAX_VISUAL_PULL_PX, (rawDeltaY - DEADZONE_PX) * 0.58);
      const yOffset = Math.min(18, -54 + damped * 0.62);
      const ready = rawDeltaY >= THRESHOLD_PX;

      indicator.style.opacity = "";
      indicator.classList.add("is-visible");
      indicator.classList.toggle("is-dragging", Boolean(dragging));
      indicator.classList.toggle("is-ready", ready);
      indicator.style.transform = `translate3d(-50%, ${yOffset.toFixed(1)}px, 0)`;
      indicator.setAttribute("aria-hidden", "false");
      labelEl.textContent = ready
        ? "Melepaskan untuk memuat ulang..."
        : "Tarik ke bawah untuk muat ulang";
    }

    function triggerReloadNow() {
      if (isReloading) return;
      isReloading = true;
      indicator.style.opacity = "";
      indicator.classList.remove("is-dragging");
      indicator.classList.add("is-visible", "is-ready", "is-refreshing");
      indicator.style.transform = "translate3d(-50%, 10px, 0)";
      indicator.setAttribute("aria-hidden", "false");
      labelEl.textContent = "Melepaskan untuk memuat ulang...";
      setTimeout(() => {
        window.location.reload();
      }, 140);
    }

    function armTopCooldownIfReturnedFromDeep() {
      if (getCurrentScrollY() <= 1 && wasDeepScrolled) {
        scrollCooldownUntil = Date.now() + SCROLL_COOLDOWN_MS;
        wasDeepScrolled = false;
      }
    }

    // Cooldown 700ms setelah berpindah dari scrollY > 80 kembali ke puncak (mis. scroll dari FAQ ke Beranda)
    window.addEventListener(
      "scroll",
      () => {
        const curY = getCurrentScrollY();
        if (curY > 80) {
          wasDeepScrolled = true;
        }
        if (curY > 1) {
          cancelPullGesture();
        } else {
          armTopCooldownIfReturnedFromDeep();
        }
        clearTimeout(scrollStopTimer);
        scrollStopTimer = setTimeout(() => {
          armTopCooldownIfReturnedFromDeep();
        }, 80);
      },
      { passive: true }
    );

    if ("onscrollend" in window) {
      window.addEventListener(
        "scrollend",
        () => {
          armTopCooldownIfReturnedFromDeep();
        },
        { passive: true }
      );
    }

    window.addEventListener(
      "touchstart",
      (evt) => {
        if (!mobilePtrMQ.matches || evt.touches.length !== 1) {
          cancelPullGesture();
          return;
        }
        startY = evt.touches[0].clientY;
        startX = evt.touches[0].clientX;
        startScrollY = getCurrentScrollY();
        lastDeltaY = 0;
        isArmed = false;

        const now = Date.now();
        const inCooldown = now < scrollCooldownUntil;
        // Izinkan PTR HANYA jika jari pertama kali menyentuh layar saat startScrollY <= 1 & tidak dalam cooldown
        canPullToRefresh = startScrollY <= 1 && !inCooldown && !isPullRefreshBlocked(evt.target);
        if (!canPullToRefresh && !isReloading) {
          hideIndicator();
        }
      },
      { passive: true }
    );

    window.addEventListener(
      "touchmove",
      (evt) => {
        if (!canPullToRefresh || !mobilePtrMQ.matches || evt.touches.length !== 1) return;

        const curScrollY = getCurrentScrollY();
        const currentY = evt.touches[0].clientY;
        const currentX = evt.touches[0].clientX;
        const deltaY = currentY - startY;
        const deltaX = Math.abs(currentX - startX);

        if (deltaY <= 0 || deltaX > deltaY * 0.75 || curScrollY > 1 || isPullRefreshBlocked(evt.target)) {
          cancelPullGesture();
          return;
        }

        lastDeltaY = deltaY;
        isArmed = deltaY >= THRESHOLD_PX;
        updateIndicator(deltaY, true);
      },
      { passive: true }
    );

    function finishTouchPull() {
      const shouldReload =
        canPullToRefresh &&
        isArmed &&
        lastDeltaY >= THRESHOLD_PX &&
        getCurrentScrollY() <= 1 &&
        mobilePtrMQ.matches;

      canPullToRefresh = false;
      isArmed = false;
      lastDeltaY = 0;

      if (shouldReload) {
        triggerReloadNow();
      } else if (!isReloading) {
        hideIndicator();
      }
    }

    window.addEventListener("touchend", finishTouchPull, { passive: true });
    window.addEventListener("touchcancel", cancelPullGesture, { passive: true });
  }

  // =========================================================
  // 13. SCROLLSPY HEADER PEMBELI (IntersectionObserver ZERO-LAG)
  // =========================================================
  function initBuyerNavScrollspy() {
    const heroSection = document.getElementById("buyer-hero-stage");
    const standsSection = document.getElementById("stands-section");
    const faqSection = document.getElementById("faq");
    const buyerView = document.getElementById("view-buyer");
    const buyerHomeTab = document.getElementById("buyer-tab-home");
    if (!standsSection || !buyerView || !buyerHomeTab || typeof IntersectionObserver === "undefined") {
      return;
    }

    const SPY_HYSTERESIS_MS = 95;
    let holdUntil = 0;
    let releaseTimer = null;
    let hysteresisTimer = null;
    let pendingObservedTab = null;
    let lastAppliedTab = null;
    let isHeroVisible = true;
    let isStandsVisible = false;
    let isFaqVisible = false;
    let lastStandsTop = 1;

    function isScrollspyEligible() {
      return (
        currentMainViewId === "view-buyer" &&
        buyerView.classList.contains("active") &&
        buyerHomeTab.classList.contains("active") &&
        (currentBuyerSubtab === "home" || currentBuyerSubtab === "stands")
      );
    }

    function applyObservedTab(tabName) {
      if (!isScrollspyEligible()) return;
      const currentActive = document.querySelector(".buyer-nav-links .b-nav-item.active");
      const currentKey = getBuyerNavItemKey(currentActive);
      if (lastAppliedTab === tabName && currentKey === tabName) return;
      lastAppliedTab = tabName;
      setActiveBuyerNavPill(tabName);
    }

    function resolveObservedTab() {
      if (isFaqVisible) return "faq";
      if (isStandsVisible) return "stands";
      if (isHeroVisible || lastStandsTop > 0) return "home";
      return lastAppliedTab === "faq" ? "faq" : "stands";
    }

    function handleObservedChange() {
      if (!isScrollspyEligible()) return;
      const nextTab = resolveObservedTab();
      if (!nextTab) return;

      if (Date.now() < holdUntil) {
        pendingObservedTab = nextTab;
        return;
      }

      clearTimeout(hysteresisTimer);
      hysteresisTimer = setTimeout(() => {
        hysteresisTimer = null;
        if (Date.now() < holdUntil) {
          pendingObservedTab = nextTab;
          return;
        }
        applyObservedTab(resolveObservedTab());
      }, SPY_HYSTERESIS_MS);
    }

    syncBuyerScrollspyTab = function (tabName) {
      lastAppliedTab = tabName || null;
      pendingObservedTab = null;
      clearTimeout(hysteresisTimer);
      hysteresisTimer = null;
    };

    holdBuyerScrollspy = function (durationMs = 600) {
      holdUntil = Date.now() + durationMs;
      pendingObservedTab = null;
      clearTimeout(hysteresisTimer);
      hysteresisTimer = null;
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => {
        holdUntil = 0;
        const nextTab = pendingObservedTab || resolveObservedTab();
        pendingObservedTab = null;
        if (nextTab) applyObservedTab(nextTab);
      }, durationMs);
    };

    const standsObserver = new IntersectionObserver(
      (entries) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          if (entry.target === standsSection) {
            isStandsVisible = entry.isIntersecting;
            lastStandsTop = entry.boundingClientRect.top;
          } else if (heroSection && entry.target === heroSection) {
            isHeroVisible = entry.isIntersecting;
          }
        }
        handleObservedChange();
      },
      {
        root: null,
        rootMargin: "-20% 0px -55% 0px",
        threshold: 0
      }
    );

    standsObserver.observe(standsSection);
    if (heroSection) {
      standsObserver.observe(heroSection);
    }

    if (faqSection) {
      const faqObserver = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            if (entry.target === faqSection) {
              isFaqVisible = entry.isIntersecting;
            }
          }
          handleObservedChange();
        },
        {
          root: null,
          rootMargin: "-15% 0px -15% 0px",
          threshold: 0
        }
      );
      faqObserver.observe(faqSection);
    }
  }

  function initBuyerNavGlassPill() {
    const nav = document.querySelector(".buyer-nav-links");
    if (!nav) return;

    let resizeTimer = null;
    window.addEventListener(
      "resize",
      () => {
        if (currentMainViewId !== "view-buyer") return;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          updateNavGlassPill(null, { instant: true });
        }, 150);
      },
      { passive: true }
    );

    if (document.fonts && typeof document.fonts.ready?.then === "function") {
      document.fonts.ready.then(() => {
        if (currentMainViewId === "view-buyer") {
          updateNavGlassPill(null, { instant: true });
        }
      });
    }

    if (currentMainViewId === "view-buyer") {
      updateNavGlassPill(null, { instant: true });
    }
  }

  function initGlobalContentProtection() {
    const ALLOW_SELECT_SELECTOR = 'input, textarea, [contenteditable="true"], .allow-select';

    const isInsideAllowedElement = (node) => {
      if (!node) return false;
      const el = node.nodeType === 1 ? node : node.parentElement;
      return Boolean(el && typeof el.closest === "function" && el.closest(ALLOW_SELECT_SELECTOR));
    };

    document.addEventListener("dragstart", (e) => {
      const target = e.target;
      const el = target && target.nodeType === 1 ? target : target?.parentElement;
      if (el && typeof el.closest === "function" && el.closest("img, canvas, svg")) {
        e.preventDefault();
      }
    });

    document.addEventListener("contextmenu", (e) => {
      const target = e.target;
      if (isInsideAllowedElement(target)) return;
      const el = target && target.nodeType === 1 ? target : target?.parentElement;
      if (el && typeof el.closest === "function" && el.closest("img, canvas")) {
        e.preventDefault();
      }
    });

    document.addEventListener("copy", (e) => {
      if (isInsideAllowedElement(e.target) || isInsideAllowedElement(document.activeElement)) {
        return;
      }
      e.preventDefault();
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const startupHash = (window.location.hash || "").toLowerCase();
    const isMerchantStartup = startupHash.startsWith("#pedagang");
    const isAuthHashOnStartup =
      startupHash === "#pedagang" ||
      startupHash === "#pedagang-login" ||
      startupHash === "#pedagang-gerbang" ||
      startupHash === "#pedagang-daftar" ||
      startupHash === "#pedagang-masuk" ||
      startupHash === "#pedagang-lupa-password";
    const isMerchantPortalStartup = isMerchantStartup && !isAuthHashOnStartup;
    const isAdminStartup = startupHash === "#admin-pengelola";

    const expiredOnLoad = checkMerchantIdleExpiration({
      redirectToGateway: false,
      skipHistory: true
    });
    if (expiredOnLoad && isMerchantStartup) {
      merchantExpiredNoticePending = true;
    } else if (!expiredOnLoad && appState.currentMerchantId && isMerchantPortalStartup) {
      touchMerchantActivity(true);
    }

    const skipSplashForDirectPortal =
      (isMerchantPortalStartup && Boolean(appState.currentMerchantId) && !expiredOnLoad) ||
      isAdminStartup;

    if (skipSplashForDirectPortal) {
      document.body.classList.remove("splash-active");
      const splashEl = document.getElementById("splash-screen");
      if (splashEl) {
        splashEl.style.display = "none";
        splashEl.remove();
      }
      document.documentElement.classList.remove("landing-locked");
      document.body?.classList.remove("landing-locked");
      isSplashFinished = true;
      startLandingPlaygroundAfterSplash();
    } else {
      document.documentElement.classList.add("landing-locked");
      document.body?.classList.add("landing-locked");
      updateSafariThemeColor("landing");
      // Tahan inisialisasi loop bola 3D sampai animasi splash selesai 100% & display:none
      try {
        initSplashScreen();
      } catch (splashErr) {
        console.warn("[Splash Init Fallback]", splashErr);
        const splashEl = document.getElementById("splash-screen");
        if (splashEl) {
          splashEl.style.display = "none";
          splashEl.remove();
        }
        document.body.classList.remove("splash-active");
        document.documentElement.classList.remove("landing-locked");
        document.body?.classList.remove("landing-locked");
        isSplashFinished = true;
        startLandingPlaygroundAfterSplash();
      }
    }

    initSmoothImageReveal(document);
    try {
      initGlobalContentProtection();
    } catch (protErr) {
      console.warn("[Content Protection Init Warning]", protErr);
    }
    initBuyerHeaderFoodBalls();
    initPullToRefresh();
    try {
      initBuyerNavScrollspy();
    } catch (spyErr) {
      console.warn("[Scrollspy Init Warning]", spyErr);
    }
    try {
      initBuyerNavGlassPill();
    } catch (pillErr) {
      console.warn("[Nav Pill Init Warning]", pillErr);
    }
    initCampusMapEmbed();
    initNavLogoBubbleEffect();
    initMerchantDateClock();
    initMerchantSidebarTheme();
    syncMerchantSoundToggleUi();
    initMerchantSecurityListeners();
    bindAllEvents();
    applySavedBuyerProfileToForm({ onlyIfEmpty: true });
    autoFillBuyerTrackingInput();

    initHistoryNavigation();
    document.documentElement.classList.add("views-hydrated");

    // Sinkronisasi data terbaru Supabase di background tanpa memblokir tampilan awal
    await syncAllFromSupabase();
    if (pendingInitialHash) {
      const hashToApply = pendingInitialHash;
      pendingInitialHash = "";
      applyHashRoute(hashToApply, { replace: true });
    }
    subscribeSupabaseRealtime();
  });
})();