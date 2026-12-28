/* Grafice SVG interactive fără dependențe externe (funcționează 100% și offline). */

function renderBarChart(containerId, items, options = {}) {
  const el = document.getElementById(containerId);
  if (!el || !items || !items.length) return;
  const maxVal = options.maxVal || Math.max(...items.map(i => i.value), 1) * 1.15;
  const targetLine = options.targetLine || null;
  const height = items.length * 44 + 34;
  const width = 520;
  const leftPad = 190;
  const rightPad = 65;
  const barArea = width - leftPad - rightPad;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">`;
  if (targetLine && targetLine <= maxVal) {
    const tx = leftPad + (targetLine / maxVal) * barArea;
    svg += `<line x1="${tx}" y1="10" x2="${tx}" y2="${height - 18}" stroke="#dc2626" stroke-dasharray="4 4" stroke-width="1.5"/>`;
    svg += `<text x="${tx + 4}" y="20" fill="#dc2626" font-size="10" font-weight="700">Țintă &lt; ${targetLine} min</text>`;
  }

  items.forEach((item, idx) => {
    const y = 26 + idx * 44;
    const bw = Math.max(4, (item.value / maxVal) * barArea);
    const fill = item.highlight ? "#2563eb" : "#64748b";
    svg += `<text x="${leftPad - 8}" y="${y + 16}" text-anchor="end" font-size="11.5" fill="#0f172a" font-weight="${item.highlight ? 700 : 500}">${item.label}</text>`;
    svg += `<rect x="${leftPad}" y="${y}" width="${bw}" height="24" rx="5" fill="${fill}" opacity="0.92"/>`;
    svg += `<text x="${leftPad + bw + 6}" y="${y + 16}" font-size="11.5" fill="#0f172a" font-weight="700">${item.value}${options.unit || ""}</text>`;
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
  const barW = step * 0.58;

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img">`;
  // Axe
  svg += `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + chartH}" stroke="#cbd5e1"/>`;
  svg += `<line x1="${padL}" y1="${padT + chartH}" x2="${padL + chartW}" y2="${padT + chartH}" stroke="#cbd5e1"/>`;
  // Linie referinta 80% Pareto
  const y80 = padT + chartH - (0.8 * chartH);
  svg += `<line x1="${padL}" y1="${y80}" x2="${padL + chartW}" y2="${y80}" stroke="#d97706" stroke-dasharray="4 4" stroke-width="1.2"/>`;
  svg += `<text x="${padL + chartW + 3}" y="${y80 + 3}" font-size="9.5" fill="#d97706" font-weight="700">80%</text>`;

  const linePts = [];
  paretoItems.forEach((item, idx) => {
    const cx = padL + idx * step + step / 2;
    const bh = (item.error_share_pct / maxShare) * chartH;
    const by = padT + chartH - bh;
    svg += `<rect x="${cx - barW / 2}" y="${by}" width="${barW}" height="${bh}" rx="4" fill="#3b82f6" opacity="0.88"/>`;
    svg += `<text x="${cx}" y="${by - 4}" text-anchor="middle" font-size="9.5" fill="#1e3a8a" font-weight="700">${item.error_share_pct}%</text>`;
    svg += `<text x="${cx}" y="${padT + chartH + 14}" text-anchor="middle" font-size="9" fill="#334155" transform="rotate(-18 ${cx} ${padT + chartH + 14})">${item.group}</text>`;

    const cy = padT + chartH - (Math.min(100, item.cumulative_pct) / 100.0) * chartH;
    linePts.push(`${cx},${cy}`);
  });

  svg += `<polyline fill="none" stroke="#dc2626" stroke-width="2.2" points="${linePts.join(" ")}"/>`;
  paretoItems.forEach((item, idx) => {
    const [cx, cy] = linePts[idx].split(",");
    svg += `<circle cx="${cx}" cy="${cy}" r="3.4" fill="#dc2626"/>`;
  });
  svg += `<text x="${padL}" y="14" font-size="10" fill="#334155">Bare: pondere eroare (%) • Linie roșie: cumulativ Pareto (%)</text>`;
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
    const color = isRush ? "#d97706" : "#2563eb";
    svg += `<rect x="${x}" y="${y}" width="${w}" height="${bh}" rx="3" fill="${color}"/>`;
    svg += `<text x="${x + w / 2}" y="${y - 3}" text-anchor="middle" font-size="8.5" fill="#0f172a">${item.avg_delay_min}</text>`;
    svg += `<text x="${x + w / 2}" y="${padT + chartH + 14}" text-anchor="middle" font-size="9" fill="#475569">${String(item.departure_hour).padStart(2, "0")}h</text>`;
  });
  svg += `<text x="${padL}" y="12" font-size="10" fill="#475569">Întârziere medie (min) pe oră plecare • Portocaliu = ore de vârf</text>`;
  svg += `</svg>`;
  el.innerHTML = svg;
}
