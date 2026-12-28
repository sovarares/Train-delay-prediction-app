/* Logică principală SPA – Predicția Întârzierii Trenurilor */

const state = {
  stations: [],
  trains: [],
  selectedTrain: null,
  operatorLoaded: false,
  liveApiLoaded: false,
};

function showToast(message) {
  const box = document.getElementById("toastContainer");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3800);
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

/* ==================== NAVIGATION TABS ==================== */
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${target}`).classList.add("active");

    if (target === "operators" && !state.operatorLoaded) loadOperatorDashboard();
    if (target === "liveapi" && !state.liveApiLoaded) runLiveApiValidation(false);
    if (target === "alerts") loadAlertsData();
    if (target === "feedback") loadFeedbackSummary();
  });
});

/* ==================== HEADER & INITIALIZATION ==================== */
async function initApp() {
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById("travelDateInput").value = today;

  try {
    const [health, stData] = await Promise.all([apiGet("/api/health"), apiGet("/api/stations")]);
    document.getElementById("headerBadges").innerHTML = `
      <span class="pill pill-success">MAE ${health.ml_mae_minutes} min (&lt; 5)</span>
      <span class="pill pill-success">Acuratețe ${health.ml_accuracy_pct}% (≥ 80%)</span>
      <span class="pill pill-info">BD: ${health.database_clean_trips.toLocaleString("ro-RO")} curse curate</span>
    `;

    state.stations = stData.stations;
    const origSel = document.getElementById("originSelect");
    const destSel = document.getElementById("destSelect");
    const apiStSel = document.getElementById("apiStationSelect");
    state.stations.forEach(s => {
      const opt1 = new Option(`${s.name} (${s.code})`, s.code);
      const opt2 = new Option(`${s.name} (${s.code})`, s.code);
      const opt3 = new Option(`${s.name} (${s.code})`, s.code);
      origSel.add(opt1);
      destSel.add(opt2);
      apiStSel.add(opt3);
    });
    apiStSel.value = "BUC";

    await loadTrains();
    await loadAlertsData();
  } catch (err) {
    showToast("Eroare la inițializare: " + err.message);
  }
}

/* ==================== TAB 1: PASSENGERS & PREDICTION ==================== */
async function loadTrains() {
  const params = new URLSearchParams();
  const origin = document.getElementById("originSelect").value;
  const dest = document.getElementById("destSelect").value;
  const ttype = document.getElementById("trainTypeSelect").value;
  const q = document.getElementById("searchInput").value.trim();
  if (origin) params.set("origin", origin);
  if (dest) params.set("destination", dest);
  if (ttype) params.set("train_type", ttype);
  if (q) params.set("q", q);

  const data = await apiGet(`/api/trains?${params.toString()}`);
  state.trains = data.trains;
  document.getElementById("trainCount").textContent = data.count;

  // Populeaza selectorul de trenuri din tab-ul Alerte o singura data
  const alertSel = document.getElementById("alertTrainSelect");
  if (alertSel.options.length === 0 && data.trains.length) {
    data.trains.forEach(t => {
      alertSel.add(new Option(`${t.train_number} (${t.origin_name} → ${t.destination_name}, ${t.departure_time})`, t.train_number));
    });
  }

  const listEl = document.getElementById("trainsList");
  if (!data.trains.length) {
    listEl.innerHTML = `<div class="empty-state"><p class="muted">Niciun tren găsit pentru filtrele selectate.</p></div>`;
    return;
  }

  listEl.innerHTML = data.trains
    .map(t => `
      <div class="train-item ${state.selectedTrain === t.train_number ? "selected" : ""}" data-train="${t.train_number}">
        <div class="train-row-top">
          <span class="train-num">${t.train_number}</span>
          <span class="train-badge ${t.train_type}">${t.train_type} • ${t.operator}</span>
        </div>
        <div class="train-route">${t.origin_name} → ${t.destination_name}</div>
        <div class="train-meta">
          <span>🕒 Plecare <strong>${t.departure_time}</strong> → Sosire ${t.arrival_time}</span>
          <span>📏 ${t.distance_km} km • ${t.stops_count} opriri</span>
        </div>
      </div>
    `)
    .join("");

  listEl.querySelectorAll(".train-item").forEach(el => {
    el.addEventListener("click", () => selectTrain(el.dataset.train));
  });

  if (!state.selectedTrain && data.trains.length) {
    selectTrain(data.trains[0].train_number);
  }
}

async function selectTrain(trainNumber) {
  state.selectedTrain = trainNumber;
  document.querySelectorAll(".train-item").forEach(el => {
    el.classList.toggle("selected", el.dataset.train === trainNumber);
  });

  const panel = document.getElementById("predictionPanel");
  panel.innerHTML = `<div class="empty-state"><p class="muted">Calculez predicția ML și preiau datele meteo...</p></div>`;

  const dt = document.getElementById("travelDateInput").value;
  const scenario = document.getElementById("scenarioSelect").value;
  try {
    const res = await apiGet(
      `/api/predict?train_number=${encodeURIComponent(trainNumber)}&date=${encodeURIComponent(dt)}&scenario=${encodeURIComponent(scenario)}`
    );
    const t = res.train;
    const p = res.prediction;
    const w = res.weather;

    panel.innerHTML = `
      <div class="pred-hero" style="background:${p.severity.color}">
        <div>
          <div class="small" style="opacity:0.9">${t.train_number} • ${t.operator} • ${res.travel_date}</div>
          <h2 style="margin:4px 0">${t.origin_name} → ${t.destination_name}</h2>
          <div class="small">Plecare ${t.departure_time} | Sosire programată ${t.scheduled_arrival} → <strong>Estimată ${t.estimated_arrival}</strong></div>
        </div>
        <div style="text-align:right">
          <div class="small" style="opacity:0.9">Întârziere estimată</div>
          <div class="pred-delay-big">+${p.delay_minutes} min</div>
          <div class="small"><strong>${p.severity.label}</strong></div>
        </div>
      </div>

      <div class="pred-grid">
        <div class="metric-tile">
          <div class="m-label">Interval încredere</div>
          <div class="m-val">${p.confidence_interval_min[0]} – ${p.confidence_interval_min[1]} min</div>
        </div>
        <div class="metric-tile">
          <div class="m-label">Probab. întârziere &gt; 5m</div>
          <div class="m-val">${p.probability_delay_gt5_pct}%</div>
        </div>
        <div class="metric-tile">
          <div class="m-label">Model AI activ</div>
          <div class="m-val" style="font-size:0.86rem">${p.model_used}</div>
        </div>
      </div>

      <div class="weather-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <strong>🌤️ Meteo la plecare (${t.origin_name})</strong>
          <span class="small muted">Sursă: ${w.source}</span>
        </div>
        <div class="weather-metrics">
          <span>🌡️ <strong>${w.temperature_c}°C</strong> (${w.condition_label})</span>
          <span>🌧️ Precipitații: <strong>${w.precipitation_mm} mm</strong></span>
          <span>💨 Vânt: <strong>${w.wind_speed_kmh} km/h</strong></span>
          <span>❄️ Zăpadă: <strong>${w.snow_cm} cm</strong></span>
          <span>👁️ Vizibilitate: <strong>${w.visibility_km} km</strong></span>
        </div>
      </div>

      <div>
        <strong>🔍 Factori explicabili ai predicției</strong>
        <div class="factors-list">
          ${res.contributing_factors
            .map(f => `<div class="factor-item"><strong>${f.factor}</strong> <span class="muted">(${f.impact})</span> – ${f.detail}</div>`)
            .join("")}
        </div>
      </div>

      <div class="action-row">
        <button class="btn btn-primary" id="btnQuickAlert">🔔 Setează alertă automată pentru ${t.train_number}</button>
      </div>
    `;

    document.getElementById("btnQuickAlert").addEventListener("click", async () => {
      try {
        await apiPost("/api/alerts/subscriptions", {
          train_number: t.train_number,
          threshold_minutes: Math.max(5, Math.floor(p.delay_minutes)),
        });
        showToast(`Alertă activată pentru ${t.train_number}!`);
        loadAlertsData();
      } catch (err) {
        showToast(err.message);
      }
    });
  } catch (err) {
    panel.innerHTML = `<div class="empty-state"><p style="color:#dc2626">${err.message}</p></div>`;
  }
}

document.getElementById("btnSearchTrains").addEventListener("click", loadTrains);
document.getElementById("originSelect").addEventListener("change", loadTrains);
document.getElementById("destSelect").addEventListener("change", loadTrains);
document.getElementById("trainTypeSelect").addEventListener("change", loadTrains);
document.getElementById("scenarioSelect").addEventListener("change", () => {
  if (state.selectedTrain) selectTrain(state.selectedTrain);
});
document.getElementById("travelDateInput").addEventListener("change", () => {
  if (state.selectedTrain) selectTrain(state.selectedTrain);
});
document.getElementById("searchInput").addEventListener("keydown", e => {
  if (e.key === "Enter") loadTrains();
});

/* ==================== TAB 2: OPERATORS & ML ==================== */
async function loadOperatorDashboard() {
  state.operatorLoaded = true;
  const data = await apiGet("/api/analytics/operator");
  const ml = data.ml_evaluation;
  const fm = ml.final_test_metrics;
  const etl = data.etl_audit;
  const fb = data.feedback_summary;

  document.getElementById("operatorKpis").innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Milestone M1 – Bază Date</div>
      <div class="kpi-val">${(etl.clean_records_loaded || data.historical_stats.total_clean_trips).toLocaleString("ro-RO")}</div>
      <div class="kpi-sub">Curse curate (țintă ≥ 5.000) • ${etl.duplicates_removed || 0} duplicate eliminate</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Milestone M3 – Test MAE</div>
      <div class="kpi-val" style="color:var(--success)">${fm.mae_minutes} min</div>
      <div class="kpi-sub">Țintă &lt; 5.0 min • R² = ${fm.r2_score}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Acuratețe Predicții</div>
      <div class="kpi-val" style="color:var(--primary)">${fm.accuracy_within_5min_pct}%</div>
      <div class="kpi-sub">±5 min (clase severitate: ${fm.accuracy_severity_class_pct}% ≥ 80%)</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Milestone M5 – Rating GDPR</div>
      <div class="kpi-val">${fb.avg_overall_rating} / 5</div>
      <div class="kpi-sub">${fb.total_responses} evaluări anonime (țintă ≥ 4.0/5)</div>
    </div>
  `;

  renderBarChart(
    "mlComparisonChart",
    ml.model_benchmarks.map(b => ({
      label: b.model_name.replace(" (Baseline H)", " (H)").replace(" (Avansat I)", " (I)"),
      value: b.test.mae_minutes,
      highlight: b.model_name === ml.selected_model,
    })),
    { targetLine: 5.0, maxVal: 5.5, unit: " min" }
  );

  document.getElementById("mlBenchmarkTable").innerHTML = `
    <table>
      <thead><tr><th>Model ML</th><th>CV MAE (5-fold)</th><th>Test MAE</th><th>Acc ±5m</th><th>Acc Clase</th></tr></thead>
      <tbody>
        ${ml.model_benchmarks
          .map(
            b => `<tr>
              <td><strong>${b.model_name}</strong>${b.model_name === ml.selected_model ? ' <span class="pill pill-light-ok">ACTIV</span>' : ""}</td>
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

  renderParetoChart("paretoRoutesChart", ml.pareto_by_route);

  document.getElementById("weatherErrorsBox").innerHTML = (ml.error_by_weather || [])
    .map(
      w => `<div class="metric-tile">
        <div class="m-label">${w.regime}</div>
        <div class="m-val">MAE ${w.mae_minutes} min</div>
        <div class="small muted">Întârziere medie: ${w.avg_delay} min (${w.trips} curse test)</div>
      </div>`
    )
    .join("");

  document.getElementById("stationsFlowTable").innerHTML = `
    <table>
      <thead><tr><th>Gară</th><th>Regiune</th><th>Pasageri/zi</th><th>Peroane</th><th>Întârziere medie</th><th>Indice Congestie</th><th>Recomandare Operațională</th></tr></thead>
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
      <thead><tr><th>Operator Feroviar</th><th>Curse analizate</th><th>Întârziere medie</th><th>Punctualitate (≤5m)</th></tr></thead>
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
}

/* ==================== TAB 3: ALERTS & NOTIFICATIONS ==================== */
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
    subsEl.innerHTML = `<p class="muted small">Nu ai încă abonamente active. Selectează un tren mai sus pentru a primi notificări.</p>`;
  } else {
    subsEl.innerHTML = subData.subscriptions
      .map(
        s => `<div class="sub-card">
          <div>
            <strong>${s.train_number}</strong> – prag ≥ <strong>${s.threshold_minutes} min</strong>
            <div class="small muted">${s.label || ""}</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-del-sub="${s.id}">Șterge</button>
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
    notifsEl.innerHTML = `<p class="muted small">Nicio notificare declanșată încă. Abonează-te la un tren și apasă „Verifică live” sau „Simulează viscol”.</p>`;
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
    banner.textContent = `Verificare (${scenario}): ${res.subscriptions_checked} abonamente evaluate → ${res.alerts_triggered} alerte declanșate.`;
    loadAlertsData();
  });
});

document.getElementById("btnMarkRead").addEventListener("click", async () => {
  await apiPost("/api/alerts/notifications/read", {});
  loadAlertsData();
});

/* ==================== TAB 4: LIVE API VALIDATION (M2) ==================== */
async function runLiveApiValidation(simulateTimeout) {
  state.liveApiLoaded = true;
  const station = document.getElementById("apiStationSelect").value || "BUC";
  const box = document.getElementById("liveApiResult");
  box.innerHTML = `<p class="muted">Interoghez sursele publice deschise (Open-Meteo, data.gov.ro)...</p>`;

  try {
    const data = await apiGet(`/api/external/validate?station=${encodeURIComponent(station)}&simulate_timeout=${simulateTimeout}`);
    const statusPill = data.m2_passed
      ? `<span class="pill pill-light-ok">M2 VALIDAT (${data.sources_schema_valid}/${data.sources_configured} surse conforme)</span>`
      : `<span class="pill pill-light-bad">NECONFORM</span>`;

    box.innerHTML = `
      <div style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>${statusPill} ${data.simulate_timeout_mode ? '<span class="pill pill-light-warn">Mod test reziliență timeout (R6)</span>' : ""}</div>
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

      <h4 style="margin:16px 0 8px">Jurnal recent apeluri API externe</h4>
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
                  <td>${l.used_fallback ? "Da (cache BD)" : "Nu"}</td>
                  <td class="small">${l.details || ""}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    box.innerHTML = `<p style="color:#dc2626">${err.message}</p>`;
  }
}

document.getElementById("btnValidateLive").addEventListener("click", () => runLiveApiValidation(false));
document.getElementById("btnSimulateTimeout").addEventListener("click", () => runLiveApiValidation(true));

/* ==================== TAB 5: FEEDBACK GDPR (T) ==================== */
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
      Status țintă M5 (≥ 4.0/5, min. 5 testeri):
      <span class="pill ${data.target_met ? "pill-light-ok" : "pill-light-warn"}">${data.target_met ? "ȚINTĂ ATINSĂ" : "ÎN CURS"}</span>
    </p>
    <p class="small muted">${data.gdpr_notice}</p>
    <div class="subs-list">
      ${data.recent_feedback
        .map(
          f => `<div class="sub-card" style="display:block">
            <div style="display:flex;justify-content:space-between">
              <strong>⭐ ${f.rating_overall}/5</strong>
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
    msg.textContent = "Mulțumim! Evaluarea ta anonimă (GDPR) a fost înregistrată.";
    loadFeedbackSummary();
  } catch (err) {
    showToast(err.message);
  }
});

initApp();
