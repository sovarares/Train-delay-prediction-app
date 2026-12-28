/* Grafice SVG și Hartă Interactivă a Rețelei Feroviare din România */

const ROMANIA_BORDER_GEO = [
  [20.26, 46.12], [20.90, 46.22], [21.35, 46.75], [21.85, 47.18],
  [22.40, 47.72], [22.88, 48.01], [23.62, 47.95], [24.48, 47.96],
  [25.25, 47.90], [26.05, 48.20], [26.62, 48.26], [27.08, 47.92],
  [27.42, 47.42], [27.95, 47.08], [28.18, 46.48], [28.12, 45.80],
  [28.22, 45.46], [28.88, 45.22], [29.68, 45.18], [29.60, 44.84],
  [28.98, 44.58], [28.68, 44.14], [28.58, 43.74], [27.95, 43.84],
  [27.28, 44.12], [26.55, 44.04], [25.95, 43.88], [25.35, 43.65],
  [24.40, 43.72], [23.48, 43.78], [22.85, 43.88], [22.65, 44.20],
  [22.52, 44.62], [21.90, 44.68], [21.38, 44.86], [21.15, 45.22],
  [20.72, 45.46], [20.32, 45.82],
];

const RAIL_CORRIDORS = [
  ["BUC", "PLO"], ["PLO", "SIN"], ["SIN", "BV"], ["BV", "SB"], ["BV", "CJ"], ["SB", "CJ"], ["CJ", "OR"],
  ["PLO", "BZ"], ["BZ", "FOC"], ["FOC", "BC"], ["BC", "ROM"], ["ROM", "PAS"], ["PAS", "SV"], ["PAS", "IS"],
  ["BZ", "GL"], ["FOC", "GL"],
  ["BUC", "CT"],
  ["BUC", "PT"], ["PT", "DJ"], ["BUC", "DJ"], ["DJ", "TM"], ["TM", "AR"], ["AR", "OR"], ["DJ", "SB"], ["SB", "TM"],
];

const STATION_LABEL_OFFSETS = {
  BUC: [12, 14, "start"],
  PLO: [11, 4, "start"],
  SIN: [-10, 3, "end"],
  BV: [-10, -8, "end"],
  BZ: [10, 12, "start"],
  FOC: [10, 4, "start"],
  BC: [11, 4, "start"],
  ROM: [10, 3, "start"],
  PAS: [-10, -4, "end"],
  IS: [11, 4, "start"],
  SV: [0, -12, "middle"],
  CT: [0, -12, "middle"],
  DJ: [0, 16, "middle"],
  TM: [-12, 12, "end"],
  AR: [-10, -4, "end"],
  CJ: [-10, -9, "end"],
  SB: [-10, 11, "end"],
  GL: [11, 3, "start"],
  OR: [-10, -6, "end"],
  PT: [-10, 11, "end"],
};

function createRomaniaProjection(width, height, padX = 34, padY = 24) {
  const minLon = 20.15;
  const maxLon = 29.85;
  const minLat = 43.55;
  const maxLat = 48.35;
  const cosLat = 0.696;
  const geoW = (maxLon - minLon) * cosLat;
  const geoH = maxLat - minLat;
  const availW = width - padX * 2;
  const availH = height - padY * 2;
  const scale = Math.min(availW / geoW, availH / geoH);
  const offsetX = padX + (availW - geoW * scale) / 2;
  const offsetY = padY + (availH - geoH * scale) / 2;

  return (lon, lat) => [
    offsetX + (lon - minLon) * cosLat * scale,
    offsetY + (maxLat - lat) * scale,
  ];
}

function findCorridorPath(originCode, destCode) {
  if (!originCode || !destCode || originCode === destCode) return [];
  const adj = {};
  RAIL_CORRIDORS.forEach(([a, b]) => {
    if (!adj[a]) adj[a] = [];
    if (!adj[b]) adj[b] = [];
    adj[a].push(b);
    adj[b].push(a);
  });
  const queue = [[originCode]];
  const visited = new Set([originCode]);
  while (queue.length) {
    const path = queue.shift();
    const last = path[path.length - 1];
    if (last === destCode) return path;
    for (const next of adj[last] || []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return [originCode, destCode];
}

function renderCircularGaugeSvg(pct, severityCode = "on_time") {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const r = 30;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped / 100);
  const strokeColor =
    severityCode === "severe" ? "#f87171" : severityCode === "moderate" ? "#fbbf24" : "#34d399";

  return `
    <svg class="prob-gauge-svg" viewBox="0 0 76 76" width="76" height="76" role="img" aria-label="Probabilitate întârziere peste 5 minute: ${clamped}%">
      <circle cx="38" cy="38" r="${r}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="6.5" />
      <circle cx="38" cy="38" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="6.5"
        stroke-linecap="round"
        stroke-dasharray="${circ.toFixed(1)}"
        stroke-dashoffset="${dashOffset.toFixed(1)}"
        transform="rotate(-90 38 38)" />
      <text x="38" y="37" text-anchor="middle" fill="#ffffff" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700">${Math.round(clamped)}%</text>
      <text x="38" y="50" text-anchor="middle" fill="#94a3b8" font-family="Inter, sans-serif" font-size="7.5" font-weight="600">RISC &gt;5m</text>
    </svg>
  `;
}

function renderRomaniaNetworkMap(containerId, stations, stationsFlow = []) {
  const el = document.getElementById(containerId);
  if (!el || !stations || !stations.length) return;

  const width = 640;
  const height = 400;
  const proj = createRomaniaProjection(width, height, 42, 26);

  const flowMap = {};
  (stationsFlow || []).forEach(s => {
    flowMap[s.code] = s;
  });

  const stationMap = {};
  const maxPax = Math.max(...stations.map(s => Number(s.daily_passengers) || 1000), 1);

  stations.forEach(s => {
    const [x, y] = proj(Number(s.lon), Number(s.lat));
    const flow = flowMap[s.code] || null;
    stationMap[s.code] = { ...s, x, y, flow };
  });

  const borderPts = ROMANIA_BORDER_GEO.map(([lon, lat]) => {
    const [x, y] = proj(lon, lat);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  let svg = `<svg class="romania-map-svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Harta rețelei feroviare din România">`;

  // Subtle coordinate graticule
  [44, 46, 48].forEach(lat => {
    const [, y] = proj(20.5, lat);
    svg += `<line x1="22" y1="${y.toFixed(1)}" x2="${width - 22}" y2="${y.toFixed(1)}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 5" stroke-width="1"/>`;
    svg += `<text x="10" y="${(y + 3).toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="8.5" fill="rgba(148,163,184,0.48)">${lat}°N</text>`;
  });
  [22, 26, 28].forEach(lon => {
    const [x] = proj(lon, 45);
    svg += `<line x1="${x.toFixed(1)}" y1="16" x2="${x.toFixed(1)}" y2="${height - 18}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="3 5" stroke-width="1"/>`;
    svg += `<text x="${x.toFixed(1)}" y="${height - 5}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="rgba(148,163,184,0.48)">${lon}°E</text>`;
  });

  // Romania silhouette
  svg += `<polygon points="${borderPts}" fill="#132038" stroke="#334155" stroke-width="1.5" stroke-linejoin="round" />`;

  // Railway trunk corridors
  RAIL_CORRIDORS.forEach(([aCode, bCode]) => {
    const a = stationMap[aCode];
    const b = stationMap[bCode];
    if (!a || !b) return;
    const hot =
      (a.flow && Number(a.flow.avg_delay_min) >= 12) ||
      (b.flow && Number(b.flow.avg_delay_min) >= 12);
    const stroke = hot ? "rgba(251, 191, 36, 0.36)" : "rgba(56, 189, 248, 0.3)";
    svg += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${stroke}" stroke-width="${hot ? 2.1 : 1.5}" stroke-linecap="round" />`;
  });

  // Draw stations (secondary first, monitored hubs on top)
  const orderedStations = Object.values(stationMap).sort((a, b) => (a.flow ? 1 : 0) - (b.flow ? 1 : 0));

  orderedStations.forEach(st => {
    const pax = Number(st.daily_passengers) || 2000;
    const r = st.flow
      ? 5.5 + Math.sqrt(pax / maxPax) * 5.2
      : 4.0 + Math.sqrt(pax / maxPax) * 2.4;

    let color = "#60a5fa";
    let isHot = false;
    if (st.flow) {
      const delay = Number(st.flow.avg_delay_min) || 0;
      if (delay >= 15) {
        color = "#ef4444";
        isHot = true;
      } else if (delay >= 6) {
        color = "#f59e0b";
        isHot = Number(st.flow.congestion_index) >= 65;
      } else {
        color = "#22c55e";
      }
    }

    const [dx, dy, anchor] = STATION_LABEL_OFFSETS[st.code] || [10, 4, "start"];
    const showCode = Boolean(st.flow) || ["GL", "SB", "AR", "PT", "PLO", "SIN"].includes(st.code);

    svg += `<g class="map-station-node" data-station-code="${st.code}" tabindex="0" role="button" aria-label="${st.name}">`;
    if (isHot) {
      svg += `<circle class="map-pulse-ring" cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${(r + 5).toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.6" />`;
    }
    svg += `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${(r + 5).toFixed(1)}" fill="transparent" />`;
    svg += `<circle class="map-node-dot" cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${color}" stroke="#0b1120" stroke-width="1.8" />`;
    if (showCode) {
      svg += `<text x="${(st.x + dx).toFixed(1)}" y="${(st.y + dy).toFixed(1)}" text-anchor="${anchor}" font-family="JetBrains Mono, monospace" font-size="${st.flow ? 9.5 : 8.2}" font-weight="${st.flow ? 700 : 500}" fill="${st.flow ? "#e2e8f0" : "#94a3b8"}" paint-order="stroke" stroke="#0b1120" stroke-width="3">${st.code}</text>`;
    }
    svg += `</g>`;
  });

  svg += `</svg><div class="map-tooltip hidden" id="${containerId}Tooltip" role="tooltip"></div>`;
  el.innerHTML = svg;

  const tooltip = document.getElementById(`${containerId}Tooltip`);
  const showTip = (st, evt) => {
    const flow = st.flow;
    const delayTxt = flow ? `+${Number(flow.avg_delay_min).toFixed(2)} min` : "Nod de tranzit";
    const congTxt = flow ? `${Number(flow.congestion_index).toFixed(1)} / 100` : "Monitorizat";
    const delayCls = !flow
      ? "tip-sky"
      : Number(flow.avg_delay_min) >= 15
      ? "tip-bad"
      : Number(flow.avg_delay_min) >= 6
      ? "tip-warn"
      : "tip-ok";

    tooltip.innerHTML = `
      <div class="tip-head">
        <strong>${st.name}</strong>
        <span class="tip-code mono">${st.code}</span>
      </div>
      <div class="tip-coords mono">${Number(st.lat).toFixed(4)}°N, ${Number(st.lon).toFixed(4)}°E • ${st.region}</div>
      <div class="tip-grid">
        <div><span class="tip-k">Întârziere medie</span><span class="tip-v mono ${delayCls}">${delayTxt}</span></div>
        <div><span class="tip-k">Congestie</span><span class="tip-v mono">${congTxt}</span></div>
        <div><span class="tip-k">Pasageri / zi</span><span class="tip-v mono">${Number(st.daily_passengers).toLocaleString("ro-RO")}</span></div>
        <div><span class="tip-k">Peroane</span><span class="tip-v mono">${st.platforms}</span></div>
      </div>
      ${flow && flow.recommendation ? `<div class="tip-rec">${flow.recommendation}</div>` : ""}
    `;
    tooltip.classList.remove("hidden");

    const rect = el.getBoundingClientRect();
    let left = st.x / width * rect.width + 14;
    let top = st.y / height * rect.height - 16;
    if (evt && evt.clientX) {
      left = evt.clientX - rect.left + 16;
      top = evt.clientY - rect.top - 16;
    }
    const tipW = tooltip.offsetWidth || 240;
    const tipH = tooltip.offsetHeight || 130;
    if (left + tipW > rect.width - 10) left = Math.max(10, left - tipW - 32);
    if (top + tipH > rect.height - 10) top = Math.max(10, rect.height - tipH - 10);
    if (top < 8) top = 8;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  };

  el.querySelectorAll(".map-station-node").forEach(node => {
    const st = stationMap[node.dataset.stationCode];
    if (!st) return;
    node.addEventListener("mouseenter", e => showTip(st, e));
    node.addEventListener("mousemove", e => showTip(st, e));
    node.addEventListener("focus", () => showTip(st, null));
    node.addEventListener("mouseleave", () => tooltip.classList.add("hidden"));
    node.addEventListener("blur", () => tooltip.classList.add("hidden"));
  });
}

function renderRouteCorridorMap(containerId, stations, train, severityCode = "on_time") {
  const el = document.getElementById(containerId);
  if (!el || !stations || !stations.length || !train) return;

  const width = 360;
  const height = 216;
  const proj = createRomaniaProjection(width, height, 22, 16);

  const stationMap = {};
  stations.forEach(s => {
    const [x, y] = proj(Number(s.lon), Number(s.lat));
    stationMap[s.code] = { ...s, x, y };
  });

  const borderPts = ROMANIA_BORDER_GEO.map(([lon, lat]) => {
    const [x, y] = proj(lon, lat);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  const pathCodes = findCorridorPath(train.origin_code, train.destination_code);
  const pathStations = pathCodes.map(c => stationMap[c]).filter(Boolean);
  const accent =
    severityCode === "severe" ? "#f87171" : severityCode === "moderate" ? "#fbbf24" : "#38bdf8";

  let svg = `<svg class="mini-corridor-svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Coridor feroviar ${train.origin_code} - ${train.destination_code}">`;
  svg += `<polygon points="${borderPts}" fill="#132038" stroke="#263652" stroke-width="1.2" stroke-linejoin="round" />`;

  // Faint background network
  RAIL_CORRIDORS.forEach(([aCode, bCode]) => {
    const a = stationMap[aCode];
    const b = stationMap[bCode];
    if (!a || !b) return;
    svg += `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-width="1.1" />`;
  });

  // Subtle context dots for all 20 stations across Romania
  Object.values(stationMap).forEach(st => {
    svg += `<circle cx="${st.x.toFixed(1)}" cy="${st.y.toFixed(1)}" r="2.2" fill="#94a3b8" opacity="0.25" />`;
  });

  // Active corridor glowing path
  if (pathStations.length >= 2) {
    const pts = pathStations.map(s => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(" ");
    svg += `<polyline points="${pts}" fill="none" stroke="${accent}" stroke-width="6" stroke-opacity="0.24" stroke-linecap="round" stroke-linejoin="round" />`;
    svg += `<polyline points="${pts}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`;
    svg += `<polyline class="corridor-flow-line" points="${pts}" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-dasharray="5 9" stroke-linecap="round" stroke-linejoin="round" />`;

    // Intermediate nodes
    pathStations.slice(1, -1).forEach(s => {
      svg += `<circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="2.8" fill="#0b1120" stroke="${accent}" stroke-width="1.6"><title>${s.name} (${s.code})</title></circle>`;
    });
  }

  // Helper to draw bold white code label inside crisp dark pill without clipping SVG bounds
  const drawStationPill = (st, strokeCol, preferTop) => {
    const code = String(st.code || "");
    const pillW = Math.max(32, code.length * 8.2 + 12);
    const pillH = 18;
    const [odx, ody] = STATION_LABEL_OFFSETS[code] || [10, -10];
    let px = st.x + (odx >= 0 ? 9 : -pillW - 9);
    let py = st.y + (preferTop ? -pillH - 7 : ody >= 0 ? 8 : -pillH - 7);
    px = Math.max(6, Math.min(width - pillW - 6, px));
    py = Math.max(6, Math.min(height - pillH - 6, py));
    return `
      <rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pillW.toFixed(1)}" height="${pillH}" rx="5" fill="#0b1120" fill-opacity="0.94" stroke="${strokeCol}" stroke-width="1.25" />
      <text x="${(px + pillW / 2).toFixed(1)}" y="${(py + 12.6).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#ffffff">${code}</text>
    `;
  };

  // Origin & Destination beacons
  const orig = stationMap[train.origin_code];
  const dest = stationMap[train.destination_code];

  if (orig) {
    svg += `<circle class="map-pulse-ring" cx="${orig.x.toFixed(1)}" cy="${orig.y.toFixed(1)}" r="10" fill="none" stroke="#22c55e" stroke-width="1.6" />`;
    svg += `<circle cx="${orig.x.toFixed(1)}" cy="${orig.y.toFixed(1)}" r="6.2" fill="#22c55e" stroke="#0b1120" stroke-width="2"><title>Plecare: ${orig.name} (${orig.code})</title></circle>`;
    svg += drawStationPill(orig, "#22c55e", false);
  }
  if (dest) {
    svg += `<circle class="map-pulse-ring" cx="${dest.x.toFixed(1)}" cy="${dest.y.toFixed(1)}" r="10" fill="none" stroke="${accent}" stroke-width="1.6" />`;
    svg += `<circle cx="${dest.x.toFixed(1)}" cy="${dest.y.toFixed(1)}" r="6.2" fill="${accent}" stroke="#0b1120" stroke-width="2"><title>Destinație: ${dest.name} (${dest.code})</title></circle>`;
    svg += drawStationPill(dest, accent, true);
  }

  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderBarChart(containerId, items, options = {}) {
  const el = document.getElementById(containerId);
  if (!el || !items || !items.length) return;
  const maxVal = options.maxVal || Math.max(...items.map(i => i.value), 1) * 1.15;
  const targetLine = options.targetLine || null;
  const decimals = options.decimals;
  const height = items.length * 42 + 34;
  const width = 520;
  const leftPad = 142;
  const rightPad = 82;
  const barArea = width - leftPad - rightPad;

  const formatVal = v => (decimals != null ? Number(v).toFixed(decimals) : v);

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" style="font-variant-numeric:tabular-nums">`;
  if (targetLine && targetLine <= maxVal) {
    const tx = leftPad + (targetLine / maxVal) * barArea;
    svg += `<line x1="${tx}" y1="12" x2="${tx}" y2="${height - 12}" stroke="#dc2626" stroke-dasharray="4 4" stroke-width="1.4"/>`;
    svg += `<text x="${tx - 5}" y="19" text-anchor="end" fill="#dc2626" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700">PRAG &lt; ${targetLine.toFixed(1)}m</text>`;
  }

  items.forEach((item, idx) => {
    const y = 26 + idx * 42;
    const bw = Math.max(4, (item.value / maxVal) * barArea);
    const fill = item.highlight ? "#1d4ed8" : "#64748b";
    svg += `<text x="${leftPad - 10}" y="${y + 15.5}" text-anchor="end" font-size="11.5" fill="#0f172a" font-weight="${item.highlight ? 700 : 500}">${item.label}</text>`;
    svg += `<rect x="${leftPad}" y="${y}" width="${barArea}" height="23" rx="5" fill="#f1f5f9"/>`;
    svg += `<rect x="${leftPad}" y="${y}" width="${bw}" height="23" rx="5" fill="${fill}" opacity="${item.highlight ? 0.96 : 0.85}"><title>${item.label}: ${formatVal(item.value)}${options.unit || ""}</title></rect>`;
    svg += `<text x="${leftPad + bw + 8}" y="${y + 15.5}" font-family="JetBrains Mono, monospace" font-size="11" fill="#0f172a" font-weight="700">${formatVal(item.value)}${options.unit || ""}</text>`;
  });
  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderParetoChart(containerId, paretoItems) {
  const el = document.getElementById(containerId);
  if (!el || !paretoItems || !paretoItems.length) return;

  const width = 540;
  const height = 272;
  const padL = 38;
  const padR = 46;
  const padT = 34;
  const padB = 60;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const bottomY = padT + chartH;

  const maxShare = Math.max(...paretoItems.map(d => Number(d.error_share_pct) || 0), 14) * 1.28;
  const step = chartW / paretoItems.length;
  const barW = Math.min(38, step * 0.62);

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" style="font-variant-numeric:tabular-nums">`;

  // Legend
  svg += `<rect x="${padL}" y="7" width="10" height="10" rx="2.5" fill="#2563eb"/>`;
  svg += `<text x="${padL + 15}" y="15.5" font-size="10" fill="#475569" font-weight="600">Pondere eroare (%)</text>`;
  svg += `<line x1="${padL + 132}" y1="12" x2="${padL + 148}" y2="12" stroke="#b91c1c" stroke-width="2.2"/>`;
  svg += `<circle cx="${padL + 140}" cy="12" r="3" fill="#b91c1c"/>`;
  svg += `<text x="${padL + 154}" y="15.5" font-size="10" fill="#475569" font-weight="600">Cumulativ Pareto (%)</text>`;

  // Subtle horizontal reference gridlines
  [20, 40, 60, 80, 100].forEach(pct => {
    const gy = bottomY - (pct / 100) * chartH;
    const is80 = pct === 80;
    svg += `<line x1="${padL}" y1="${gy}" x2="${padL + chartW}" y2="${gy}" stroke="${is80 ? "#d97706" : "#e5e7eb"}" ${is80 ? 'stroke-dasharray="4 3" stroke-width="1.25"' : 'stroke-width="1"'}/>`;
    if (pct === 40 || pct === 80 || pct === 100) {
      svg += `<text x="${padL + chartW + 5}" y="${gy + 3}" font-family="JetBrains Mono, monospace" font-size="8.5" fill="${is80 ? "#b45309" : "#94a3b8"}" font-weight="${is80 ? 700 : 500}">${pct}%</text>`;
    }
  });

  // Axes
  svg += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${bottomY}" stroke="#cbd5e1" stroke-width="1"/>`;
  svg += `<line x1="${padL}" y1="${bottomY}" x2="${padL + chartW}" y2="${bottomY}" stroke="#cbd5e1" stroke-width="1"/>`;

  const nodes = paretoItems.map((item, idx) => {
    const share = Number(item.error_share_pct) || 0;
    const cum = Math.min(100, Number(item.cumulative_pct) || 0);
    const cx = padL + idx * step + step / 2;
    const bh = Math.max(4, (share / maxShare) * chartH);
    const by = bottomY - bh;
    const cy = bottomY - (cum / 100.0) * chartH;
    return { item, share, cum, cx, bh, by, cy };
  });

  const getRedLineY = x => {
    if (nodes.length === 1) return nodes[0].cy;
    if (x <= nodes[0].cx) return nodes[0].cy;
    if (x >= nodes[nodes.length - 1].cx) return nodes[nodes.length - 1].cy;
    for (let i = 0; i < nodes.length - 1; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      if (x >= a.cx && x <= b.cx) {
        const t = b.cx === a.cx ? 0 : (x - a.cx) / (b.cx - a.cx);
        return a.cy + t * (b.cy - a.cy);
      }
    }
    return nodes[nodes.length - 1].cy;
  };

  const minDistToRedLine = (cx, baselineY, halfW = 16) => {
    const textCenterY = baselineY - 3;
    let minD = Infinity;
    [-halfW, -halfW * 0.5, 0, halfW * 0.5, halfW].forEach(dx => {
      const d = Math.abs(textCenterY - getRedLineY(cx + dx));
      if (d < minD) minD = d;
    });
    return minD;
  };

  const barLabelMeta = nodes.map(n => {
    const { bh, by, cx } = n;
    const centerBaselineY = by + bh / 2 + 3;
    const topInsideY = by + 13;
    const baseInsideY = bottomY - 6;
    const aboveBarY = by - 6;

    const centerDist = minDistToRedLine(cx, centerBaselineY, 17);
    const topDist = minDistToRedLine(cx, topInsideY, 17);
    const baseDist = minDistToRedLine(cx, baseInsideY, 17);
    const aboveDist = minDistToRedLine(cx, aboveBarY, 17);

    if (bh >= 15 && centerDist < 18 && baseDist >= 14) {
      return { labelY: baseInsideY, labelFill: "#ffffff" };
    }
    if (bh >= 24 && topDist >= 18) {
      return { labelY: topInsideY, labelFill: "#ffffff" };
    }
    if (bh >= 15 && baseDist >= 18) {
      return { labelY: baseInsideY, labelFill: "#ffffff" };
    }
    if (aboveBarY >= padT + 10 && aboveDist >= 18) {
      return { labelY: aboveBarY, labelFill: "#1e3a8a" };
    }

    const candidates = [];
    if (bh >= 15) candidates.push({ labelY: baseInsideY, labelFill: "#ffffff", dist: baseDist });
    if (bh >= 24) candidates.push({ labelY: topInsideY, labelFill: "#ffffff", dist: topDist });
    if (aboveBarY >= padT + 10) candidates.push({ labelY: aboveBarY, labelFill: "#1e3a8a", dist: aboveDist });
    candidates.sort((a, b) => b.dist - a.dist);
    return candidates[0] || { labelY: aboveBarY, labelFill: "#1e3a8a" };
  });

  nodes.forEach((n, idx) => {
    const lm = barLabelMeta[idx];
    const maeTxt = n.item.mae_minutes != null ? `, MAE ${Number(n.item.mae_minutes).toFixed(2)} min` : "";
    const tripsTxt = n.item.trips != null ? `, ${n.item.trips} curse` : "";
    svg += `<rect x="${n.cx - barW / 2}" y="${n.by}" width="${barW}" height="${n.bh}" rx="4" fill="#2563eb" opacity="0.9">`;
    svg += `<title>${n.item.group}: ${n.share.toFixed(1)}% eroare (cumulativ ${n.cum.toFixed(1)}%${maeTxt}${tripsTxt})</title></rect>`;
    svg += `<text x="${n.cx}" y="${lm.labelY}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.6" fill="${lm.labelFill}" font-weight="700">${n.share.toFixed(1)}%</text>`;
    svg += `<text x="${n.cx}" y="${bottomY + 15}" text-anchor="middle" font-size="8.8" fill="#334155" transform="rotate(-18 ${n.cx} ${bottomY + 15})">${n.item.group}</text>`;
  });

  const linePts = nodes.map(n => `${n.cx},${n.cy}`).join(" ");
  svg += `<polyline fill="none" stroke="#b91c1c" stroke-width="2.2" stroke-linejoin="round" points="${linePts}"/>`;

  nodes.forEach((n, idx) => {
    const lm = barLabelMeta[idx];
    const txt = `${Math.round(n.cum)}%`;
    const badgeW = txt.length >= 4 ? 31 : 25;
    const badgeH = 14.5;

    // Lift label to cy - 12 by default and keep badge cleanly above top edge of blue bar
    let cumLabelY = n.cy - 12;
    const badgeBottom = cumLabelY + 4;
    if (badgeBottom > n.by - 2 && n.cy <= n.by + 16) {
      cumLabelY = Math.min(cumLabelY, n.by - 7);
    }

    const tooHigh = cumLabelY - 10 < padT + 2;
    const hitsBarLabel = Math.abs(cumLabelY - lm.labelY) < 17;

    if (tooHigh || hitsBarLabel) {
      const belowY = n.cy + 18;
      if (belowY + 4 < bottomY - 4 && Math.abs(belowY - lm.labelY) >= 16) {
        cumLabelY = belowY;
      } else {
        cumLabelY = Math.max(padT + 12, n.cy - 12);
      }
    }

    const bx = n.cx - badgeW / 2;
    const byRect = cumLabelY - 10.5;

    svg += `<circle cx="${n.cx}" cy="${n.cy}" r="3.8" fill="#b91c1c" stroke="#ffffff" stroke-width="1.6"><title>${n.item.group}: cumulativ ${n.cum.toFixed(1)}% (${n.share.toFixed(1)}% eroare)</title></circle>`;
    svg += `<rect x="${bx.toFixed(1)}" y="${byRect.toFixed(1)}" width="${badgeW}" height="${badgeH}" rx="4" fill="#ffffff" stroke="#dc2626" stroke-width="0.95" />`;
    svg += `<text x="${n.cx}" y="${cumLabelY.toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.2" font-weight="700" fill="#991b1b">${txt}</text>`;
  });

  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderHourlyChart(containerId, hourlyData) {
  const el = document.getElementById(containerId);
  if (!el || !hourlyData || !hourlyData.length) return;
  const width = 520;
  const height = 196;
  const padL = 34, padR = 16, padT = 24, padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxD = Math.max(...hourlyData.map(h => h.avg_delay_min), 10) * 1.18;
  const step = chartW / hourlyData.length;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" style="font-variant-numeric:tabular-nums">`;
  svg += `<line x1="${padL}" y1="${padT + chartH}" x2="${padL + chartW}" y2="${padT + chartH}" stroke="#cbd5e1" stroke-width="1"/>`;

  hourlyData.forEach((item, idx) => {
    const x = padL + idx * step + step * 0.16;
    const w = Math.max(8, step * 0.68);
    const bh = (item.avg_delay_min / maxD) * chartH;
    const y = padT + chartH - bh;
    const isRush = (item.departure_hour >= 6 && item.departure_hour <= 9) || (item.departure_hour >= 16 && item.departure_hour <= 19);
    const color = isRush ? "#d97706" : "#1d4ed8";
    svg += `<rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="3.5" fill="${color}" opacity="0.92">`;
    svg += `<title>Ora ${String(item.departure_hour).padStart(2, "0")}:00 – întârziere medie ${Number(item.avg_delay_min).toFixed(2)} min (${item.trips_count} curse)</title></rect>`;
    svg += `<text x="${x + w / 2}" y="${y - 4}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.2" fill="#0f172a" font-weight="700">${Number(item.avg_delay_min).toFixed(1)}</text>`;
    svg += `<text x="${x + w / 2}" y="${padT + chartH + 15}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#475569">${String(item.departure_hour).padStart(2, "0")}h</text>`;
  });
  svg += `<text x="${padL}" y="13" font-size="10" fill="#475569" font-weight="500">Întârziere medie (min) pe ora plecării • Portocaliu = ore de vârf</text>`;
  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderRecentHistoryChart(containerId, historyItems) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!historyItems || !historyItems.length) {
    el.innerHTML = `<p class="muted small" style="margin:6px 0 0">Nu există suficiente curse recente pentru acest tren.</p>`;
    return;
  }

  const roMonths = ["ian.", "feb.", "mar.", "apr.", "mai", "iun.", "iul.", "aug.", "sep.", "oct.", "nov.", "dec."];
  const shortDate = iso => {
    const p = String(iso || "").split("-");
    if (p.length !== 3) return iso;
    return `${Number(p[2])} ${roMonths[Number(p[1]) - 1] || p[1]}`;
  };

  const width = 460;
  const height = 144;
  const padL = 20, padR = 64, padT = 22, padB = 26;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxVal = Math.max(...historyItems.map(i => Number(i.delay_minutes) || 0), 8) * 1.22;
  const step = chartW / historyItems.length;
  const barW = Math.min(32, step * 0.56);

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Evoluția recentă a întârzierilor" style="font-variant-numeric:tabular-nums">`;
  svg += `<line x1="${padL}" y1="${padT + chartH}" x2="${padL + chartW}" y2="${padT + chartH}" stroke="#cbd5e1" stroke-width="1"/>`;

  const y5 = padT + chartH - (5.0 / maxVal) * chartH;
  const y5Label = Math.min(padT + chartH - 2, Math.max(padT + 9, y5 + 3));
  svg += `<line x1="${padL}" y1="${y5}" x2="${padL + chartW}" y2="${y5}" stroke="#64748b" stroke-dasharray="4 3" stroke-width="1.2"/>`;
  svg += `<text x="${padL + chartW + 6}" y="${y5Label.toFixed(1)}" font-family="JetBrains Mono, monospace" font-size="8.6" fill="#64748b" font-weight="600">Prag 5m</text>`;

  historyItems.forEach((item, idx) => {
    const val = Number(item.delay_minutes) || 0;
    const cx = padL + idx * step + step / 2;
    const bh = Math.max(3, (val / maxVal) * chartH);
    const by = padT + chartH - bh;
    const fill = val <= 5.0 ? "#16a34a" : val <= 15.0 ? "#d97706" : "#dc2626";
    svg += `<rect x="${cx - barW / 2}" y="${by}" width="${barW}" height="${bh}" rx="4" fill="${fill}" opacity="0.92">`;
    svg += `<title>${item.trip_date} (${shortDate(item.trip_date)}): +${val.toFixed(1)} min</title></rect>`;
    svg += `<text x="${cx}" y="${Math.max(12, by - 5)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="#0f172a" font-weight="700">+${val.toFixed(1)}m</text>`;
    svg += `<text x="${cx}" y="${padT + chartH + 15}" text-anchor="middle" font-size="9" fill="#475569">${shortDate(item.trip_date)}</text>`;
  });

  svg += `</svg>`;
  el.innerHTML = svg;
}
