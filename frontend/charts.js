/* Grafice SVG pentru comparația modelelor ML, analiza Pareto și profilul orar */

function renderBarChart(containerId, items, options = {}) {
  const el = document.getElementById(containerId);
  if (!el || !items || !items.length) return;
  const maxVal = options.maxVal || Math.max(...items.map(i => i.value), 1) * 1.15;
  const targetLine = options.targetLine || null;
  const height = items.length * 44 + 34;
  const width = 520;
  const leftPad = 140;
  const rightPad = 75;
  const barArea = width - leftPad - rightPad;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">`;
  if (targetLine && targetLine <= maxVal) {
    const tx = leftPad + (targetLine / maxVal) * barArea;
    svg += `<line x1="${tx}" y1="10" x2="${tx}" y2="${height - 16}" stroke="#b91c1c" stroke-dasharray="4 4" stroke-width="1.5"/>`;
    svg += `<text x="${tx - 4}" y="20" text-anchor="end" fill="#b91c1c" font-size="10" font-weight="700">Prag &lt; ${targetLine} min</text>`;
  }

  items.forEach((item, idx) => {
    const y = 26 + idx * 44;
    const bw = Math.max(4, (item.value / maxVal) * barArea);
    const fill = item.highlight ? "#1d4ed8" : "#64748b";
    svg += `<text x="${leftPad - 10}" y="${y + 16}" text-anchor="end" font-size="11.5" fill="#0f172a" font-weight="${item.highlight ? 700 : 500}">${item.label}</text>`;
    svg += `<rect x="${leftPad}" y="${y}" width="${bw}" height="24" rx="5" fill="${fill}" opacity="0.92"/>`;
    svg += `<text x="${leftPad + bw + 7}" y="${y + 16}" font-size="11.5" fill="#0f172a" font-weight="700">${item.value}${options.unit || ""}</text>`;
  });
  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderParetoChart(containerId, paretoItems) {
  const el = document.getElementById(containerId);
  if (!el || !paretoItems || !paretoItems.length) return;
  const width = 540;
  const height = 240;
  const padL = 42, padR = 42, padT = 22, padB = 56;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxShare = Math.max(...paretoItems.map(d => d.error_share_pct), 20) * 1.15;
  const step = chartW / paretoItems.length;
  const barW = step * 0.56;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">`;
  svg += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + chartH}" stroke="#cbd5e1"/>`;
  svg += `<line x1="${padL}" y1="${padT + chartH}" x2="${padL + chartW}" y2="${padT + chartH}" stroke="#cbd5e1"/>`;

  const y80 = padT + chartH - (0.8 * chartH);
  svg += `<line x1="${padL}" y1="${y80}" x2="${padL + chartW}" y2="${y80}" stroke="#b45309" stroke-dasharray="4 4" stroke-width="1.2"/>`;
  svg += `<text x="${padL + chartW + 4}" y="${y80 + 3}" font-size="9.5" fill="#b45309" font-weight="700">80%</text>`;

  const linePts = [];
  paretoItems.forEach((item, idx) => {
    const cx = padL + idx * step + step / 2;
    const bh = (item.error_share_pct / maxShare) * chartH;
    const by = padT + chartH - bh;
    svg += `<rect x="${cx - barW / 2}" y="${by}" width="${barW}" height="${bh}" rx="4" fill="#2563eb" opacity="0.88"/>`;
    svg += `<text x="${cx}" y="${by - 4}" text-anchor="middle" font-size="9.5" fill="#1e3a8a" font-weight="700">${item.error_share_pct}%</text>`;
    svg += `<text x="${cx}" y="${padT + chartH + 14}" text-anchor="middle" font-size="9" fill="#334155" transform="rotate(-18 ${cx} ${padT + chartH + 14})">${item.group}</text>`;

    const cy = padT + chartH - (Math.min(100, item.cumulative_pct) / 100.0) * chartH;
    linePts.push(`${cx},${cy}`);
  });

  svg += `<polyline fill="none" stroke="#b91c1c" stroke-width="2.2" points="${linePts.join(" ")}"/>`;
  paretoItems.forEach((_, idx) => {
    const [cx, cy] = linePts[idx].split(",");
    svg += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#b91c1c"/>`;
  });
  svg += `<text x="${padL}" y="14" font-size="10" fill="#475569">Bare: pondere eroare (%) • Linie roșie: cumulativ Pareto (%)</text>`;
  svg += `</svg>`;
  el.innerHTML = svg;
}

function renderHourlyChart(containerId, hourlyData) {
  const el = document.getElementById(containerId);
  if (!el || !hourlyData || !hourlyData.length) return;
  const width = 520;
  const height = 190;
  const padL = 36, padR = 16, padT = 18, padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxD = Math.max(...hourlyData.map(h => h.avg_delay_min), 10) * 1.15;
  const step = chartW / hourlyData.length;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">`;
  hourlyData.forEach((item, idx) => {
    const x = padL + idx * step + step * 0.15;
    const w = Math.max(8, step * 0.7);
    const bh = (item.avg_delay_min / maxD) * chartH;
    const y = padT + chartH - bh;
    const isRush = (item.departure_hour >= 6 && item.departure_hour <= 9) || (item.departure_hour >= 16 && item.departure_hour <= 19);
    const color = isRush ? "#d97706" : "#1d4ed8";
    svg += `<rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="3" fill="${color}"/>`;
    svg += `<text x="${x + w / 2}" y="${y - 3}" text-anchor="middle" font-size="8.5" fill="#0f172a">${item.avg_delay_min}</text>`;
    svg += `<text x="${x + w / 2}" y="${padT + chartH + 14}" text-anchor="middle" font-size="9" fill="#475569">${String(item.departure_hour).padStart(2, "0")}h</text>`;
  });
  svg += `<text x="${padL}" y="12" font-size="10" fill="#475569">Întârziere medie (min) pe ora plecării • Portocaliu = ore de vârf</text>`;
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

  const width = 480;
  const height = 144;
  const padL = 32, padR = 54, padT = 20, padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxVal = Math.max(...historyItems.map(i => Number(i.delay_minutes) || 0), 8) * 1.18;
  const step = chartW / historyItems.length;
  const barW = Math.min(34, step * 0.56);

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Evoluția recentă a întârzierilor">`;
  svg += `<line x1="${padL}" y1="${padT + chartH}" x2="${padL + chartW}" y2="${padT + chartH}" stroke="#cbd5e1" stroke-width="1"/>`;

  // Linia pragului de 5 minute
  const y5 = padT + chartH - (5.0 / maxVal) * chartH;
  svg += `<line x1="${padL}" y1="${y5}" x2="${padL + chartW}" y2="${y5}" stroke="#64748b" stroke-dasharray="4 3" stroke-width="1.2"/>`;
  svg += `<text x="${padL + chartW + 5}" y="${y5 + 3}" font-size="9.5" fill="#64748b" font-weight="600">Prag 5m</text>`;

  historyItems.forEach((item, idx) => {
    const val = Number(item.delay_minutes) || 0;
    const cx = padL + idx * step + step / 2;
    const bh = Math.max(3, (val / maxVal) * chartH);
    const by = padT + chartH - bh;
    const fill = val <= 5.0 ? "#16a34a" : val <= 15.0 ? "#d97706" : "#dc2626";
    svg += `<rect x="${cx - barW / 2}" y="${by}" width="${barW}" height="${bh}" rx="4" fill="${fill}" opacity="0.88">`;
    svg += `<title>${shortDate(item.trip_date)}: +${val.toFixed(1)} min</title></rect>`;
    svg += `<text x="${cx}" y="${Math.max(11, by - 4)}" text-anchor="middle" font-size="9.5" fill="#0f172a" font-weight="700">+${val.toFixed(1)}m</text>`;
    svg += `<text x="${cx}" y="${padT + chartH + 15}" text-anchor="middle" font-size="9.5" fill="#475569">${shortDate(item.trip_date)}</text>`;
  });

  svg += `</svg>`;
  el.innerHTML = svg;
}
