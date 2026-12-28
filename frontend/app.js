/* Logica interfeței web pentru predicția întârzierilor feroviare */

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
  star: `<svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  alert: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  chat: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
  trend: `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
};

const RO_MONTHS_SHORT = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sep.", "oct.", "nov.", "dec."];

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

const SCENARIO_LABELS = {
  normal: "Vreme live / normală",
  ploaie_torentiala: "Ploaie torențială",
  viscol_iarna: "Viscol și ninsoare",
  canicula: "Caniculă extremă (>35°C)",
};

const state = {
  stations: [],
  trains: [],
  selectedTrain: null,
  operatorLoaded: false,
  operatorData: null,
  paretoMode: "route",
  liveApiLoaded: false,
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

  try {
    const [health, stData] = await Promise.all([apiGet("/api/health"), apiGet("/api/stations")]);
    const maeTxt = health.ml_mae_minutes != null ? Number(health.ml_mae_minutes).toFixed(1) : "—";
    const accTxt = health.ml_accuracy_pct != null ? Number(health.ml_accuracy_pct).toFixed(1) : "—";
    const badgesEl = document.getElementById("headerBadges");
    badgesEl.innerHTML = `
      <button type="button" class="pill pill-success pill-btn" title="Deschide Analiză &amp; Operatori">MAE ${maeTxt} min</button>
      <button type="button" class="pill pill-success pill-btn" title="Deschide Analiză &amp; Operatori">Acuratețe ${accTxt}%</button>
      <button type="button" class="pill pill-info pill-btn" title="Deschide Analiză &amp; Operatori">${health.database_clean_trips.toLocaleString("ro-RO")} curse în BD</button>
    `;
    badgesEl.querySelectorAll(".pill-btn").forEach(el => {
      el.addEventListener("click", () => activateTab("operators"));
    });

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

function updateResetFiltersVisibility() {
  const hasActive = Boolean(
    document.getElementById("originSelect").value ||
    document.getElementById("destSelect").value ||
    document.getElementById("trainTypeSelect").value ||
    document.getElementById("searchInput").value.trim()
  );
  document.getElementById("btnResetFilters").classList.toggle("hidden", !hasActive);
}

// Pasageri: listă trenuri și predicție ML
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
        alertSel.add(new Option(`${t.train_number} (${t.origin_name} -> ${t.destination_name}, ${t.departure_time})`, t.train_number));
      });
    }

    if (!data.trains.length) {
      listEl.innerHTML = `<div class="empty-state"><p class="muted">Niciun tren găsit pentru filtrele selectate.</p></div>`;
      return;
    }

    listEl.innerHTML = data.trains
      .map(t => {
        const dur = formatDuration(t.departure_time, t.arrival_time);
        return `
        <div class="train-item ${state.selectedTrain === t.train_number ? "selected" : ""}" data-train="${t.train_number}">
          <div class="train-row-top">
            <span class="train-num">${t.train_number}</span>
            <span class="train-badge ${t.train_type}">${t.train_type} • ${t.operator}</span>
          </div>
          <div class="train-route">${t.origin_name} &rarr; ${t.destination_name}</div>
          <div class="train-meta">
            <span class="meta-inline">${ICONS.clock} Plecare <strong>${t.departure_time}</strong> &rarr; Sosire ${t.arrival_time}${dur ? `<span class="duration-tag">${dur}</span>` : ""}</span>
            <span class="meta-inline">${ICONS.route} ${t.distance_km} km • ${t.stops_count} opriri</span>
          </div>
        </div>
      `;
      })
      .join("");

    listEl.querySelectorAll(".train-item").forEach(el => {
      el.addEventListener("click", () => selectTrain(el.dataset.train));
    });

    if (!state.selectedTrain && data.trains.length) {
      selectTrain(data.trains[0].train_number);
    }
  } catch (err) {
    listEl.innerHTML = `<div class="error-banner">${err.message}</div>`;
  }
}

async function selectTrain(trainNumber) {
  state.selectedTrain = trainNumber;
  document.querySelectorAll(".train-item").forEach(el => {
    el.classList.toggle("selected", el.dataset.train === trainNumber);
  });

  const panel = document.getElementById("predictionPanel");
  panel.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Se calculează estimarea ML și datele meteo...</span></div>`;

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

    const sevClass = `severity-${p.severity.code || "on_time"}`;
    const dateLabel = formatDateRo(res.travel_date);

    panel.innerHTML = `
      ${scenarioBanner}
      <div class="pred-hero ${sevClass}">
        <div>
          <div class="small" style="opacity:0.9">${t.train_number} • ${t.operator} • ${dateLabel}</div>
          <h2 style="margin:4px 0;color:#fff">${t.origin_name} &rarr; ${t.destination_name}</h2>
          <div class="small">Plecare ${t.departure_time} | Programată ${t.scheduled_arrival} &rarr; <strong>Estimată ${t.estimated_arrival}</strong></div>
        </div>
        <div style="text-align:right">
          <div class="small" style="opacity:0.9">Întârziere estimată</div>
          <div class="pred-delay-big">+${p.delay_minutes} min</div>
          <div class="small"><strong>${p.severity.label}</strong></div>
        </div>
      </div>

      <div class="pred-grid">
        <div class="metric-tile">
          <div class="m-label">Interval de încredere</div>
          <div class="m-val">${p.confidence_interval_min[0]} – ${p.confidence_interval_min[1]} min</div>
        </div>
        <div class="metric-tile">
          <div class="m-label">Probabilitate &gt; 5 min</div>
          <div class="m-val">${p.probability_delay_gt5_pct}%</div>
        </div>
        <div class="metric-tile">
          <div class="m-label">Model activ</div>
          <div class="m-val">${p.model_used}</div>
        </div>
      </div>

      <div class="weather-box">
        <div class="weather-header">
          <span class="section-label">${ICONS.cloudSun} Meteo la plecare (${t.origin_name})</span>
          <span class="small muted">Sursă: ${w.source}</span>
        </div>
        <div class="weather-metrics">
          <span class="meta-inline">${ICONS.thermometer} <strong>${w.temperature_c}°C</strong> (${w.condition_label})</span>
          <span class="meta-inline">${ICONS.rain} Precipitații: <strong>${w.precipitation_mm} mm</strong></span>
          <span class="meta-inline">${ICONS.wind} Vânt: <strong>${w.wind_speed_kmh} km/h</strong></span>
          <span class="meta-inline">${ICONS.snow} Zăpadă: <strong>${w.snow_cm} cm</strong></span>
          <span class="meta-inline">${ICONS.eye} Vizibilitate: <strong>${w.visibility_km} km</strong></span>
        </div>
      </div>

      <div>
        <span class="section-label">${ICONS.sliders} Factori explicabili ai predicției</span>
        <div class="factors-list">
          ${res.contributing_factors
            .map(f => {
              const dir = f.direction || "neutral";
              const highCls = dir === "increase" && /ridicat/i.test(f.impact || "") ? " high-impact" : "";
              return `<div class="factor-item dir-${dir}${highCls}">
                <span class="factor-dot" aria-hidden="true"></span>
                <div>
                  <strong>${f.factor}</strong>
                  <span class="factor-tag">${f.impact}</span>
                  <div class="small muted" style="margin-top:2px">${f.detail}</div>
                </div>
              </div>`;
            })
            .join("")}
        </div>
      </div>

      <div class="history-box">
        <div class="history-header">
          <span class="section-label">${ICONS.trend} Evoluție recentă pe acest tren (ultimele 7 curse)</span>
          <span class="small muted">Întârzieri înregistrate în BD</span>
        </div>
        <div id="recentHistoryChart" class="history-chart-wrap"></div>
      </div>

      <div class="action-row">
        <button class="btn btn-primary" id="btnQuickAlert" type="button">
          ${ICONS.bell}
          <span>Setează alertă pentru ${t.train_number}</span>
        </button>
        <button class="btn btn-secondary" id="btnAskAssistant" type="button">
          ${ICONS.chat}
          <span>Întreabă asistentul despre ${t.train_number}</span>
        </button>
      </div>
    `;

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
    panel.innerHTML = `<div class="error-banner">${err.message}</div>`;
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

// Analiză și Operatori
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

    kpiBox.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Bază de date istorică</div>
        <div class="kpi-val">${(etl.clean_records_loaded || data.historical_stats.total_clean_trips).toLocaleString("ro-RO")}</div>
        <div class="kpi-sub">Curse curate • ${etl.duplicates_removed || 0} duplicate eliminate</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Eroare medie (Test MAE)</div>
        <div class="kpi-val" style="color:var(--success)">${fm.mae_minutes} min</div>
        <div class="kpi-sub">Prag &lt; 5.0 min • R² = ${fm.r2_score}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Acuratețe estimări</div>
        <div class="kpi-val" style="color:var(--primary)">${fm.accuracy_within_5min_pct}%</div>
        <div class="kpi-sub">±5 min • Acuratețe clase: ${fm.accuracy_severity_class_pct}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Evaluare utilizatori</div>
        <div class="kpi-val">${fb.avg_overall_rating} / 5</div>
        <div class="kpi-sub">${fb.total_responses} răspunsuri anonime GDPR</div>
      </div>
    `;

    renderBarChart(
      "mlComparisonChart",
      ml.model_benchmarks.map(b => ({
        label: b.model_name,
        value: b.test.mae_minutes,
        highlight: b.model_name === ml.selected_model,
      })),
      { targetLine: 5.0, maxVal: 5.5, unit: " min" }
    );

    document.getElementById("mlBenchmarkTable").innerHTML = `
      <table>
        <thead><tr><th>Model</th><th>5-Fold CV MAE</th><th>Test MAE</th><th>Acc ±5m</th><th>Acc Clase</th></tr></thead>
        <tbody>
          ${ml.model_benchmarks
            .map(
              b => `<tr>
                <td><strong>${b.model_name}</strong>${b.model_name === ml.selected_model ? ' <span class="pill pill-light-ok">Activ</span>' : ""}</td>
                <td>${b.cv_mae_mean} ± ${b.cv_mae_std}</td>
                <td><strong>${b.test.mae_minutes} min</strong></td>
                <td>${b.test.accuracy_within_5min_pct}%</td>
                <td>${b.test.accuracy_severity_class_pct}%</td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;

    renderActivePareto();

    document.getElementById("weatherErrorsBox").innerHTML = (ml.error_by_weather || [])
      .map(
        w => `<div class="metric-tile">
          <div class="m-label">${w.regime}</div>
          <div class="m-val">MAE ${w.mae_minutes} min</div>
          <div class="small muted">Întârziere medie: ${w.avg_delay} min (${w.trips} curse)</div>
        </div>`
      )
      .join("");

    document.getElementById("stationsFlowTable").innerHTML = `
      <table>
        <thead><tr><th>Gară</th><th>Regiune</th><th>Pasageri/zi</th><th>Peroane</th><th>Întârziere medie</th><th>Indice congestie</th><th>Recomandare</th></tr></thead>
        <tbody>
          ${data.stations_flow
            .map(s => {
              const cls = s.congestion_index >= 65 ? "pill-light-bad" : s.congestion_index >= 45 ? "pill-light-warn" : "pill-light-ok";
              return `<tr>
                <td><strong>${s.name}</strong> (${s.code})</td>
                <td>${s.region}</td>
                <td>${s.daily_passengers.toLocaleString("ro-RO")}</td>
                <td>${s.platforms}</td>
                <td><strong>${s.avg_delay_min} min</strong></td>
                <td><span class="pill ${cls}">${s.congestion_index} / 100</span></td>
                <td>${s.recommendation}</td>
              </tr>`;
            })
            .join("")}
        </tbody>
      </table>
    `;

    document.getElementById("routesDelayTable").innerHTML = `
      <table>
        <thead><tr><th>Rută</th><th>Curse</th><th>Întârziere medie</th><th>Max</th><th>La timp (≤5m)</th></tr></thead>
        <tbody>
          ${data.top_delayed_routes
            .map(
              r => `<tr>
                <td><strong>${r.route_name}</strong></td>
                <td>${r.trips_count}</td>
                <td><strong>${r.avg_delay_min} min</strong></td>
                <td>${r.max_delay_min} min</td>
                <td>${r.on_time_pct}%</td>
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
                <td><strong>${o.operator}</strong></td>
                <td>${o.trips_count}</td>
                <td>${o.avg_delay_min} min</td>
                <td><strong>${o.on_time_pct}%</strong></td>
              </tr>`
            )
            .join("")}
        </tbody>
      </table>
    `;
  } catch (err) {
    kpiBox.innerHTML = `<div class="error-banner" style="grid-column:1/-1">${err.message}</div>`;
  }
}

// Alerte și notificări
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
    subsEl.innerHTML = `<p class="muted small">Nu există abonamente active. Selectează un tren mai sus pentru a activa o alertă.</p>`;
  } else {
    subsEl.innerHTML = subData.subscriptions
      .map(
        s => `<div class="sub-card">
          <div>
            <strong>${s.train_number}</strong> – prag ≥ <strong>${s.threshold_minutes} min</strong>
            <div class="small muted">${s.label || ""}</div>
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
    notifsEl.innerHTML = `<p class="muted small">Nicio notificare generată încă. Adaugă un abonament și apasă „Verifică live” sau „Simulează viscol”.</p>`;
  } else {
    notifsEl.innerHTML = notifData.notifications
      .map(
        n => `<div class="notif-card ${n.is_read ? "" : "unread"}">
          <div>
            <div><strong>${n.train_number}</strong> <span class="pill pill-light-bad">+${n.predicted_delay_min} min</span></div>
            <div class="small" style="margin-top:4px">${n.message}</div>
            <div class="small muted" style="margin-top:3px">${new Date(n.created_at).toLocaleString("ro-RO")}</div>
          </div>
        </div>`
      )
      .join("");
  }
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

document.querySelectorAll("[data-eval-scenario]").forEach(btn => {
  btn.addEventListener("click", async () => {
    const scenario = btn.dataset.evalScenario;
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

// Surse de date live
async function runLiveApiValidation(simulateTimeout) {
  state.liveApiLoaded = true;
  const station = document.getElementById("apiStationSelect").value || "BUC";
  const box = document.getElementById("liveApiResult");
  box.innerHTML = `<div class="loading-state"><div class="spinner"></div><span>Se verifică sursele publice externe (Open-Meteo, data.gov.ro)...</span></div>`;

  try {
    const data = await apiGet(`/api/external/validate?station=${encodeURIComponent(station)}&simulate_timeout=${simulateTimeout}`);
    const statusPill = data.validation_passed
      ? `<span class="pill pill-light-ok">Surse validate (${data.sources_schema_valid}/${data.sources_configured} conforme)</span>`
      : `<span class="pill pill-light-bad">Validare incompletă</span>`;

    box.innerHTML = `
      <div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>${statusPill} ${data.simulate_timeout_mode ? '<span class="pill pill-light-warn">Mod test fallback timeout</span>' : ""}</div>
        <div class="small muted">Mecanisme active: ${data.resilience_mechanisms.join(" • ")}</div>
      </div>

      <div class="grid-2">
        ${data.sources
          .map(
            s => `<div class="metric-tile" style="padding:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <strong>${s.name}</strong>
                <span class="pill ${s.status === "LIVE" ? "pill-light-ok" : "pill-light-warn"}">${s.status}</span>
              </div>
              <div class="small muted" style="margin:6px 0">Provider activ: ${s.active_provider}</div>
              <pre style="margin:8px 0 0;background:#0f172a;color:#e2e8f0;padding:10px;border-radius:8px;font-size:0.78rem;overflow:auto">${JSON.stringify(s.sample, null, 2)}</pre>
            </div>`
          )
          .join("")}
      </div>

      <h4 style="margin:18px 0 8px">Jurnal recent apeluri externe</h4>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Sursă</th><th>Status</th><th>Latență</th><th>Fallback</th><th>Detalii</th></tr></thead>
          <tbody>
            ${data.recent_logs
              .map(
                l => `<tr>
                  <td><strong>${l.source_name}</strong></td>
                  <td><span class="pill ${l.status === "OK" ? "pill-light-ok" : "pill-light-warn"}">${l.status}</span></td>
                  <td>${l.latency_ms} ms</td>
                  <td>${l.used_fallback ? "Da (cache local)" : "Nu"}</td>
                  <td class="small">${l.details || ""}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    box.innerHTML = `<div class="error-banner">${err.message}</div>`;
  }
}

document.getElementById("btnValidateLive").addEventListener("click", () => runLiveApiValidation(false));
document.getElementById("btnSimulateTimeout").addEventListener("click", () => runLiveApiValidation(true));

// Feedback anonim GDPR
["Overall", "Accuracy", "Usability"].forEach(key => {
  const inp = document.getElementById(`fb${key}`);
  const out = document.getElementById(`val${key}`);
  inp.addEventListener("input", () => (out.textContent = inp.value));
});

async function loadFeedbackSummary() {
  const data = await apiGet("/api/feedback");
  const box = document.getElementById("feedbackSummaryBox");
  box.innerHTML = `
    <div class="pred-grid">
      <div class="metric-tile">
        <div class="m-label">Rating general</div>
        <div class="m-val" style="color:${data.avg_overall_rating >= 4 ? "var(--success)" : "var(--warning)"}">${data.avg_overall_rating} / 5</div>
      </div>
      <div class="metric-tile">
        <div class="m-label">Acuratețe percepută</div>
        <div class="m-val">${data.avg_accuracy_rating} / 5</div>
      </div>
      <div class="metric-tile">
        <div class="m-label">Răspunsuri anonime</div>
        <div class="m-val">${data.total_responses}</div>
      </div>
    </div>
    <p class="small">
      Evaluare medie ≥ 4.0 / 5:
      <span class="pill ${data.target_met ? "pill-light-ok" : "pill-light-warn"}">${data.target_met ? "Confirmat" : "În colectare"}</span>
    </p>
    <p class="small muted">${data.gdpr_notice}</p>
    <div class="subs-list">
      ${data.recent_feedback
        .map(
          f => `<div class="sub-card" style="display:block">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="rating-inline">${ICONS.star} ${f.rating_overall} / 5</span>
              <span class="small muted">Profil: ${f.user_profile}</span>
            </div>
            <div class="small" style="margin-top:4px">${f.comment || "(fără comentariu)"}</div>
          </div>`
        )
        .join("")}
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
