(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const tip = $("#tip");
  const rp = v => v == null ? "-" : "Rp" + Math.round(v).toLocaleString("id-ID");
  const num = v => v == null ? "-" : Math.round(v).toLocaleString("id-ID");

  let D = null;
  let state = {
    jenis: "kafe",
    segmen: "umum",
    selectedKec: "Tembalang",
    weights: { kepadatan: 0.25, kompetitor_inv: 0.20, aksesibilitas: 0.25, daya_beli: 0.30 },
    thrHijau: 65,
    thrKuning: 40,
    biz: {
      modal_sewa: 65000000,
      harga_rata_porsi: 28000,
      margin_kotor: 0.62,
      gaji_bulanan: 12000000,
      biaya_lain_bulanan: 4500000,
      biaya_renovasi_alat: 85000000,
      tangkapan_pasar: 0.0008,
      hari_buka: 28
    }
  };

  function showTip(e, html) {
    tip.innerHTML = html;
    tip.style.opacity = 1;
    tip.style.left = Math.min(window.innerWidth - 270, e.clientX + 12) + "px";
    tip.style.top = Math.max(10, e.clientY - 12) + "px";
  }
  function hideTip() { tip.style.opacity = 0; }

  $("#themeBtn").onclick = () => {
    const r = document.documentElement;
    r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark";
  };

  $$("#nav button").forEach(b => {
    b.onclick = () => {
      $$("#nav button").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
      $$(".view").forEach(v => v.classList.remove("on"));
      $("#" + b.dataset.tab).classList.add("on");
      window.scrollTo(0, 0);
    };
  });

  function computeScore(row) {
    const w = state.weights;
    const wTot = (w.kepadatan + w.kompetitor_inv + w.aksesibilitas + w.daya_beli) || 1;
    const base = (
      w.kepadatan * row.idx_kepadatan +
      w.kompetitor_inv * row["idx_komp_inv_" + state.jenis] +
      w.aksesibilitas * row.idx_akses +
      w.daya_beli * row.idx_daya_beli
    ) / wTot;

    const segCfg = D.config.bobot_segmen[state.segmen];
    let bonus = 0, wSeg = 0;
    if (segCfg.bonus_kampus > 0) { bonus = row.idx_kampus; wSeg = segCfg.bonus_kampus; }
    else if (segCfg.bonus_kantor_industri > 0) { bonus = row.idx_kantor_industri; wSeg = segCfg.bonus_kantor_industri; }
    return Math.max(0, Math.min(100, +(((1 - wSeg) * base + wSeg * bonus).toFixed(1))));
  }

  function catOf(score) {
    if (score >= state.thrHijau) return { cls: "g", label: "Potensial", fill: "var(--g)", bar: "var(--g)" };
    if (score >= state.thrKuning) return { cls: "y", label: "Sedang", fill: "url(#pat-yellow)", bar: "var(--y)" };
    return { cls: "r", label: "Jenuh/Rendah", fill: "url(#pat-red)", bar: "var(--r)" };
  }

  function renderWeightSliders() {
    const items = [
      ["kepadatan", "Kepadatan Penduduk"],
      ["kompetitor_inv", "Kompetitor (Terbalik)"],
      ["aksesibilitas", "Aksesibilitas"],
      ["daya_beli", "Daya Beli Proksi"]
    ];
    $("#weightSliders").innerHTML = items.map(([k, lbl]) => `
      <div class="sl">
        <label for="w_${k}">${lbl} <span>${Math.round(state.weights[k] * 100)}%</span></label>
        <input type="range" id="w_${k}" min="0" max="1" step="0.05" value="${state.weights[k]}">
      </div>
    `).join("");
    items.forEach(([k]) => {
      $("#w_" + k).oninput = e => {
        state.weights[k] = +e.target.value;
        e.target.previousElementSibling.querySelector("span").textContent = Math.round(state.weights[k] * 100) + "%";
        renderAll();
      };
    });
  }

  function renderDescriptive(scored) {
    const top = scored[0], bot = scored[scored.length - 1];
    const totalPop = scored.reduce((s, r) => s + (r.penduduk || 0), 0);
    const totalKomp = scored.reduce((s, r) => s + r["komp_" + state.jenis], 0);
    const totalUmkm = scored.reduce((s, r) => s + (r.jumlah_umkm || 0), 0);

    $("#descConcl").textContent = `Untuk ${D.config.bobot_dasar[state.jenis].label} (segmen ${D.config.bobot_segmen[state.segmen].label}), ${top.kecamatan} menempati peringkat #1 dengan skor ${top.skor}, sedangkan ${bot.kecamatan} terendah (${bot.skor}).`;

    $("#descKpis").innerHTML = `
      <div class="kpi"><b>${top.kecamatan} (${top.skor})</b><span>Kecamatan paling potensial</span></div>
      <div class="kpi"><b>${num(totalPop)}</b><span>Total penduduk (16 kecamatan)</span></div>
      <div class="kpi"><b>${num(totalUmkm)}</b><span>Total estimasi UMKM</span></div>
      <div class="kpi"><b>${totalKomp}</b><span>Kompetitor sejenis (OSM)</span></div>
    `;

    const { width, height, polygons } = D.svg;
    const byKec = Object.fromEntries(scored.map(r => [r.kecamatan, r]));
    let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Peta skor kelayakan 16 kecamatan Kota Semarang">
      <defs>
        <pattern id="pat-yellow" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="var(--y)" opacity="0.72"/>
          <line x1="0" y1="0" x2="0" y2="8" stroke="#fff" stroke-width="2" opacity="0.55"/>
        </pattern>
        <pattern id="pat-red" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill="var(--r)" opacity="0.82"/>
          <circle cx="3.5" cy="3.5" r="1.4" fill="#fff" opacity="0.65"/>
        </pattern>
      </defs>`;
    polygons.forEach(p => {
      const r = byKec[p.kecamatan], cat = catOf(r.skor);
      svg += `<path class="kec-poly${p.kecamatan === state.selectedKec ? " sel" : ""}" data-kec="${p.kecamatan}" d="${p.d}" fill="${cat.fill}" tabindex="0" role="button" aria-label="${p.kecamatan}, skor ${r.skor}, ${cat.label}"/>`;
    });
    polygons.forEach(p => {
      svg += `<text x="${p.cx}" y="${p.cy}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)" style="pointer-events:none;paint-order:stroke;stroke:var(--panel);stroke-width:3px">${p.kecamatan.replace("Semarang ", "Smg ")}</text>`;
    });
    svg += `</svg>`;
    $("#mapBox").innerHTML = svg;

    $$(".kec-poly").forEach(el => {
      const kec = el.dataset.kec, r = byKec[kec], cat = catOf(r.skor);
      el.onmousemove = e => showTip(e, `<b>${kec}</b><br>Skor: <b>${r.skor}</b> (${cat.label})<br>Kepadatan: ${num(r.kepadatan_per_km2)}/km²<br>Kompetitor sejenis: ${r["komp_" + state.jenis]}<br>Sewa median: ${rp(r.sewa_median_tahun)}/thn`);
      el.onmouseleave = hideTip;
      el.onclick = () => { state.selectedKec = kec; $("#selKec").value = kec; renderAll(); };
      el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); state.selectedKec = kec; $("#selKec").value = kec; renderAll(); } };
    });

    $("#mapLegend").innerHTML = `
      <span class="leg-item"><span class="swatch" style="background:var(--g)"></span>Potensial (&ge; ${state.thrHijau})</span>
      <span class="leg-item"><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--y),var(--y) 4px,#fff 4px,#fff 6px)"></span>Sedang (${state.thrKuning}–${state.thrHijau - 1})</span>
      <span class="leg-item"><span class="swatch" style="background:radial-gradient(#fff 1.5px,var(--r) 1.5px);background-size:6px 6px"></span>Jenuh/Rendah (&lt; ${state.thrKuning})</span>
    `;

    const rankIdx = scored.findIndex(r => r.kecamatan === state.selectedKec);
    const det = scored[rankIdx >= 0 ? rankIdx : 0];
    const detCat = catOf(det.skor);
    const ratio = det["rasio_penduduk_komp_" + state.jenis];
    $("#detailPanel").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span class="pill ${detCat.cls}">${detCat.label}</span>
        <span style="font-size:13px;font-weight:700;color:var(--mut)">Peringkat #${rankIdx + 1} dari 16</span>
      </div>
      <h2 style="margin-top:8px;font-size:22px">${det.kecamatan}</h2>
      <div style="font-size:30px;font-weight:800;margin:2px 0 10px">${det.skor} <span style="font-size:14px;font-weight:500;color:var(--mut)">/ 100</span></div>
      <table>
        <tr><td>Penduduk / Kepadatan</td><td class="r"><b>${num(det.penduduk)}</b> (${num(det.kepadatan_per_km2)}/km²)</td></tr>
        <tr><td>Kompetitor Sejenis (OSM)</td><td class="r"><b>${det["komp_" + state.jenis]}</b> (1 : ${num(ratio)} jiwa)</td></tr>
        <tr><td>Halte BRT / Stasiun</td><td class="r">${det.osm_halte_stasiun} titik</td></tr>
        <tr><td>Kampus &amp; Kantor/Industri</td><td class="r">${det.osm_kampus} kampus · ${det.osm_kantor_industri} kantor</td></tr>
        <tr><td>Bank &amp; Retail (Proksi)</td><td class="r">${det.osm_bank} bank · ${det.osm_retail_modern} retail</td></tr>
        <tr><td>Estimasi UMKM</td><td class="r">${num(det.jumlah_umkm)} unit</td></tr>
        <tr><td>Sewa Ruko Median/Thn</td><td class="r"><b>${rp(det.sewa_median_tahun)}</b></td></tr>
      </table>
    `;

    $("#rankTable tbody").innerHTML = scored.map((r, i) => {
      const c = catOf(r.skor);
      return `<tr class="click${r.kecamatan === state.selectedKec ? " active-row" : ""}" data-kec="${r.kecamatan}">
        <td>${i + 1}</td>
        <td><b>${r.kecamatan}</b></td>
        <td><span class="mini-bar"><i style="width:${r.skor}%;background:${c.bar}"></i></span><b>${r.skor}</b></td>
        <td><span class="pill ${c.cls}">${c.label}</span></td>
        <td class="r">${num(r.kepadatan_per_km2)}</td>
        <td class="r">${r["komp_" + state.jenis]}</td>
        <td class="r">${r.osm_halte_stasiun}</td>
        <td class="r">${num(r.jumlah_umkm)}</td>
        <td class="r">${rp(r.sewa_median_tahun)}</td>
      </tr>`;
    }).join("");
    $$("#rankTable tr.click").forEach(tr => {
      tr.onclick = () => { state.selectedKec = tr.dataset.kec; $("#selKec").value = tr.dataset.kec; renderAll(); };
    });
  }

  function renderDiagnostics(scored) {
    const det = scored.find(r => r.kecamatan === state.selectedKec) || scored[0];
    $("#diagKecName").textContent = det.kecamatan;

    const vars = [
      ["Kepadatan Penduduk", det.idx_kepadatan, "var(--r)"],
      ["Kompetitor (Terbalik)", det["idx_komp_inv_" + state.jenis], "var(--b)"],
      ["Aksesibilitas", det.idx_akses, "var(--g)"],
      ["Daya Beli Proksi", det.idx_daya_beli, "var(--y)"],
      ["Kampus (Segmen Mhs)", det.idx_kampus, "#7c3aed"],
      ["Kantor & Industri", det.idx_kantor_industri, "#0891b2"]
    ];
    const strongest = [...vars.slice(0, 4)].sort((a, b) => b[1] - a[1])[0];
    const weakest = [...vars.slice(0, 4)].sort((a, b) => a[1] - b[1])[0];
    $("#diagConcl").textContent = `Pada ${det.kecamatan} (skor ${det.skor}), pendorong terkuat adalah ${strongest[0]} (${strongest[1].toFixed(1)}) dan faktor paling menahan adalah ${weakest[0]} (${weakest[1].toFixed(1)}).`;
    $("#diagExplain").textContent = `Rasio kejenuhan ${det.kecamatan}: 1 kompetitor sejenis melayani sekitar ${num(det["rasio_penduduk_komp_" + state.jenis])} penduduk.`;

    const W = 460, rowH = 30, padL = 150, padR = 45, H = vars.length * rowH + 14;
    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
    vars.forEach(([lbl, val, col], i) => {
      const y = 8 + i * rowH, bw = (val / 100) * (W - padL - padR);
      svg += `<text x="${padL - 8}" y="${y + 17}" text-anchor="end" font-size="12" fill="var(--ink)">${lbl}</text>`;
      svg += `<rect x="${padL}" y="${y + 4}" width="${W - padL - padR}" height="18" rx="4" fill="var(--bg)"/>`;
      svg += `<rect x="${padL}" y="${y + 4}" width="${bw}" height="18" rx="4" fill="${col}"/>`;
      svg += `<text x="${padL + bw + 6}" y="${y + 17}" font-size="11.5" font-weight="700" fill="var(--mut)">${val.toFixed(1)}</text>`;
    });
    svg += `</svg>`;
    $("#decompChart").innerHTML = svg;

    const sens = [...D.diagnostics.sensitivity].sort((a, b) => a.rank_median - b.rank_median);
    const SW = 460, sH = sens.length * 20 + 28, sPadL = 125, sPadR = 20;
    const xS = r => sPadL + ((r - 1) / 15) * (SW - sPadL - sPadR);
    let sSvg = `<svg viewBox="0 0 ${SW} ${sH}" style="width:100%;height:auto">`;
    [1, 5, 10, 16].forEach(rk => {
      sSvg += `<text x="${xS(rk)}" y="12" text-anchor="middle" font-size="10" fill="var(--mut)">#${rk}</text>`;
    });
    sens.forEach((s, i) => {
      const y = 20 + i * 20;
      sSvg += `<text x="${sPadL - 6}" y="${y + 12}" text-anchor="end" font-size="10.5" fill="var(--ink)">${s.kecamatan}</text>`;
      sSvg += `<line x1="${xS(s.rank_min)}" y1="${y + 8}" x2="${xS(s.rank_max)}" y2="${y + 8}" stroke="var(--b)" stroke-width="3.5" opacity="0.4"/>`;
      sSvg += `<circle cx="${xS(s.rank_median)}" cy="${y + 8}" r="4.2" fill="var(--b)"/>`;
    });
    sSvg += `</svg>`;
    $("#sensChart").innerHTML = sSvg;

    const cv = D.diagnostics.corr_vars, cm = D.diagnostics.correlations;
    const lblMap = { idx_kepadatan: "Kepadatan", idx_akses: "Akses", idx_daya_beli: "Daya Beli", idx_kampus: "Kampus", idx_kantor_industri: "Kantor", komp_total_fb: "Komp F&B" };
    let tbl = `<table><thead><tr><th>Variabel</th>${cv.map(v => `<th class="r">${lblMap[v] || v}</th>`).join("")}</tr></thead><tbody>`;
    cv.forEach(r => {
      tbl += `<tr><td><b>${lblMap[r] || r}</b></td>${cv.map(c => {
        const val = cm[r][c];
        const bg = r === c ? "transparent" : val > 0.4 ? "var(--gs)" : val < -0.4 ? "var(--rs)" : "transparent";
        return `<td class="r" style="background:${bg}">${val}</td>`;
      }).join("")}</tr>`;
    });
    tbl += `</tbody></table>`;
    $("#corrTable").innerHTML = tbl;
  }

  function renderPredictive() {
    const p = D.projections;
    const item = p.items.find(x => x.kecamatan === state.selectedKec) || p.items[0];
    $("#predKecName").textContent = item.kecamatan;

    const avgMapeLin = (p.items.reduce((s, x) => s + x.mape_linear, 0) / p.items.length).toFixed(2);
    const avgMapeNaive = (p.items.reduce((s, x) => s + x.mape_naive, 0) / p.items.length).toFixed(2);
    $("#predConcl").textContent = `Proyeksi tren linear penduduk rata-rata hanya meleset ${avgMapeLin}% (MAPE) pada uji mundur tahun terakhir, lebih akurat dibanding pembanding naif (${avgMapeNaive}%).`;

    // Chart for selected kecamatan: 2024 + 2025..2027
    const yrs = [item.last_year, ...item.proj_years];
    const pops = [item.last_pop, ...item.proj_pop];
    const err = item.mape_linear / 100;
    const loP = pops.map((v, i) => i === 0 ? v : v * (1 - err * i));
    const hiP = pops.map((v, i) => i === 0 ? v : v * (1 + err * i));
    const mn = Math.min(...loP) * 0.985, mx = Math.max(...hiP) * 1.015;
    const W = 460, H = 220, pL = 62, pR = 20, pT = 18, pB = 30;
    const x = i => pL + i * (W - pL - pR) / (yrs.length - 1);
    const y = v => pT + (mx - v) / (mx - mn || 1) * (H - pT - pB);

    const bandPts = [...yrs.map((_, i) => `${x(i)},${y(hiP[i])}`), ...yrs.map((_, i) => `${x(yrs.length - 1 - i)},${y(loP[yrs.length - 1 - i])}`)].join(" ");
    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
    svg += `<polygon points="${bandPts}" fill="var(--bs)"/>`;
    svg += `<polyline fill="none" stroke="var(--b)" stroke-width="2.5" stroke-dasharray="5 4" points="${pops.map((v, i) => `${x(i)},${y(v)}`).join(" ")}"/>`;
    yrs.forEach((yr, i) => {
      svg += `<circle cx="${x(i)}" cy="${y(pops[i])}" r="4.5" fill="var(--b)"/>`;
      svg += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="var(--mut)">${yr}</text>`;
      svg += `<text x="${x(i)}" y="${y(pops[i]) - 9}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">${(pops[i]/1000).toFixed(1)}rb</text>`;
    });
    svg += `</svg>`;
    $("#predChart").innerHTML = svg;

    $("#predSummary").innerHTML = `
      <table>
        <tr><td>Penduduk ${item.last_year}</td><td class="r"><b>${num(item.last_pop)} jiwa</b></td></tr>
        <tr><td>Proyeksi ${item.proj_years[2]}</td><td class="r"><b>${num(item.proj_pop[2])} jiwa</b></td></tr>
        <tr><td>Kepadatan ${item.proj_years[2]}</td><td class="r">${num(item.proj_dens[2])} jiwa/km²</td></tr>
        <tr><td>MAPE Tren Linear (Uji 2024)</td><td class="r"><b>${item.mape_linear}%</b></td></tr>
        <tr><td>MAPE CAGR (Uji 2024)</td><td class="r">${item.mape_cagr}%</td></tr>
        <tr><td>MAPE Naif (Tanpa Tumbuh)</td><td class="r">${item.mape_naive}%</td></tr>
      </table>
    `;

    $("#predTable").innerHTML = `<table>
      <thead><tr><th>Kecamatan</th><th class="r">2024</th><th class="r">Proyeksi 2027</th><th class="r">Kepadatan 2027</th><th class="r">MAPE Linear</th><th class="r">MAPE Naif</th></tr></thead>
      <tbody>${p.items.map(it => `<tr class="click${it.kecamatan === state.selectedKec ? " active-row" : ""}" data-kec="${it.kecamatan}">
        <td><b>${it.kecamatan}</b></td><td class="r">${num(it.last_pop)}</td><td class="r"><b>${num(it.proj_pop[2])}</b></td>
        <td class="r">${num(it.proj_dens[2])}/km²</td><td class="r">${it.mape_linear}%</td><td class="r">${it.mape_naive}%</td>
      </tr>`).join("")}</tbody></table>`;
    $$("#predTable tr.click").forEach(tr => {
      tr.onclick = () => { state.selectedKec = tr.dataset.kec; $("#selKec").value = tr.dataset.kec; renderAll(); };
    });
  }

  function renderBizParams() {
    const b = state.biz;
    $("#lblBudget").textContent = rp(b.modal_sewa) + "/thn";
    const fields = [
      ["harga_rata_porsi", "Harga Rata-Rata/Porsi (Rp)", 1000],
      ["margin_kotor", "Margin Kotor (0–1)", 0.02],
      ["gaji_bulanan", "Total Gaji/Bulan (Rp)", 500000],
      ["biaya_lain_bulanan", "Listrik, Air, Lainnya/Bln (Rp)", 250000],
      ["biaya_renovasi_alat", "Renovasi & Peralatan (Rp)", 5000000],
      ["tangkapan_pasar", "Rasio Tangkapan Pasar", 0.0001],
      ["hari_buka", "Hari Buka/Bulan", 1]
    ];
    $("#bizParams").innerHTML = fields.map(([k, lbl, step]) => `
      <div class="sl">
        <label for="bz_${k}">${lbl}</label>
        <input type="number" id="bz_${k}" value="${b[k]}" step="${step}" min="0">
      </div>
    `).join("");
    fields.forEach(([k]) => {
      $("#bz_" + k).oninput = e => {
        state.biz[k] = +e.target.value || 0;
        renderPrescriptive(getScored());
      };
    });
  }

  function renderPrescriptive(scored) {
    const b = state.biz;
    $("#lblBudget").textContent = rp(b.modal_sewa) + "/thn";
    const filtered = scored.filter(r => r.sewa_median_tahun != null && r.sewa_median_tahun <= b.modal_sewa && r.skor >= state.thrKuning);

    const calcPayback = (row, mult) => {
      const sewa = row.sewa_median_tahun;
      const modalAwal = sewa + b.biaya_renovasi_alat;
      const txHari = (row.penduduk || 80000) * (row.skor / 100) * b.tangkapan_pasar * mult;
      const pendBln = txHari * b.harga_rata_porsi * b.hari_buka;
      const labaBln = (pendBln * b.margin_kotor) - b.gaji_bulanan - (sewa / 12) - b.biaya_lain_bulanan;
      if (labaBln <= 0) return { text: "tidak balik modal", ok: false, val: 9999 };
      const pb = modalAwal / labaBln;
      return { text: pb.toFixed(1) + " bln", ok: true, val: pb, laba: labaBln };
    };

    $("#prescConcl").textContent = filtered.length
      ? `Dengan budget sewa ${rp(b.modal_sewa)}/thn, ada ${filtered.length} kecamatan yang lolos filter; rekomendasi teratas adalah ${filtered[0].kecamatan} (skor ${filtered[0].skor}).`
      : `Tidak ada kecamatan dengan sewa median <= ${rp(b.modal_sewa)}/thn dan skor >= ${state.thrKuning}. Coba naikkan budget sewa.`;

    $("#top3Cards").innerHTML = filtered.slice(0, 3).map((r, i) => {
      const pb = calcPayback(r, 1.0);
      return `<div class="kpi">
        <span style="font-weight:700;color:var(--b)">Rekomendasi #${i + 1}</span>
        <b>${r.kecamatan}</b>
        <span>Skor ${r.skor} · Sewa ${rp(r.sewa_median_tahun)}/thn · Payback Dasar: <b>${pb.text}</b></span>
      </div>`;
    }).join("");

    $("#prescResults").innerHTML = filtered.length ? `<table>
      <thead><tr><th>Kecamatan</th><th class="r">Skor</th><th class="r">Sewa Median/Thn</th><th class="r">Pesimis (0,75x)</th><th class="r">Dasar (1,0x)</th><th class="r">Optimis (1,25x)</th></tr></thead>
      <tbody>${filtered.map(r => {
        const p1 = calcPayback(r, 0.75), p2 = calcPayback(r, 1.0), p3 = calcPayback(r, 1.25);
        return `<tr>
          <td><b>${r.kecamatan}</b></td><td class="r">${r.skor}</td><td class="r">${rp(r.sewa_median_tahun)}</td>
          <td class="r"><span class="pill ${p1.ok ? "y" : "r"}">${p1.text}</span></td>
          <td class="r"><span class="pill ${p2.ok ? "g" : "r"}">${p2.text}</span></td>
          <td class="r"><span class="pill ${p3.ok ? "g" : "r"}">${p3.text}</span></td>
        </tr>`;
      }).join("")}</tbody></table>` : `<p class="note">Tidak ada kecamatan yang memenuhi kriteria saat ini.</p>`;
  }

  function getScored() {
    return D.kecamatan.map(r => ({ ...r, skor: computeScore(r) })).sort((a, b) => b.skor - a.skor);
  }

  function renderAll() {
    const scored = getScored();
    renderDescriptive(scored);
    renderDiagnostics(scored);
    renderPredictive();
    renderPrescriptive(scored);
  }

  (window.__DASHBOARD_DATA
    ? Promise.resolve(window.__DASHBOARD_DATA)
    : fetch("data/dashboard.json").then(r => { if (!r.ok) throw new Error("Gagal memuat dashboard.json"); return r.json(); }))
    .then(json => {
      D = json;
      $("#selKec").innerHTML = D.config.kecamatan_bps.map(k => `<option value="${k}"${k === state.selectedKec ? " selected" : ""}>${k}</option>`).join("");
      $("#selKec").onchange = e => { state.selectedKec = e.target.value; renderAll(); };

      renderWeightSliders();
      renderBizParams();

      $("#selJenis").onchange = e => {
        state.jenis = e.target.value;
        const bw = D.config.bobot_dasar[state.jenis];
        state.weights = { kepadatan: bw.kepadatan, kompetitor_inv: bw.kompetitor_inv, aksesibilitas: bw.aksesibilitas, daya_beli: bw.daya_beli };
        Object.assign(state.biz, D.config.parameter_bisnis_awal[state.jenis]);
        renderWeightSliders();
        renderBizParams();
        renderAll();
      };
      $("#selSegmen").onchange = e => { state.segmen = e.target.value; renderAll(); };
      $("#thrHijau").oninput = e => { state.thrHijau = +e.target.value || 65; renderAll(); };
      $("#thrKuning").oninput = e => { state.thrKuning = +e.target.value || 40; renderAll(); };
      $("#resetWeightsBtn").onclick = () => {
        const bw = D.config.bobot_dasar[state.jenis];
        state.weights = { kepadatan: bw.kepadatan, kompetitor_inv: bw.kompetitor_inv, aksesibilitas: bw.aksesibilitas, daya_beli: bw.daya_beli };
        state.thrHijau = 65; state.thrKuning = 40;
        $("#thrHijau").value = 65; $("#thrKuning").value = 40;
        renderWeightSliders(); renderAll();
      };

      const syncSewa = val => {
        state.biz.modal_sewa = +val || 0;
        $("#bz_modal_sewa_r").value = state.biz.modal_sewa;
        $("#bz_modal_sewa").value = state.biz.modal_sewa;
        renderPrescriptive(getScored());
      };
      $("#bz_modal_sewa_r").oninput = e => syncSewa(e.target.value);
      $("#bz_modal_sewa").oninput = e => syncSewa(e.target.value);

      renderAll();
    })
    .catch(err => {
      $("#descConcl").textContent = "Gagal memuat data: " + err.message + ". Jalankan lewat server lokal: python3 -m http.server -d docs 8080";
    });
})();
