/* Logica interfeței web de telemetrie feroviară */

const ICONS = {
  clock: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  route: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>`,
  cloudSun: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/></svg>`,
  thermometer: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/></svg>`,
  rain: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/></svg>`,
  wind: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`,
  snow: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/></svg>`,
  eye: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  sliders: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="21" y1="4" x2="14" y2="4"/><line x1="10" y1="4" x2="3" y2="4"/><line x1="21" y1="12" x2="12" y2="12"/><line x1="8" y1="12" x2="3" y2="12"/><line x1="21" y1="20" x2="16" y2="20"/><line x1="12" y1="20" x2="3" y2="20"/><line x1="14" y1="2" x2="14" y2="6"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="16" y1="18" x2="16" y2="22"/></svg>`,
  bell: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  bellLg: `<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  inboxLg: `<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`,
  searchLg: `<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
  starFilled: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  starEmpty: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  alert: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  chat: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  trend: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
  mapPin: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`,
  shield: `<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
  kpiDatabase: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/></svg>`,
  kpiTarget: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>`,
  kpiAccuracy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
  kpiStar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  globe: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`,
  cpu: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>`,
  layers: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
};

const RO_MONTHS_SHORT = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sep.", "oct.", "nov.", "dec."];

const SCENARIO_LABELS = {
  normal: "Vreme live / normală",
  ploaie_torentiala: "Ploaie torențială",
  viscol_iarna: "Viscol și ninsoare",
  canicula: "Caniculă extremă (>35°C)",
};

const MECHANISM_LABELS = {
  adapter_layer: "Strat Adapter",
  retry_with_backoff: "Retry cu backoff",
  timeout_guard: "Protecție Timeout",
  sqlite_local_cache: "Cache local SQLite",
};

const PROFILE_LABELS = {
  student: "Student",
  navetist: "Navetist",
  turist: "Turist",
  calator_ocazional: "Călător ocazional",
  operator: "Operator / Profesor",
};

function fmt2(val) {
  const num = Number(val);
  return Number.isFinite(num) ? num.toFixed(2) : "—";
}

function fmt1(val) {
  const num = Number(val);
  return Number.isFinite(num) ? num.toFixed(1) : "—";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatProfileLabel(profile) {
  if (!profile) return "Utilizator";
  const key = String(profile).trim().toLowerCase();
  if (PROFILE_LABELS[key]) return PROFILE_LABELS[key];
  return key.replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase());
}

function formatMechanismLabel(mech) {
  if (!mech) return "";
  return MECHANISM_LABELS[mech] || String(mech).replace(/_/g, " ");
}

function renderStarsSvg(rating, max = 5) {
  const count = Math.max(0, Math.min(max, Math.round(Number(rating) || 0)));
  let html = `<span class="stars-readonly" aria-label="${count} din ${max} stele">`;
  for (let i = 1; i <= max; i++) {
    html += i <= count
      ? `<span class="star-filled">${ICONS.starFilled}</span>`
      : `<span class="star-empty">${ICONS.starEmpty}</span>`;
  }
  html += `</span>`;
  return html;
}

function renderEmptyState(iconSvg, title, description) {
  return `
    <div class="empty-state-compact">
      <div class="empty-circle" aria-hidden="true">${iconSvg}</div>
      <strong>${title}</strong>
      <p>${description}</p>
    </div>
  `;
}

function formatDateRo(isoDate) {
  if (!isoDate) return "";
  const parts = String(isoDate).split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  return `${day} ${RO_MONTHS_SHORT[monthIdx] || parts[1]} ${year}`;
}

function formatDuration(depTime, arrTime) {
  if (!depTime || !arrTime) return "";
  const [dh, dm] = depTime.split(":").map(Number);
  const [ah, am] = arrTime.split(":").map(Number);
  if ([dh, dm, ah, am].some(Number.isNaN)) return "";
  let mins = ah * 60 + am - (dh * 60 + dm);
  if (mins <= 0) mins += 24 * 60;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

const state = {
  health: null,
  stations: [],
  trains: [],
  selectedTrain: null,
  operatorLoaded: false,
  operatorData: null,
  paretoMode: "route",
  liveApiLoaded: false,
  alertScenario: "normal",
};

function showToast(message) {
  const box = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

async function apiGet(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error((await res.json()).detail || "Eroare API");
  return res.json();
}

async function apiPost(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json()).detail || "Eroare API");
  return res.json();
}

async function apiDelete(url) {
  const res = await fetch(url, { method: "DELETE" });
  if (!res.ok) throw new Error((await res.json()).detail || "Eroare API");
  return res.json();
}

// Navigare între tab-uri
function activateTab(target) {
  document.querySelectorAll(".tab-btn").forEach(b => {
    const isTarget = b.dataset.tab === target;
    b.classList.toggle("active", isTarget);
    b.setAttribute("aria-selected", isTarget ? "true" : "false");
  });
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  const panel = document.getElementById(`tab-${target}`);
  if (panel) panel.classList.add("active");

  if (target === "operators" && !state.operatorLoaded) loadOperatorDashboard();
  if (target === "liveapi" && !state.liveApiLoaded) runLiveApiValidation(false);
  if (target === "alerts") loadAlertsData();
  if (target === "feedback") loadFeedbackSummary();
}

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => activateTab(btn.dataset.tab));
});

// Inițializare aplicație
async function initApp() {
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById("travelDateInput").value = today;
  initStarRatings();

  try {
    const [health, stData] = await Promise.all([apiGet("/api/health"), apiGet("/api/stations")]);
    state.health = health;
    const maeTxt = health.ml_mae_minutes != null ? fmt2(health.ml_mae_minutes) : "—";
    const accTxt = health.ml_accuracy_pct != null ? fmt1(health.ml_accuracy_pct) : "—";
    const tripsTxt = health.database_clean_trips != null ? health.database_clean_trips.toLocaleString("ro-RO") : "—";

    const badgesEl = document.getElementById("headerBadges");
    badgesEl.innerHTML = `
      <button type="button" class="hero-glass-seg pill-btn" title="Deschide Analiză &amp; Operatori">
        <span class="hgs-val mono">${maeTxt}<small>m</small></span>
        <span class="hgs-label">MAE ML</span>
      </button>
      <span class="hero-glass-sep" aria-hidden="true"></span>
      <button type="button" class="hero-glass-seg pill-btn" title="Deschide Analiză &amp; Operatori">
        <span class="hgs-val mono">${accTxt}<small>%</small></span>
        <span class="hgs-label">Acuratețe</span>
      </button>
      <span class="hero-glass-sep" aria-hidden="true"></span>
      <button type="button" class="hero-glass-seg pill-btn" title="Deschide Analiză &amp; Operatori">
        <span class="hgs-val mono">${tripsTxt}</span>
        <span class="hgs-label">Curse BD</span>
      </button>
    `;
    badgesEl.querySelectorAll(".pill-btn").forEach(el => {
      el.addEventListener("click", () => activateTab("operators"));
    });

    const sbMetrics = document.getElementById("sidebarMetricsSummary");
    if (sbMetrics) {
      sbMetrics.innerHTML = `
        <button type="button" class="sys-metric-cell sys-metric-btn" title="Vezi analiza ML">
          <span class="sys-metric-k">MAE</span>
          <span class="sys-metric-v mono">${maeTxt}m</span>
        </button>
        <button type="button" class="sys-metric-cell sys-metric-btn" title="Vezi analiza ML">
          <span class="sys-metric-k">ACC ±5m</span>
          <span class="sys-metric-v mono">${accTxt}%</span>
        </button>
      `;
      sbMetrics.querySelectorAll(".sys-metric-btn").forEach(el => {
        el.addEventListener("click", () => activateTab("operators"));
      });
    }

    state.stations = stData.stations;
    const origSel = document.getElementById("originSelect");
    const destSel = document.getElementById("destSelect");
    const apiStSel = document.getElementById("apiStationSelect");
    state.stations.forEach(s => {
      origSel.add(new Option(`${s.name} (${s.code})`, s.code));
      destSel.add(new Option(`${s.name} (${s.code})`, s.code));
      apiStSel.add(new Option(`${s.name} (${s.code})`, s.code));
    });
    apiStSel.value = "BUC";

    await loadTrains();
    await loadAlertsData();
  } catch (err) {
    showToast("Eroare la inițializare: " + err.message);
  }
}

function syncQuickRouteActiveState() {
  const origin = document.getElementById("originSelect").value;
  const dest = document.getElementById("destSelect").value;
  const trainType = document.getElementById("trainTypeSelect").value;
  const q = document.getElementById("searchInput").value.trim();
  const isAllUnfiltered = !origin && !dest && !trainType && !q;

  document.querySelectorAll("[data-hero-origin]").forEach(btn => {
    const isAllChip = !btn.dataset.heroOrigin && !btn.dataset.heroDest;
    const match = isAllChip
      ? isAllUnfiltered
      : btn.dataset.heroOrigin === origin && btn.dataset.heroDest === dest && !trainType && !q;
    btn.classList.toggle("active", match);
  });
  document.querySelectorAll("[data-quick-route-origin]").forEach(btn => {
    const match =
      btn.dataset.quickRouteOrigin === origin &&
      btn.dataset.quickRouteDest === dest &&
      !trainType &&
      !q;
    btn.classList.toggle("active", match);
  });
}

function applyQuickRoute(origin, dest, switchTab = false) {
  if (switchTab) activateTab("passengers");
  document.getElementById("originSelect").value = origin || "";
  document.getElementById("destSelect").value = dest || "";
  document.getElementById("trainTypeSelect").value = "";
  document.getElementById("searchInput").value = "";
  state.selectedTrain = null;
  syncQuickRouteActiveState();
  loadTrains();
}

function updateResetFiltersVisibility() {
  const hasActive = Boolean(
    document.getElementById("originSelect").value ||
    document.getElementById("destSelect").value ||
    document.getElementById("trainTypeSelect").value ||
    document.getElementById("searchInput").value.trim()
  );
  document.getElementById("btnResetFilters").classList.toggle("hidden", !hasActive);
  syncQuickRouteActiveState();
}

// TAB 1: Pasageri – listă trenuri și panou telemetrie tip Boarding Pass
async function loadTrains() {
  updateResetFiltersVisibility();
  const params = new URLSearchParams();
  const origin = document.getElementById("originSelect").value;
  const dest = document.getElementById("destSelect").value;
  const ttype = document.getElementById("trainTypeSelect").value;
  const q = document.getElementById("searchInput").value.trim();
  if (origin) params.set("origin", origin);
  if (dest) params.set("destination", dest);
  if (ttype) params.set("train_type", ttype);
  if (q) params.set("q", q);

  const listEl = document.getElementById("trainsList");
  listEl.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Se încarcă trenurile...</span></div>`;

  try {
    const data = await apiGet(`/api/trains?${params.toString()}`);
    state.trains = data.trains;
    document.getElementById("trainCount").textContent = data.count;

    const alertSel = document.getElementById("alertTrainSelect");
    if (alertSel.options.length === 0 && data.trains.length) {
      data.trains.forEach(t => {
        alertSel.add(new Option(`${t.train_number} (${t.origin_name} → ${t.destination_name}, ${t.departure_time})`, t.train_number));
      });
    }

    if (!data.trains.length) {
      listEl.innerHTML = renderEmptyState(
        ICONS.searchLg,
        "Niciun tren găsit",
        "Modifică filtrele de gară, rang sau termenul căutat pentru a vedea rutele disponibile."
      );
      return;
    }

    listEl.innerHTML = data.trains
      .map(t => {
        const dur = formatDuration(t.departure_time, t.arrival_time);
        return `
        <div class="train-item ${state.selectedTrain === t.train_number ? "selected" : ""}" data-train="${escapeHtml(t.train_number)}">
          <div class="train-row-top">
            <span class="train-num mono">${escapeHtml(t.train_number)}</span>
            <span class="train-badge ${escapeHtml(t.train_type)}">${escapeHtml(t.train_type)} • ${escapeHtml(t.operator)}</span>
          </div>
          <div class="train-route">
            <span>${escapeHtml(t.origin_name)}</span>
            <span class="route-arrow" aria-hidden="true">&rarr;</span>
            <span>${escapeHtml(t.destination_name)}</span>
          </div>
          <div class="train-meta">
            <span class="train-schedule mono">
              ${ICONS.clock}
              <span class="time-strong">${escapeHtml(t.departure_time)} &rarr; ${escapeHtml(t.arrival_time)}</span>
              ${dur ? `<span class="duration-tag">${dur}</span>` : ""}
            </span>
            <span class="meta-inline mono">${ICONS.route} ${t.distance_km} km • ${t.stops_count} opriri</span>
          </div>
        </div>
      `;
      })
      .join("");

    listEl.querySelectorAll(".train-item").forEach(el => {
      el.addEventListener("click", () => selectTrain(el.dataset.train));
    });

    const selectedStillVisible = data.trains.some(t => t.train_number === state.selectedTrain);
    if (!selectedStillVisible && data.trains.length) {
      selectTrain(data.trains[0].train_number);
    }
  } catch (err) {
    listEl.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

async function selectTrain(trainNumber) {
  state.selectedTrain = trainNumber;
  document.querySelectorAll(".train-item").forEach(el => {
    el.classList.toggle("selected", el.dataset.train === trainNumber);
  });

  const panel = document.getElementById("predictionPanel");
  panel.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Se calculează telemetria ML și datele meteo...</span></div>`;

  const dt = document.getElementById("travelDateInput").value;
  const scenario = document.getElementById("scenarioSelect").value;
  try {
    const res = await apiGet(
      `/api/predict?train_number=${encodeURIComponent(trainNumber)}&date=${encodeURIComponent(dt)}&scenario=${encodeURIComponent(scenario)}`
    );
    const t = res.train;
    const p = res.prediction;
    const w = res.weather;

    const scenarioBanner = scenario !== "normal"
      ? `<div class="scenario-alert">${ICONS.alert}<span>Scenariu simulat activ: ${SCENARIO_LABELS[scenario] || scenario}</span></div>`
      : "";

    const sevCode = p.severity.code || "on_time";
    const dateLabel = formatDateRo(res.travel_date);
    const gaugeSvg = renderCircularGaugeSvg(p.probability_delay_gt5_pct, sevCode);

    panel.innerHTML = `
      ${scenarioBanner}
      <div class="boarding-pass-hero bp-sev-${sevCode}">
        <div class="bp-left">
          <div class="bp-meta-strip">
            <span class="bp-train-code mono">${escapeHtml(t.train_number)}</span>
            <span class="bp-operator">${escapeHtml(t.operator)}</span>
            <span class="bp-sep">•</span>
            <span class="bp-date mono">${dateLabel}</span>
          </div>

          <div class="bp-route-codes">
            <div class="bp-station-col">
              <span class="bp-code mono">${escapeHtml(t.origin_code)}</span>
              <span class="bp-city">${escapeHtml(t.origin_name)}</span>
            </div>
            <div class="bp-corridor-line" aria-hidden="true">
              <span class="bp-dot-start"></span>
              <span class="bp-track"></span>
              <span class="bp-stops-pill mono">${t.stops_count} opriri • ${Math.round(Number(t.distance_km) || 0)} km</span>
              <span class="bp-track"></span>
              <span class="bp-dot-end"></span>
            </div>
            <div class="bp-station-col bp-station-right">
              <span class="bp-code mono">${escapeHtml(t.destination_code)}</span>
              <span class="bp-city">${escapeHtml(t.destination_name)}</span>
            </div>
          </div>

          <div class="bp-times-strip mono">
            <span>PLECARE <strong>${escapeHtml(t.departure_time)}</strong></span>
            <span class="bp-sep">|</span>
            <span>PROGRAMAT <strong>${escapeHtml(t.scheduled_arrival)}</strong></span>
            <span class="bp-sep">&rarr;</span>
            <span class="bp-est-time">ESTIMAT <strong>${escapeHtml(t.estimated_arrival)}</strong></span>
          </div>
        </div>

        <div class="bp-right">
          <div class="bp-delay-readout">
            <span class="bp-delay-caption">ÎNTÂRZIERE ESTIMATĂ</span>
            <span class="pred-delay-big mono">+${p.delay_minutes} min</span>
            <span class="bp-sev-pill bp-pill-${sevCode}">${escapeHtml(p.severity.label)}</span>
          </div>
          <div class="bp-gauge-wrap">
            ${gaugeSvg}
          </div>
        </div>
      </div>

      <div class="bp-perforation" aria-hidden="true"></div>

      <div class="pred-bento-grid">
        <div class="bento-corridor-card">
          <div class="bento-dark-head">
            <span class="mono bento-dark-label">${ICONS.mapPin} CORIDOR ACTIV</span>
            <span class="mono bento-dark-tag">${escapeHtml(t.origin_code)} &rarr; ${escapeHtml(t.destination_code)}</span>
          </div>
          <div id="routeCorridorMap" class="mini-corridor-stage"></div>
          <div class="bento-telemetry-strip">
            <div class="bt-cell">
              <span class="bt-k">Interval (±MAE)</span>
              <span class="bt-v mono">${p.confidence_interval_min[0]}–${p.confidence_interval_min[1]}m</span>
            </div>
            <div class="bt-cell">
              <span class="bt-k">Model ML</span>
              <span class="bt-v mono">${escapeHtml(p.model_used)}</span>
            </div>
            <div class="bt-cell">
              <span class="bt-k">Distanță</span>
              <span class="bt-v mono">${Math.round(Number(t.distance_km) || 0)} km</span>
            </div>
          </div>
        </div>

        <div class="bento-right-stack">
          <div class="weather-box">
            <div class="weather-header">
              <span class="section-label">${ICONS.cloudSun} Meteo plecare (${escapeHtml(t.origin_name)})</span>
              <div class="weather-header-meta">
                <span class="pill pill-light-info">${escapeHtml(w.condition_label)}</span>
                <span class="small muted mono">${escapeHtml(w.source)}</span>
              </div>
            </div>
            <div class="weather-metrics-grid">
              <div class="weather-chip">
                <span class="weather-chip-label">${ICONS.thermometer} Temp</span>
                <span class="weather-chip-val mono">${w.temperature_c}°C</span>
              </div>
              <div class="weather-chip">
                <span class="weather-chip-label">${ICONS.rain} Ploaie</span>
                <span class="weather-chip-val mono">${w.precipitation_mm} mm</span>
              </div>
              <div class="weather-chip">
                <span class="weather-chip-label">${ICONS.wind} Vânt</span>
                <span class="weather-chip-val mono">${w.wind_speed_kmh} km/h</span>
              </div>
              <div class="weather-chip">
                <span class="weather-chip-label">${ICONS.snow} Zăpadă</span>
                <span class="weather-chip-val mono">${w.snow_cm} cm</span>
              </div>
              <div class="weather-chip">
                <span class="weather-chip-label">${ICONS.eye} Vizib.</span>
                <span class="weather-chip-val mono">${w.visibility_km} km</span>
              </div>
            </div>
          </div>

          <div class="history-box">
            <div class="history-header">
              <span class="section-label">${ICONS.trend} Ultimele 7 curse în BD</span>
              <span class="small muted">Istoric recent</span>
            </div>
            <div id="recentHistoryChart" class="history-chart-wrap"></div>
          </div>
        </div>
      </div>

      <div class="factors-section">
        <span class="section-label">${ICONS.sliders} Factori explicabili ai predicției</span>
        <div class="factors-list factors-grid">
          ${res.contributing_factors
            .map(f => {
              const dir = f.direction || "neutral";
              const highCls = dir === "increase" && /ridicat/i.test(f.impact || "") ? " high-impact" : "";
              return `<div class="factor-item dir-${dir}${highCls}">
                <div class="factor-body">
                  <div class="factor-title">${escapeHtml(f.factor)}</div>
                  <div class="factor-detail">${escapeHtml(f.detail)}</div>
                </div>
                <span class="factor-tag mono">${escapeHtml(f.impact)}</span>
              </div>`;
            })
            .join("")}
        </div>
      </div>

      <div class="action-row">
        <button class="btn btn-primary" id="btnQuickAlert" type="button">
          ${ICONS.bell}
          <span>Setează alertă pentru ${escapeHtml(t.train_number)}</span>
        </button>
        <button class="btn btn-secondary" id="btnAskAssistant" type="button">
          ${ICONS.chat}
          <span>Întreabă asistentul despre ${escapeHtml(t.train_number)}</span>
        </button>
      </div>
    `;

    renderRouteCorridorMap("routeCorridorMap", state.stations, t, sevCode);
    renderRecentHistoryChart("recentHistoryChart", res.recent_history || []);

    document.getElementById("btnQuickAlert").addEventListener("click", async () => {
      try {
        await apiPost("/api/alerts/subscriptions", {
          train_number: t.train_number,
          threshold_minutes: Math.max(5, Math.floor(p.delay_minutes)),
        });
        showToast(`Alertă activată pentru ${t.train_number}.`);
        loadAlertsData();
      } catch (err) {
        showToast(err.message);
      }
    });

    document.getElementById("btnAskAssistant").addEventListener("click", () => {
      if (typeof window.askRailAssistant === "function") {
        window.askRailAssistant(`Cât întârzie ${t.train_number}?`);
      }
    });
  } catch (err) {
    panel.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

document.getElementById("btnSearchTrains").addEventListener("click", loadTrains);
document.getElementById("btnSwapStations").addEventListener("click", () => {
  const origSel = document.getElementById("originSelect");
  const destSel = document.getElementById("destSelect");
  const tmp = origSel.value;
  origSel.value = destSel.value;
  destSel.value = tmp;
  loadTrains();
});
document.getElementById("btnResetFilters").addEventListener("click", () => {
  document.getElementById("originSelect").value = "";
  document.getElementById("destSelect").value = "";
  document.getElementById("trainTypeSelect").value = "";
  document.getElementById("searchInput").value = "";
  loadTrains();
});
document.getElementById("originSelect").addEventListener("change", loadTrains);
document.getElementById("destSelect").addEventListener("change", loadTrains);
document.getElementById("trainTypeSelect").addEventListener("change", loadTrains);
document.getElementById("searchInput").addEventListener("input", updateResetFiltersVisibility);
document.getElementById("scenarioSelect").addEventListener("change", () => {
  const val = document.getElementById("scenarioSelect").value;
  if (val !== "normal") showToast(`Scenariu activat: ${SCENARIO_LABELS[val] || val}`);
  if (state.selectedTrain) selectTrain(state.selectedTrain);
});
document.getElementById("travelDateInput").addEventListener("change", () => {
  if (state.selectedTrain) selectTrain(state.selectedTrain);
});
document.getElementById("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") loadTrains();
});

document.querySelectorAll("[data-hero-origin]").forEach(btn => {
  btn.addEventListener("click", () => {
    applyQuickRoute(btn.dataset.heroOrigin, btn.dataset.heroDest, false);
  });
});

document.querySelectorAll("[data-quick-route-origin]").forEach(btn => {
  btn.addEventListener("click", () => {
    applyQuickRoute(btn.dataset.quickRouteOrigin, btn.dataset.quickRouteDest, true);
  });
});

// TAB 2: Analiză și Operatori (Bento Dashboard + Hartă Rețea România)
function renderActivePareto() {
  if (!state.operatorData) return;
  const ml = state.operatorData.ml_evaluation;
  const items = state.paretoMode === "hour" ? ml.pareto_by_hour : ml.pareto_by_route;
  renderParetoChart("paretoChart", items);
}

document.querySelectorAll("[data-pareto-mode]").forEach(btn => {
  btn.addEventListener("click", () => {
    state.paretoMode = btn.dataset.paretoMode;
    document.querySelectorAll("[data-pareto-mode]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    renderActivePareto();
  });
});

async function loadOperatorDashboard() {
  state.operatorLoaded = true;
  const kpiBox = document.getElementById("operatorKpis");
  kpiBox.innerHTML = `<div class="card" style="grid-column:1/-1"><div class="loading-state"><div class="spinner"></div><span>Se încarcă analiza operațională...</span></div></div>`;

  try {
    const data = await apiGet("/api/analytics/operator");
    state.operatorData = data;
    const ml = data.ml_evaluation;
    const fm = ml.final_test_metrics;
    const etl = data.etl_audit;
    const fb = data.feedback_summary;

    const finalMaeFormatted = fmt2(fm.mae_minutes);
    const selectedBench = (ml.model_benchmarks || []).find(b => b.model_name === ml.selected_model);
    const benchDiffers =
      selectedBench && fmt2(selectedBench.test.mae_minutes) !== finalMaeFormatted;

    kpiBox.innerHTML = `
      <div class="kpi-card kpi-accent-indigo">
        <div class="kpi-top">
          <div class="kpi-label">Bază de date istorică</div>
          <div class="kpi-icon-badge kpi-icon-indigo" aria-hidden="true">${ICONS.kpiDatabase}</div>
        </div>
        <div class="kpi-val mono">${(etl.clean_records_loaded || data.historical_stats.total_clean_trips).toLocaleString("ro-RO")}</div>
        <div class="kpi-sub">Curse curate • ${etl.duplicates_removed || 0} duplicate eliminate</div>
      </div>

      <div class="kpi-card kpi-card-dark kpi-accent-emerald">
        <div class="kpi-top">
          <div class="kpi-label">Eroare medie (Test MAE)</div>
          <div class="kpi-icon-badge kpi-icon-emerald-dark" aria-hidden="true">${ICONS.kpiTarget}</div>
        </div>
        <div class="kpi-val mono">${finalMaeFormatted} min</div>
        <div class="kpi-sub">Prag &lt; 5.0 min • R² = <span class="mono">${fmt2(fm.r2_score)}</span></div>
      </div>

      <div class="kpi-card kpi-accent-blue">
        <div class="kpi-top">
          <div class="kpi-label">Acuratețe estimări</div>
          <div class="kpi-icon-badge kpi-icon-blue" aria-hidden="true">${ICONS.kpiAccuracy}</div>
        </div>
        <div class="kpi-val mono" style="color:var(--primary)">${fmt1(fm.accuracy_within_5min_pct)}%</div>
        <div class="kpi-sub">±5 min • Acuratețe clase: <span class="mono">${fmt1(fm.accuracy_severity_class_pct)}%</span></div>
      </div>

      <div class="kpi-card kpi-accent-amber">
        <div class="kpi-top">
          <div class="kpi-label">Evaluare utilizatori</div>
          <div class="kpi-icon-badge kpi-icon-amber" aria-hidden="true">${ICONS.kpiStar}</div>
        </div>
        <div class="kpi-val mono">${fmt2(fb.avg_overall_rating)} / 5</div>
        <div class="kpi-sub">${fb.total_responses} răspunsuri anonime GDPR</div>
      </div>
    `;

    renderRomaniaNetworkMap("romaniaNetworkMap", state.stations, data.stations_flow || []);

    renderBarChart(
      "mlComparisonChart",
      ml.model_benchmarks.map(b => ({
        label: b.model_name,
        value: Number(b.test.mae_minutes),
        highlight: b.model_name === ml.selected_model,
      })),
      { targetLine: 5.0, maxVal: 5.5, unit: " min", decimals: 2 }
    );

    const retrainNote = benchDiffers
      ? `<p class="table-note">Notă: Valoarea finală Test MAE (${finalMaeFormatted} min) provine din re-antrenarea modelului selectat (${escapeHtml(ml.selected_model)}) pe setul extins <code>train + val</code>, în timp ce tabelul de mai sus compară modelele pe split-ul inițial.</p>`
      : "";

    document.getElementById("mlBenchmarkTable").innerHTML = `
      <table>
        <thead><tr><th>Model</th><th>5-Fold CV MAE</th><th>Test MAE</th><th>Acc ±5m</th><th>Acc Clase</th></tr></thead>
        <tbody>
          ${ml.model_benchmarks
            .map(
              b => `<tr>
                <td><strong>${escapeHtml(b.model_name)}</strong>${b.model_name === ml.selected_model ? ' <span class="pill pill-light-ok">Activ</span>' : ""}</td>
                <td class="mono">${fmt2(b.cv_mae_mean)} ± ${fmt2(b.cv_mae_std)}</td>
                <td class="mono"><strong>${fmt2(b.test.mae_minutes)} min</strong></td>
                <td class="mono">${fmt1(b.test.accuracy_within_5min_pct)}%</td>
                <td class="mono">${fmt1(b.test.accuracy_severity_class_pct)}%</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
      ${retrainNote}
    `;

    renderActivePareto();

    const weatherErrors = ml.error_by_weather || [];
    const maxWeatherMae = Math.max(...weatherErrors.map(w => Number(w.mae_minutes) || 0), 5.0);
    document.getElementById("weatherErrorsBox").innerHTML = weatherErrors
      .map(w => {
        const mae = Number(w.mae_minutes) || 0;
        const pct = Math.min(100, Math.round((mae / maxWeatherMae) * 100));
        const lvl = mae >= 4.0 ? "lvl-bad" : mae >= 2.8 ? "lvl-warn" : "lvl-ok";
        return `
          <div class="weather-err-row">
            <div class="weather-err-info">
              <div class="weather-err-name">${escapeHtml(w.regime)}</div>
              <div class="weather-err-sub">${Number(w.trips).toLocaleString("ro-RO")} curse • medie <span class="mono">+${fmt1(w.avg_delay)} min</span></div>
            </div>
            <div class="weather-err-bar-track" aria-hidden="true">
              <div class="weather-err-bar-fill ${lvl}" style="width:${pct}%"></div>
            </div>
            <div class="weather-err-val mono">${fmt2(mae)} min</div>
          </div>
        `;
      })
      .join("");

    document.getElementById("stationsFlowTable").innerHTML = `
      <table>
        <thead><tr><th>Gară</th><th>Regiune</th><th>Pasageri/zi</th><th>Peroane</th><th>Întârziere</th><th>Congestie</th><th>Recomandare</th></tr></thead>
        <tbody>
          ${data.stations_flow
            .map(s => {
              const score = Math.max(0, Math.min(100, Number(s.congestion_index) || 0));
              const cls = score >= 65 ? "pill-light-bad" : score >= 45 ? "pill-light-warn" : "pill-light-ok";
              const barLvl = score >= 65 ? "lvl-bad" : score >= 45 ? "lvl-warn" : "lvl-ok";
              return `<tr>
                <td><strong>${escapeHtml(s.name)}</strong> <span class="mono muted small">(${escapeHtml(s.code)})</span></td>
                <td>${escapeHtml(s.region)}</td>
                <td class="mono">${s.daily_passengers.toLocaleString("ro-RO")}</td>
                <td class="mono">${s.platforms}</td>
                <td class="mono"><strong>${fmt2(s.avg_delay_min)} min</strong></td>
                <td>
                  <div class="congestion-cell">
                    <span class="pill ${cls} mono">${fmt1(score)}</span>
                    <div class="mini-progress" aria-hidden="true">
                      <div class="mini-progress-fill ${barLvl}" style="width:${score}%"></div>
                    </div>
                  </div>
                </td>
                <td>${escapeHtml(s.recommendation)}</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    `;

    document.getElementById("routesDelayTable").innerHTML = `
      <table>
        <thead><tr><th>Rută</th><th>Curse</th><th>Medie</th><th>Max</th><th>La timp (≤5m)</th></tr></thead>
        <tbody>
          ${data.top_delayed_routes
            .map(
              r => `<tr>
                <td><strong>${escapeHtml(r.route_name)}</strong></td>
                <td class="mono">${Number(r.trips_count).toLocaleString("ro-RO")}</td>
                <td class="mono"><strong>${fmt2(r.avg_delay_min)} min</strong></td>
                <td class="mono">${fmt1(r.max_delay_min)} min</td>
                <td class="mono">${fmt1(r.on_time_pct)}%</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;

    renderHourlyChart("hourlyChart", data.hourly_profile);

    document.getElementById("operatorsCompTable").innerHTML = `
      <table>
        <thead><tr><th>Operator</th><th>Curse</th><th>Întârziere medie</th><th>Punctualitate (≤5m)</th></tr></thead>
        <tbody>
          ${data.operator_comparison
            .map(
              o => `<tr>
                <td><strong>${escapeHtml(o.operator)}</strong></td>
                <td class="mono">${Number(o.trips_count).toLocaleString("ro-RO")}</td>
                <td class="mono">${fmt2(o.avg_delay_min)} min</td>
                <td class="mono"><strong>${fmt1(o.on_time_pct)}%</strong></td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    kpiBox.innerHTML = `<div class="error-banner" style="grid-column:1/-1">${escapeHtml(err.message)}</div>`;
  }
}

// TAB 3: Alerte și Tabelă LED de Plecări
async function renderLedDeparturesBoard(subscriptions, scenario = "normal") {
  const board = document.getElementById("ledDeparturesBoard");
  const scenBadge = document.getElementById("ledBoardScenario");
  if (!board) return;

  if (scenBadge) {
    scenBadge.textContent = `SCENARIU: ${(SCENARIO_LABELS[scenario] || scenario).toUpperCase()}`;
  }

  const targets =
    subscriptions && subscriptions.length
      ? subscriptions.slice(0, 4).map(s => ({ train_number: s.train_number, threshold: s.threshold_minutes, isSub: true }))
      : [
          { train_number: "IR 1661", threshold: 10, isSub: false },
          { train_number: "IR 1631", threshold: 8, isSub: false },
          { train_number: "IC 531", threshold: 6, isSub: false },
        ];

  try {
    const preds = await Promise.all(
      targets.map(item =>
        apiGet(`/api/predict?train_number=${encodeURIComponent(item.train_number)}&scenario=${encodeURIComponent(scenario)}`)
          .then(res => ({ item, res }))
          .catch(() => null)
      )
    );
    const valid = preds.filter(Boolean);
    if (!valid.length) {
      board.innerHTML = `<div class="led-empty mono">Nu există date disponibile pentru tabelă.</div>`;
      return;
    }

    board.innerHTML = `
      <div class="led-grid-head mono">
        <span>TREN</span>
        <span>CORIDOR / RUTĂ</span>
        <span>PLECARE</span>
        <span>ESTIMARE</span>
        <span>PRAG</span>
        <span>STATUS</span>
      </div>
      ${valid
        .map(({ item, res }) => {
          const t = res.train;
          const delay = Number(res.prediction.delay_minutes) || 0;
          const triggered = delay >= item.threshold;
          const ledTone = triggered ? "led-red" : delay > 5 ? "led-amber" : "led-green";
          const statusLabel = triggered ? "ALERTĂ" : delay > 5 ? "MODERAT" : "LA TIMP";
          return `
            <div class="led-row mono">
              <span class="led-train">${escapeHtml(t.train_number)}</span>
              <span class="led-route">${escapeHtml(t.origin_code)} &rarr; ${escapeHtml(t.destination_code)} <span class="led-route-full">${escapeHtml(t.origin_name)} – ${escapeHtml(t.destination_name)}</span></span>
              <span class="led-time">${escapeHtml(t.departure_time)}</span>
              <span class="led-delay ${ledTone}">+${delay.toFixed(1)} min</span>
              <span class="led-threshold">&ge; ${item.threshold}m${item.isSub ? "" : " *"}</span>
              <span class="led-status-pill ${ledTone}">${statusLabel}</span>
            </div>
          `;
        })
        .join("")}
      ${!subscriptions || !subscriptions.length ? `<div class="led-footnote mono">* Monitorizare implicită (adaugă un abonament mai jos pentru a personaliza tabela)</div>` : ""}
    `;
  } catch (err) {
    board.innerHTML = `<div class="led-empty mono">Telemetria tabelei indisponibilă temporar.</div>`;
  }
}

async function loadAlertsData() {
  const [subData, notifData] = await Promise.all([
    apiGet("/api/alerts/subscriptions"),
    apiGet("/api/alerts/notifications"),
  ]);

  const badge = document.getElementById("unreadBadge");
  if (notifData.unread_count > 0) {
    badge.textContent = notifData.unread_count;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }

  const subsEl = document.getElementById("subscriptionsList");
  if (!subData.subscriptions.length) {
    subsEl.innerHTML = renderEmptyState(
      ICONS.bellLg,
      "Niciun abonament activ",
      "Alege un tren din formularul de mai sus sau folosește un chip de adăugare rapidă pentru a primi alerte."
    );
  } else {
    subsEl.innerHTML = subData.subscriptions
      .map(
        s => `<div class="sub-card">
          <div>
            <strong class="mono">${escapeHtml(s.train_number)}</strong> – prag &ge; <strong class="mono">${s.threshold_minutes} min</strong>
            <div class="small muted">${escapeHtml(s.label || "")}</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-del-sub="${s.id}" type="button">Șterge</button>
        </div>`
      )
      .join("");
    subsEl.querySelectorAll("[data-del-sub]").forEach(btn => {
      btn.addEventListener("click", async () => {
        await apiDelete(`/api/alerts/subscriptions/${btn.dataset.delSub}`);
        showToast("Abonament eliminat.");
        loadAlertsData();
      });
    });
  }

  const notifsEl = document.getElementById("notificationsList");
  if (!notifData.notifications.length) {
    notifsEl.innerHTML = renderEmptyState(
      ICONS.inboxLg,
      "Nicio notificare generată",
      "Adaugă un abonament și apasă pe unul dintre cardurile de scenariu meteo de mai sus."
    );
  } else {
    notifsEl.innerHTML = notifData.notifications
      .map(
        n => `<div class="notif-card ${n.is_read ? "" : "unread"}">
          <div>
            <div><strong class="mono">${escapeHtml(n.train_number)}</strong> <span class="pill pill-light-bad mono">+${n.predicted_delay_min} min</span></div>
            <div class="small" style="margin-top:4px">${escapeHtml(n.message)}</div>
            <div class="small muted mono" style="margin-top:3px">${new Date(n.created_at).toLocaleString("ro-RO")}</div>
          </div>
        </div>`
      )
      .join("");
  }

  renderLedDeparturesBoard(subData.subscriptions, state.alertScenario);
}

document.getElementById("alertForm").addEventListener("submit", async e => {
  e.preventDefault();
  const train_number = document.getElementById("alertTrainSelect").value;
  const threshold_minutes = Number(document.getElementById("alertThreshold").value);
  try {
    await apiPost("/api/alerts/subscriptions", { train_number, threshold_minutes });
    showToast(`Alertă salvată pentru ${train_number} (≥ ${threshold_minutes} min).`);
    loadAlertsData();
  } catch (err) {
    showToast(err.message);
  }
});

document.querySelectorAll("[data-quick-train]").forEach(chip => {
  chip.addEventListener("click", async () => {
    const train_number = chip.dataset.quickTrain;
    const threshold_minutes = Number(chip.dataset.quickThreshold);
    try {
      await apiPost("/api/alerts/subscriptions", { train_number, threshold_minutes });
      showToast(`Alertă adăugată rapid: ${train_number} (≥ ${threshold_minutes} min).`);
      loadAlertsData();
    } catch (err) {
      showToast(err.message);
    }
  });
});

document.querySelectorAll("[data-eval-scenario]").forEach(btn => {
  btn.addEventListener("click", async () => {
    const scenario = btn.dataset.evalScenario;
    state.alertScenario = scenario;
    document.querySelectorAll("[data-eval-scenario]").forEach(c => c.classList.remove("active-scenario"));
    btn.classList.add("active-scenario");
    const res = await apiPost("/api/alerts/evaluate", { scenario });
    const banner = document.getElementById("alertsEvalBanner");
    banner.classList.remove("hidden");
    banner.textContent = `Verificare (${SCENARIO_LABELS[scenario] || scenario}): ${res.subscriptions_checked} abonamente evaluate, ${res.alerts_triggered} alerte declanșate.`;
    loadAlertsData();
  });
});

document.getElementById("btnMarkRead").addEventListener("click", async () => {
  await apiPost("/api/alerts/notifications/read", {});
  loadAlertsData();
});

// TAB 4: Surse de date live & Diagramă Live de Pipeline
function renderPipelineDiagram(data) {
  const flowEl = document.getElementById("pipelineFlowNodes");
  const statusEl = document.getElementById("pipelineStatusBadge");
  if (!flowEl) return;

  const isFallback = Boolean(data && (data.simulate_timeout_mode || (data.sources || []).some(s => s.status !== "LIVE")));
  const stateCls = isFallback ? "pipe-amber" : "pipe-green";
  const tripsCount = state.health && state.health.database_clean_trips
    ? state.health.database_clean_trips.toLocaleString("ro-RO")
    : "5.635";
  const maeTxt = state.health && state.health.ml_mae_minutes != null
    ? `${fmt2(state.health.ml_mae_minutes)}m`
    : "2.44m";

  if (statusEl) {
    statusEl.className = `mono pipeline-badge-status ${stateCls}`;
    statusEl.textContent = isFallback ? "CACHE FALLBACK ACTIV" : "FLUX LIVE OPERAȚIONAL";
  }

  flowEl.innerHTML = `
    <div class="pipe-node ${stateCls}">
      <div class="pipe-node-icon">${ICONS.globe}</div>
      <div class="pipe-node-body">
        <div class="pipe-node-title">Open-Meteo + data.gov.ro</div>
        <div class="pipe-node-sub mono">${isFallback ? "TIMEOUT SIMULAT" : "SURSE LIVE HTTP"}</div>
      </div>
    </div>

    <div class="pipe-connector ${stateCls}" aria-hidden="true">
      <span class="pipe-line"></span>
      <span class="pipe-dot"></span>
    </div>

    <div class="pipe-node ${stateCls}">
      <div class="pipe-node-icon">${ICONS.layers}</div>
      <div class="pipe-node-body">
        <div class="pipe-node-title">Strat Adapter: Retry &amp; Cache</div>
        <div class="pipe-node-sub mono">${isFallback ? "FALLBACK ACTIVAT" : "VALIDARE JSON OK"}</div>
      </div>
    </div>

    <div class="pipe-connector ${stateCls}" aria-hidden="true">
      <span class="pipe-line"></span>
      <span class="pipe-dot"></span>
    </div>

    <div class="pipe-node pipe-green">
      <div class="pipe-node-icon">${ICONS.kpiDatabase}</div>
      <div class="pipe-node-body">
        <div class="pipe-node-title">SQLite Local</div>
        <div class="pipe-node-sub mono">${tripsCount} curse curate</div>
      </div>
    </div>

    <div class="pipe-connector pipe-green" aria-hidden="true">
      <span class="pipe-line"></span>
      <span class="pipe-dot"></span>
    </div>

    <div class="pipe-node pipe-green">
      <div class="pipe-node-icon">${ICONS.cpu}</div>
      <div class="pipe-node-body">
        <div class="pipe-node-title">Model ML Activ</div>
        <div class="pipe-node-sub mono">MLP • MAE ${maeTxt}</div>
      </div>
    </div>
  `;
}

function renderSourceKeyValues(source) {
  const sample = source.sample || {};
  if (source.id === "source_1_weather" || "temperature_c" in sample) {
    return `
      <div class="kv-grid">
        <div class="kv-item">
          <div class="kv-key">Temperatură</div>
          <div class="kv-val mono">${sample.temperature_c ?? "—"}°C</div>
        </div>
        <div class="kv-item">
          <div class="kv-key">Vânt</div>
          <div class="kv-val mono">${sample.wind_speed_kmh ?? "—"} km/h</div>
        </div>
        <div class="kv-item">
          <div class="kv-key">Precipitații</div>
          <div class="kv-val mono">${sample.precipitation_mm ?? "—"} mm</div>
        </div>
        <div class="kv-item">
          <div class="kv-key">Condiție meteo</div>
          <div class="kv-val">${escapeHtml(sample.condition || "—")}</div>
        </div>
      </div>
    `;
  }

  return `
    <div class="kv-grid">
      <div class="kv-item">
        <div class="kv-key">Seturi găsite</div>
        <div class="kv-val mono">${sample.datasets_count ?? "—"}</div>
      </div>
      <div class="kv-item">
        <div class="kv-key">Trenuri catalog</div>
        <div class="kv-val mono">${sample.local_catalog_trains ?? "—"}</div>
      </div>
      <div class="kv-item kv-item-wide">
        <div class="kv-key">Set principal</div>
        <div class="kv-val">${escapeHtml(sample.top_dataset || "Indisponibil")}</div>
      </div>
    </div>
  `;
}

async function runLiveApiValidation(simulateTimeout) {
  state.liveApiLoaded = true;
  const station = document.getElementById("apiStationSelect").value || "BUC";
  const box = document.getElementById("liveApiResult");
  box.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Se verifică sursele publice externe (Open-Meteo, data.gov.ro)...</span></div>`;

  try {
    const data = await apiGet(`/api/external/validate?station=${encodeURIComponent(station)}&simulate_timeout=${simulateTimeout}`);
    renderPipelineDiagram(data);

    const statusPill = data.validation_passed
      ? `<span class="pill pill-light-ok">Surse validate (${data.sources_schema_valid}/${data.sources_configured} conforme)</span>`
      : `<span class="pill pill-light-bad">Validare incompletă</span>`;

    const mechanismPills = (data.resilience_mechanisms || [])
      .map(m => `<span class="mech-pill">${escapeHtml(formatMechanismLabel(m))}</span>`)
      .join("");

    const maxLat = Math.max(...(data.recent_logs || []).map(l => Number(l.latency_ms) || 0), 800);

    box.innerHTML = `
      <div class="sources-meta-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          ${statusPill}
          ${data.simulate_timeout_mode ? '<span class="pill pill-light-warn">Mod test fallback timeout</span>' : ""}
        </div>
        <div class="mechanisms-wrap">
          <span class="mechanisms-label">Mecanisme active:</span>
          ${mechanismPills}
        </div>
      </div>

      <div class="grid-2">
        ${data.sources
          .map(
            s => `<div class="source-card">
              <div class="source-card-head">
                <div>
                  <div class="source-card-title">${escapeHtml(s.name)}</div>
                  <div class="small muted mono" style="margin-top:2px">Provider: ${escapeHtml(s.active_provider)}</div>
                </div>
                <span class="pill ${s.status === "LIVE" ? "pill-light-ok" : "pill-light-warn"} mono">${s.status === "LIVE" ? "LIVE" : "CACHE FALLBACK"}</span>
              </div>
              ${renderSourceKeyValues(s)}
              <details class="json-details">
                <summary>Vezi răspuns JSON</summary>
                <pre class="mono">${escapeHtml(JSON.stringify(s.sample, null, 2))}</pre>
              </details>
            </div>`
          )
          .join("")}
      </div>

      <h4 style="margin:22px 0 10px;font-size:0.94rem;color:var(--navy)">Jurnal recent apeluri externe</h4>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Sursă</th><th>Status</th><th>Latență</th><th>Fallback</th><th>Detalii</th></tr></thead>
          <tbody>
            ${data.recent_logs
              .map(l => {
                const ms = Number(l.latency_ms) || 0;
                const pct = Math.min(100, Math.max(6, Math.round((ms / maxLat) * 100)));
                const latLvl = ms >= 700 ? "lvl-bad" : ms >= 300 ? "lvl-warn" : "lvl-ok";
                return `<tr>
                  <td><strong>${escapeHtml(l.source_name)}</strong></td>
                  <td><span class="pill ${l.status === "OK" ? "pill-light-ok" : "pill-light-warn"} mono">${escapeHtml(l.status)}</span></td>
                  <td>
                    <div class="latency-cell">
                      <span class="mono latency-val">${ms} ms</span>
                      <div class="mini-progress" aria-hidden="true">
                        <div class="mini-progress-fill ${latLvl}" style="width:${pct}%"></div>
                      </div>
                    </div>
                  </td>
                  <td>${l.used_fallback ? "Da (cache local)" : "Nu"}</td>
                  <td class="small">${escapeHtml(l.details || "")}</td>
                </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    box.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  }
}

document.getElementById("btnValidateLive").addEventListener("click", () => runLiveApiValidation(false));
document.getElementById("btnSimulateTimeout").addEventListener("click", () => runLiveApiValidation(true));

// TAB 5: Feedback anonim GDPR – Showcase Rating stil App Store
function initStarRatings() {
  document.querySelectorAll(".star-rating").forEach(group => {
    const input = document.getElementById(group.dataset.target);
    const output = document.getElementById(group.dataset.output);
    let current = Number(input.value) || 5;

    group.innerHTML = "";
    const buttons = [];

    function paint(displayVal, isHover = false) {
      buttons.forEach((btn, idx) => {
        const starNum = idx + 1;
        const active = starNum <= displayVal;
        btn.classList.toggle("is-active", !isHover && active);
        btn.classList.toggle("is-hover", isHover && active);
        btn.innerHTML = active ? ICONS.starFilled : ICONS.starEmpty;
        btn.setAttribute("aria-checked", starNum === current ? "true" : "false");
      });
      if (output) output.textContent = `${displayVal} / 5`;
    }

    function setRating(val) {
      current = Math.max(1, Math.min(5, val));
      input.value = String(current);
      paint(current, false);
    }

    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "star-btn";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-label", `${i} din 5 stele`);
      btn.addEventListener("mouseenter", () => paint(i, true));
      btn.addEventListener("click", () => setRating(i));
      btn.addEventListener("keydown", e => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          setRating(Math.min(5, current + 1));
          buttons[current - 1].focus();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          setRating(Math.max(1, current - 1));
          buttons[current - 1].focus();
        }
      });
      buttons.push(btn);
      group.appendChild(btn);
    }

    group.addEventListener("mouseleave", () => paint(current, false));
    paint(current, false);
  });
}

async function loadFeedbackSummary() {
  const data = await apiGet("/api/feedback");
  const box = document.getElementById("feedbackSummaryBox");
  const reviews = data.recent_feedback || [];
  const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach(r => {
    const score = Math.max(1, Math.min(5, Math.round(Number(r.rating_overall) || 0)));
    counts[score] = (counts[score] || 0) + 1;
  });
  const denom = Math.max(reviews.length, 1);

  const distBarsHtml = [5, 4, 3, 2, 1]
    .map(star => {
      const c = counts[star] || 0;
      const pct = Math.round((c / denom) * 100);
      return `
        <div class="rating-dist-row">
          <span class="rd-star mono">${star}<span class="rd-star-svg" aria-hidden="true">${ICONS.starFilled}</span></span>
          <div class="rd-track" aria-hidden="true">
            <div class="rd-fill" style="width:${pct}%"></div>
          </div>
          <span class="rd-count mono">${c}</span>
        </div>
      `;
    })
    .join("");

  box.innerHTML = `
    <div class="feedback-hero-dark">
      <div class="fb-hero-top">
        <div class="fb-score-col">
          <div class="fb-score-giant mono">${fmt1(data.avg_overall_rating)}</div>
          <div class="fb-hero-stars">${renderStarsSvg(data.avg_overall_rating)}</div>
          <div class="fb-score-count">${data.total_responses} evaluări anonime</div>
          <span class="fb-gdpr-badge">${ICONS.shield} 100% Anonim • GDPR</span>
        </div>

        <div class="fb-dist-col">
          ${distBarsHtml}
        </div>
      </div>

      <div class="fb-hero-submetrics">
        <div class="fb-sub-item">
          <span class="fb-sub-k">Acuratețe percepută</span>
          <span class="fb-sub-v mono">${fmt2(data.avg_accuracy_rating)} / 5</span>
        </div>
        <div class="fb-sub-item">
          <span class="fb-sub-k">Ușurință utilizare</span>
          <span class="fb-sub-v mono">${fmt2(data.avg_usability_rating)} / 5</span>
        </div>
        <div class="fb-sub-item">
          <span class="fb-sub-k">Obiectiv ≥ 4.0</span>
          <span class="fb-sub-v ${data.target_met ? "fb-ok" : "fb-warn"}">${data.target_met ? "Confirmat" : "În colectare"}</span>
        </div>
      </div>
    </div>

    <div class="card testimonials-card">
      <div class="card-header">
        <div>
          <h3>Recenzii Recente</h3>
          <p class="muted small">${escapeHtml(data.gdpr_notice)}</p>
        </div>
      </div>
      <div class="testimonials-list">
        ${reviews
          .map(
            f => `<article class="testimonial-item">
              <div class="testimonial-head">
                <span class="rating-inline">
                  ${renderStarsSvg(f.rating_overall)}
                  <span class="mono">${f.rating_overall}.0</span>
                </span>
                <span class="profile-pill">${escapeHtml(formatProfileLabel(f.user_profile))}</span>
              </div>
              <p class="testimonial-body">${escapeHtml(f.comment || "(fără comentariu)")}</p>
            </article>`
          )
          .join("")}
      </div>
    </div>
  `;
}

document.getElementById("feedbackForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    await apiPost("/api/feedback", {
      rating_overall: Number(document.getElementById("fbOverall").value),
      rating_accuracy: Number(document.getElementById("fbAccuracy").value),
      rating_usability: Number(document.getElementById("fbUsability").value),
      user_profile: document.getElementById("fbProfile").value,
      comment: document.getElementById("fbComment").value,
    });
    document.getElementById("fbComment").value = "";
    const msg = document.getElementById("fbStatusMsg");
    msg.classList.remove("hidden");
    msg.textContent = "Mulțumim! Evaluarea ta anonimă a fost salvată.";
    loadFeedbackSummary();
  } catch (err) {
    showToast(err.message);
  }
});

initApp();
