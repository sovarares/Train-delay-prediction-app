/* Grafice SVG pentru comparația modelelor ML, analiza Pareto și profilul orar */

function renderBarChart(containerId, items, options = {}) {
  const el = document.getElementById(containerId);
  if (!el || !items || !items.length) return;
  const maxVal = options.maxVal || Math.max(...items.map(i => i.value), 1) * 1.15;
  const targetLine = options.targetLine || null;
  const decimals = options.decimals;
  const height = items.length * 44 + 36;
  const width = 520;
  const leftPad = 142;
  const rightPad = 78;
  const barArea = width - leftPad - rightPad;

  const formatVal = v => (decimals != null ? Number(v).toFixed(decimals) : v);

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" style="font-variant-numeric:tabular-nums">`;
  if (targetLine && targetLine <= maxVal) {
    const tx = leftPad + (targetLine / maxVal) * barArea;
    svg += `<line x1="${tx}" y1="12" x2="${tx}" y2="${height - 14}" stroke="#b91c1c" stroke-dasharray="4 4" stroke-width="1.4"/>`;
    svg += `<text x="${tx - 5}" y="20" text-anchor="end" fill="#b91c1c" font-size="10" font-weight="700">Prag &lt; ${targetLine.toFixed(1)} min</text>`;
  }

  items.forEach((item, idx) => {
    const y = 28 + idx * 44;
    const bw = Math.max(4, (item.value / maxVal) * barArea);
    const fill = item.highlight ? "#1d4ed8" : "#64748b";
    svg += `<text x="${leftPad - 10}" y="${y + 16}" text-anchor="end" font-size="11.5" fill="#0f172a" font-weight="${item.highlight ? 700 : 500}">${item.label}</text>`;
    svg += `<rect x="${leftPad}" y="${y}" width="${barArea}" height="24" rx="5" fill="#f1f5f9"/>`;
    svg += `<rect x="${leftPad}" y="${y}" width="${bw}" height="24" rx="5" fill="${fill}" opacity="${item.highlight ? 0.96 : 0.85}"/>`;
    svg += `<text x="${leftPad + bw + 8}" y="${y + 16}" font-size="11.5" fill="#0f172a" font-weight="700">${formatVal(item.value)}${options.unit || ""}</text>`;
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

  // Subtle horizontal reference gridlines (20%, 40%, 60%, 80%, 100%)
  [20, 40, 60, 80, 100].forEach(pct => {
    const gy = bottomY - (pct / 100) * chartH;
    const is80 = pct === 80;
    svg += `<line x1="${padL}" y1="${gy}" x2="${padL + chartW}" y2="${gy}" stroke="${is80 ? "#d97706" : "#e5e7eb"}" ${is80 ? 'stroke-dasharray="4 3" stroke-width="1.25"' : 'stroke-width="1"'}/>`;
    if (pct === 40 || pct === 80 || pct === 100) {
      svg += `<text x="${padL + chartW + 5}" y="${gy + 3}" font-size="9" fill="${is80 ? "#b45309" : "#94a3b8"}" font-weight="${is80 ? 700 : 500}">${pct}%</text>`;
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

  // Compute non-overlapping bar labels and cumulative labels
  const barLabelMeta = nodes.map(n => {
    const { bh, by, cy } = n;
    let labelY;
    let labelFill;

    if (bh >= 24 && Math.abs(by + 12 - cy) >= 18) {
      // Crisp white label inside top of bar
      labelY = by + 13;
      labelFill = "#ffffff";
    } else if (bh >= 22 && Math.abs(bottomY - 8 - cy) >= 18) {
      // Crisp white label inside lower part of bar (clear of cumulative line)
      labelY = bottomY - 6;
      labelFill = "#ffffff";
    } else if (Math.abs(by - 7 - cy) >= 18) {
      // Dark blue label above bar
      labelY = by - 6;
      labelFill = "#1e3a8a";
    } else if (bh >= 18) {
      // Centered inside bar
      labelY = by + bh / 2 + 3.5;
      labelFill = "#ffffff";
    } else {
      labelY = by - 6;
      labelFill = "#1e3a8a";
    }
    return { labelY, labelFill };
  });

  // Draw bars & x-axis labels
  nodes.forEach((n, idx) => {
    const lm = barLabelMeta[idx];
    svg += `<rect x="${n.cx - barW / 2}" y="${n.by}" width="${barW}" height="${n.bh}" rx="4" fill="#2563eb" opacity="0.9">`;
    svg += `<title>${n.item.group}: ${n.share}% eroare (cumulativ ${n.cum}%)</title></rect>`;
    svg += `<text x="${n.cx}" y="${lm.labelY}" text-anchor="middle" font-size="9" fill="${lm.labelFill}" font-weight="700">${n.share.toFixed(1)}%</text>`;
    svg += `<text x="${n.cx}" y="${bottomY + 15}" text-anchor="middle" font-size="8.8" fill="#334155" transform="rotate(-18 ${n.cx} ${bottomY + 15})">${n.item.group}</text>`;
  });

  // Draw cumulative polyline
  const linePts = nodes.map(n => `${n.cx},${n.cy}`).join(" ");
  svg += `<polyline fill="none" stroke="#b91c1c" stroke-width="2.2" stroke-linejoin="round" points="${linePts}"/>`;

  // Draw nodes & haloed cumulative percentage labels without overlap
  nodes.forEach((n, idx) => {
    const lm = barLabelMeta[idx];
    let cumLabelY = n.cy - 9;
    const tooHigh = cumLabelY < padT + 8;
    const hitsBarLabel = Math.abs(cumLabelY - lm.labelY) < 16;

    if (tooHigh || hitsBarLabel) {
      const belowY = n.cy + 15;
      if (belowY < bottomY - 4 && Math.abs(belowY - lm.labelY) >= 14) {
        cumLabelY = belowY;
      } else {
        cumLabelY = Math.max(padT + 8, n.cy - 10);
      }
    }

    svg += `<circle cx="${n.cx}" cy="${n.cy}" r="3.8" fill="#b91c1c" stroke="#ffffff" stroke-width="1.6"/>`;
    svg += `<text x="${n.cx}" y="${cumLabelY}" text-anchor="middle" font-size="8.6" font-weight="700" fill="#991b1b" paint-order="stroke" stroke="#ffffff" stroke-width="3.5" stroke-linejoin="round">${Math.round(n.cum)}%</text>`;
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
    svg += `<title>Ora ${String(item.departure_hour).padStart(2, "0")}:00 – ${item.avg_delay_min} min</title></rect>`;
    svg += `<text x="${x + w / 2}" y="${y - 4}" text-anchor="middle" font-size="8.5" fill="#0f172a" font-weight="600">${Number(item.avg_delay_min).toFixed(1)}</text>`;
    svg += `<text x="${x + w / 2}" y="${padT + chartH + 15}" text-anchor="middle" font-size="9" fill="#475569">${String(item.departure_hour).padStart(2, "0")}h</text>`;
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

  const width = 480;
  const height = 148;
  const padL = 28, padR = 56, padT = 22, padB = 28;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const maxVal = Math.max(...historyItems.map(i => Number(i.delay_minutes) || 0), 8) * 1.2;
  const step = chartW / historyItems.length;
  const barW = Math.min(34, step * 0.56);

  let svg = `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Evoluția recentă a întârzierilor" style="font-variant-numeric:tabular-nums">`;
  svg += `<line x1="${padL}" y1="${padT + chartH}" x2="${padL + chartW}" y2="${padT + chartH}" stroke="#cbd5e1" stroke-width="1"/>`;

  const y5 = padT + chartH - (5.0 / maxVal) * chartH;
  svg += `<line x1="${padL}" y1="${y5}" x2="${padL + chartW}" y2="${y5}" stroke="#64748b" stroke-dasharray="4 3" stroke-width="1.2"/>`;
  svg += `<text x="${padL + chartW + 6}" y="${y5 + 3}" font-size="9.5" fill="#64748b" font-weight="600">Prag 5m</text>`;

  historyItems.forEach((item, idx) => {
    const val = Number(item.delay_minutes) || 0;
    const cx = padL + idx * step + step / 2;
    const bh = Math.max(3, (val / maxVal) * chartH);
    const by = padT + chartH - bh;
    const fill = val <= 5.0 ? "#16a34a" : val <= 15.0 ? "#d97706" : "#dc2626";
    svg += `<rect x="${cx - barW / 2}" y="${by}" width="${barW}" height="${bh}" rx="4" fill="${fill}" opacity="0.9">`;
    svg += `<title>${shortDate(item.trip_date)}: +${val.toFixed(1)} min</title></rect>`;
    svg += `<text x="${cx}" y="${Math.max(12, by - 5)}" text-anchor="middle" font-size="9.5" fill="#0f172a" font-weight="700">+${val.toFixed(1)}m</text>`;
    svg += `<text x="${cx}" y="${padT + chartH + 16}" text-anchor="middle" font-size="9.5" fill="#475569">${shortDate(item.trip_date)}</text>`;
  });

  svg += `</svg>`;
  el.innerHTML = svg;
}
