(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const tip = $("#tip");
  const rp = v => v == null ? "Belum diisi" : "Rp" + Math.round(v).toLocaleString("id-ID");
  const num = v => v == null ? "Belum diisi" : Math.round(v).toLocaleString("id-ID");

  let D = null;
  let state = {
    jenis: "kafe",
    segmen: "umum",
    selectedKec: "Semarang Tengah",
    weights: { kepadatan: 0.25, kompetitor_inv: 0.20, aksesibilitas: 0.25, daya_beli: 0.30 },
    thrHijau: 65,
    thrKuning: 40,
    biz: {
      modal_sewa: 60000000,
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
    tip.style.left = Math.min(window.innerWidth - 260, e.clientX + 12) + "px";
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
    const st = D.meta.data_status;
    const w = state.weights;
    const wKep = st.bps_filled ? w.kepadatan : 0;
    const wTot = (wKep + w.kompetitor_inv + w.aksesibilitas + w.daya_beli) || 1;
    const base = (
      wKep * row.idx_kepadatan +
      w.kompetitor_inv * row["idx_komp_inv_" + state.jenis] +
      w.aksesibilitas * row.idx_akses +
      w.daya_beli * row.idx_daya_beli
    ) / wTot;

    const segCfg = D.config.bobot_segmen[state.segmen];
    let bonus = 0, wSeg = 0;
    if (segCfg.bonus_kampus > 0) { bonus = row.idx_kampus; wSeg = segCfg.bonus_kampus; }
    else if (segCfg.bonus_kantor_industri > 0) { bonus = row.idx_kantor_industri; wSeg = segCfg.bonus_kantor_industri; }
    return Math.max(0, Math.min(100, +(((1 - wSeg) * base + wSeg * bonus).toFixed(2))));
  }

  function catOf(score) {
    if (score >= state.thrHijau) return { cls: "g", label: "Potensial", fill: "var(--g)", pat: "var(--g)" };
    if (score >= state.thrKuning) return { cls: "y", label: "Sedang", fill: "url(#pat-yellow)", pat: "var(--y)" };
    return { cls: "r", label: "Jenuh / Rendah", fill: "url(#pat-red)", pat: "var(--r)" };
  }

  function renderStatusBanner() {
    const st = D.meta.data_status;
    const missing = [];
    if (!st.bps_filled) missing.push("<code>data/manual/bps_kecamatan.csv</code> (penduduk & kepadatan BPS)");
    if (!st.umkm_filled) missing.push("<code>data/manual/umkm_kecamatan.csv</code> (jumlah UMKM)");
    if (!st.sewa_filled) missing.push("<code>data/manual/sewa_ruko.csv</code> (harga sewa ruko)");
    if (missing.length) {
      $("#statusBanner").innerHTML = `<div class="banner-warn"><b>Status Data:</b> Data spasial &amp; POI OpenStreetMap (16 kecamatan, 3.341 elemen) sudah aktif. Berkas manual berikut belum diisi sehingga nilainya ditampilkan apa adanya tanpa angka karangan: ${missing.join(", ")}.</div>`;
    } else {
      $("#statusBanner").innerHTML = "";
    }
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
    const top = scored[0];
    const bot = scored[scored.length - 1];
    const totalKomp = scored.reduce((s, r) => s + r["komp_" + state.jenis], 0);
    const totalHalte = scored.reduce((s, r) => s + r.osm_halte_stasiun, 0);

    $("#descConcl").textContent = `Untuk ${D.config.bobot_dasar[state.jenis].label} (segmen ${D.config.bobot_segmen[state.segmen].label}), skor tertinggi berada di ${top.kecamatan} (${top.skor}) dan terendah di ${bot.kecamatan} (${bot.skor}).`;

    $("#descKpis").innerHTML = `
      <div class="kpi"><b>16</b><span>Kecamatan Kota Semarang</span></div>
      <div class="kpi"><b>${top.kecamatan} (${top.skor})</b><span>Skor kelayakan tertinggi</span></div>
      <div class="kpi"><b>${totalKomp}</b><span>Kompetitor sejenis (OSM)</span></div>
      <div class="kpi"><b>${totalHalte}</b><span>Halte BRT &amp; stasiun (OSM)</span></div>
    `;

    // SVG Map
    const { width, height, polygons } = D.svg;
    const byKec = Object.fromEntries(scored.map(r => [r.kecamatan, r]));
    let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Peta skor kelayakan 16 kecamatan Kota Semarang">
      <defs>
        <pattern id="pat-yellow" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="8" height="8" fill="var(--y)" opacity="0.72"/>
          <line x1="0" y1="0" x2="0" y2="8" stroke="#fff" stroke-width="2" opacity="0.5"/>
        </pattern>
        <pattern id="pat-red" width="7" height="7" patternUnits="userSpaceOnUse">
          <rect width="7" height="7" fill="var(--r)" opacity="0.82"/>
          <circle cx="3.5" cy="3.5" r="1.4" fill="#fff" opacity="0.65"/>
        </pattern>
      </defs>`;
    polygons.forEach(p => {
      const r = byKec[p.kecamatan];
      const cat = catOf(r.skor);
      const isSel = p.kecamatan === state.selectedKec;
      svg += `<path class="kec-poly${isSel ? " sel" : ""}" data-kec="${p.kecamatan}" d="${p.d}" fill="${cat.fill}" tabindex="0" role="button" aria-label="${p.kecamatan}, skor ${r.skor}, kategori ${cat.label}"/>`;
    });
    polygons.forEach(p => {
      svg += `<text x="${p.cx}" y="${p.cy}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)" style="pointer-events:none;paint-order:stroke;stroke:var(--panel);stroke-width:3px">${p.kecamatan.replace("Semarang ", "Smg ")}</text>`;
    });
    svg += `</svg>`;
    $("#mapBox").innerHTML = svg;

    $$(".kec-poly").forEach(el => {
      const kec = el.dataset.kec;
      const r = byKec[kec];
      const cat = catOf(r.skor);
      el.onmousemove = e => showTip(e, `<b>${kec}</b><br>Skor: ${r.skor} (${cat.label})<br>Kompetitor sejenis: ${r["komp_" + state.jenis]}<br>Halte/Stasiun: ${r.osm_halte_stasiun}`);
      el.onmouseleave = hideTip;
      el.onclick = () => { state.selectedKec = kec; renderAll(); };
      el.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); state.selectedKec = kec; renderAll(); } };
    });

    $("#mapLegend").innerHTML = `
      <span class="leg-item"><span class="swatch" style="background:var(--g)"></span>Potensial (&ge; ${state.thrHijau})</span>
      <span class="leg-item"><span class="swatch" style="background:repeating-linear-gradient(45deg,var(--y),var(--y) 4px,#fff 4px,#fff 6px)"></span>Sedang (${state.thrKuning}–${state.thrHijau - 1})</span>
      <span class="leg-item"><span class="swatch" style="background:radial-gradient(#fff 1.5px,var(--r) 1.5px);background-size:6px 6px"></span>Jenuh/Rendah (&lt; ${state.thrKuning})</span>
    `;

    // Detail Panel
    const det = byKec[state.selectedKec] || scored[0];
    const detCat = catOf(det.skor);
    $("#detailPanel").innerHTML = `
      <span class="pill ${detCat.cls}">${detCat.label}</span>
      <h2 style="margin-top:8px;font-size:21px">${det.kecamatan}</h2>
      <p style="font-size:28px;font-weight:800;margin:4px 0 12px">${det.skor} <span style="font-size:14px;font-weight:500;color:var(--mut)">/ 100</span></p>
      <table>
        <tr><td>Kompetitor sejenis (OSM)</td><td class="r"><b>${det["komp_" + state.jenis]}</b></td></tr>
        <tr><td>Total F&amp;B (OSM)</td><td class="r">${det.komp_total_fb}</td></tr>
        <tr><td>Halte BRT / Stasiun</td><td class="r">${det.osm_halte_stasiun}</td></tr>
        <tr><td>Segmen Jalan Arteri</td><td class="r">${det.osm_jalan_arteri}</td></tr>
        <tr><td>Kampus / Perguruan Tinggi</td><td class="r">${det.osm_kampus}</td></tr>
        <tr><td>Kantor &amp; Kawasan Industri</td><td class="r">${det.osm_kantor_industri}</td></tr>
        <tr><td>Bank &amp; Retail Modern (Proksi)</td><td class="r">${det.osm_bank} bank · ${det.osm_retail_modern} retail</td></tr>
        <tr><td>Penduduk (BPS)</td><td class="r">${num(det.penduduk)}</td></tr>
        <tr><td>Jumlah UMKM</td><td class="r">${num(det.jumlah_umkm)}</td></tr>
        <tr><td>Median Sewa Ruko/thn</td><td class="r">${rp(det.sewa_median_tahun)}</td></tr>
      </table>
    `;

    // Rank Table
    $("#rankTable tbody").innerHTML = scored.map((r, i) => {
      const c = catOf(r.skor);
      return `<tr class="click" data-kec="${r.kecamatan}">
        <td>${i + 1}</td>
        <td><b>${r.kecamatan}</b></td>
        <td class="r"><b>${r.skor}</b></td>
        <td><span class="pill ${c.cls}">${c.label}</span></td>
        <td class="r">${r["komp_" + state.jenis]}</td>
        <td class="r">${r.osm_halte_stasiun}</td>
        <td class="r">${num(r.penduduk)}</td>
        <td class="r">${num(r.jumlah_umkm)}</td>
      </tr>`;
    }).join("");
    $$("#rankTable tr.click").forEach(tr => {
      tr.onclick = () => { state.selectedKec = tr.dataset.kec; renderAll(); };
    });
  }

  function renderDiagnostics(scored) {
    const det = scored.find(r => r.kecamatan === state.selectedKec) || scored[0];
    $("#diagConcl").textContent = `Dekomposisi pada ${det.kecamatan} menunjukkan skor dibentuk oleh kombinasi indeks akses (${det.idx_akses.toFixed(1)}), daya beli proksi (${det.idx_daya_beli.toFixed(1)}), dan kompetisi terbalik (${det["idx_komp_inv_" + state.jenis].toFixed(1)}).`;

    const vars = [
      ["Kompetitor Terbalik", det["idx_komp_inv_" + state.jenis], "var(--b)"],
      ["Aksesibilitas", det.idx_akses, "var(--g)"],
      ["Daya Beli Proksi", det.idx_daya_beli, "var(--y)"],
      ["Kampus (Segmen Mhs)", det.idx_kampus, "#7c3aed"],
      ["Kantor & Industri", det.idx_kantor_industri, "#0891b2"]
    ];
    if (D.meta.data_status.bps_filled) vars.unshift(["Kepadatan Penduduk", det.idx_kepadatan, "var(--r)"]);

    const W = 460, rowH = 30, padL = 145, padR = 45, H = vars.length * rowH + 16;
    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
    vars.forEach(([lbl, val, col], i) => {
      const y = 8 + i * rowH;
      const bw = (val / 100) * (W - padL - padR);
      svg += `<text x="${padL - 8}" y="${y + 17}" text-anchor="end" font-size="12" fill="var(--ink)">${lbl}</text>`;
      svg += `<rect x="${padL}" y="${y + 4}" width="${W - padL - padR}" height="18" rx="4" fill="var(--bg)"/>`;
      svg += `<rect x="${padL}" y="${y + 4}" width="${bw}" height="18" rx="4" fill="${col}"/>`;
      svg += `<text x="${padL + bw + 6}" y="${y + 17}" font-size="11.5" font-weight="700" fill="var(--mut)">${val.toFixed(1)}</text>`;
    });
    svg += `</svg>`;
    $("#decompChart").innerHTML = svg;

    // Sensitivity chart
    const sens = [...D.diagnostics.sensitivity].sort((a, b) => a.rank_median - b.rank_median);
    const SW = 460, sH = sens.length * 20 + 20, sPadL = 125, sPadR = 20;
    const xS = r => sPadL + ((r - 1) / 15) * (SW - sPadL - sPadR);
    let sSvg = `<svg viewBox="0 0 ${SW} ${sH}" style="width:100%;height:auto">`;
    sens.forEach((s, i) => {
      const y = 10 + i * 20;
      sSvg += `<text x="${sPadL - 6}" y="${y + 12}" text-anchor="end" font-size="10.5" fill="var(--ink)">${s.kecamatan}</text>`;
      sSvg += `<line x1="${xS(s.rank_min)}" y1="${y + 8}" x2="${xS(s.rank_max)}" y2="${y + 8}" stroke="var(--b)" stroke-width="3" opacity="0.45"/>`;
      sSvg += `<circle cx="${xS(s.rank_median)}" cy="${y + 8}" r="4" fill="var(--b)"/>`;
    });
    sSvg += `</svg>`;
    $("#sensChart").innerHTML = sSvg;

    // Correlation table
    const cv = D.diagnostics.corr_vars;
    const cm = D.diagnostics.correlations;
    let tbl = `<table><thead><tr><th>Variabel</th>${cv.map(v => `<th class="r">${v.replace("idx_", "")}</th>`).join("")}</tr></thead><tbody>`;
    cv.forEach(r => {
      tbl += `<tr><td><b>${r.replace("idx_", "")}</b></td>${cv.map(c => `<td class="r">${cm[r][c]}</td>`).join("")}</tr>`;
    });
    tbl += `</tbody></table>`;
    $("#corrTable").innerHTML = tbl;
  }

  function renderPredictive() {
    const p = D.projections;
    if (!p.available) {
      $("#predConcl").textContent = "Proyeksi penduduk & kepadatan belum dihitung karena data deret tahunan BPS belum tersedia di repositori.";
      $("#predContent").innerHTML = `<div class="banner-warn"><b>Belum Tersedia:</b> ${p.reason} Isi minimal 3 tahun data BPS pada <code>data/manual/bps_kecamatan.csv</code> lalu jalankan ulang <code>python scripts/run_all.py</code> untuk melihat proyeksi tren linear, CAGR, dan uji mundur (MAPE).</div>`;
      return;
    }
    $("#predConcl").textContent = `Proyeksi 3 tahun ke depan dihitung menggunakan tren linear dan CAGR dengan uji mundur pada tahun terakhir.`;
    $("#predContent").innerHTML = `<div class="card"><div class="scroll"><table><thead><tr><th>Kecamatan</th><th class="r">Tahun Terakhir</th><th class="r">Proyeksi +3 Thn</th><th class="r">MAPE Linear</th><th class="r">MAPE Naif</th></tr></thead><tbody>${p.items.map(it => `<tr><td><b>${it.kecamatan}</b></td><td class="r">${num(it.last_pop)} (${it.last_year})</td><td class="r">${num(it.proj_pop[2])} (${it.proj_years[2]})</td><td class="r">${it.mape_linear}%</td><td class="r">${it.mape_naive}%</td></tr>`).join("")}</tbody></table></div></div>`;
  }

  function renderBizParams() {
    const b = state.biz;
    const fields = [
      ["modal_sewa", "Budget Sewa/Tahun (Rp)", 5000000],
      ["harga_rata_porsi", "Harga Rata/Porsi (Rp)", 1000],
      ["margin_kotor", "Margin Kotor (0-1)", 0.02],
      ["gaji_bulanan", "Gaji/Bulan (Rp)", 500000],
      ["biaya_lain_bulanan", "Biaya Lain/Bulan (Rp)", 250000],
      ["biaya_renovasi_alat", "Renovasi & Alat (Rp)", 5000000],
      ["tangkapan_pasar", "Tangkapan Pasar", 0.0001],
      ["hari_buka", "Hari Buka/Bulan", 1]
    ];
    $("#bizParams").innerHTML = fields.map(([k, lbl, step]) => `
      <div class="sl">
        <label for="bz_${k}">${lbl}</label>
        <input type="number" id="bz_${k}" value="${b[k]}" step="${step}" min="0" style="width:100%;padding:6px 8px">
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
    const st = D.meta.data_status;
    if (!st.sewa_filled) {
      $("#prescConcl").textContent = "Rekomendasi payback period belum dapat dihitung karena data sewa ruko belum diisi.";
      $("#sewaBanner").innerHTML = `<div class="banner-warn"><b>Data sewa belum diisi:</b> Isi minimal 5 listing publik per kecamatan di <code>data/manual/sewa_ruko.csv</code> lalu jalankan <code>scripts/run_all.py</code>. Sistem tidak menggunakan angka sewa karangan.</div>`;
      const topPot = scored.filter(r => r.skor >= state.thrHijau);
      $("#prescResults").innerHTML = `<p class="note" style="margin-top:0">Kecamatan dengan skor &ge; ${state.thrHijau} saat ini: ${topPot.length ? topPot.map(r => `<b>${r.kecamatan}</b> (${r.skor})`).join(", ") : "belum ada yang mencapai ambang hijau"}.</p>`;
      return;
    }

    $("#sewaBanner").innerHTML = "";
    const b = state.biz;
    const filtered = scored.filter(r => r.sewa_median_tahun != null && r.sewa_median_tahun <= b.modal_sewa && r.skor >= state.thrKuning);
    $("#prescConcl").textContent = filtered.length
      ? `Ditemukan ${filtered.length} kecamatan yang masuk budget sewa (${rp(b.modal_sewa)}/thn), dipimpin oleh ${filtered[0].kecamatan}.`
      : `Tidak ada kecamatan yang memenuhi budget sewa ${rp(b.modal_sewa)}/thn.`;

    const calcPayback = (row, mult) => {
      const sewa = row.sewa_median_tahun;
      const modalAwal = sewa + b.biaya_renovasi_alat;
      const txHari = (row.penduduk || 80000) * (row.skor / 100) * b.tangkapan_pasar * mult;
      const pendBln = txHari * b.harga_rata_porsi * b.hari_buka;
      const labaBln = (pendBln * b.margin_kotor) - b.gaji_bulanan - (sewa / 12) - b.biaya_lain_bulanan;
      if (labaBln <= 0) return "tidak balik modal";
      return (modalAwal / labaBln).toFixed(1) + " bln";
    };

    $("#prescResults").innerHTML = filtered.length ? `<table>
      <thead><tr><th>Kecamatan</th><th class="r">Skor</th><th class="r">Sewa Median/Thn</th><th class="r">Pesimis</th><th class="r">Dasar</th><th class="r">Optimis</th></tr></thead>
      <tbody>${filtered.map(r => `<tr>
        <td><b>${r.kecamatan}</b></td><td class="r">${r.skor}</td><td class="r">${rp(r.sewa_median_tahun)}</td>
        <td class="r">${calcPayback(r, 0.75)}</td><td class="r"><b>${calcPayback(r, 1.0)}</b></td><td class="r">${calcPayback(r, 1.25)}</td>
      </tr>`).join("")}</tbody></table>` : `<p class="note">Naikkan budget sewa atau turunkan ambang skor.</p>`;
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

  fetch("data/dashboard.json")
    .then(r => { if (!r.ok) throw new Error("Gagal memuat dashboard.json"); return r.json(); })
    .then(json => {
      D = json;
      renderStatusBanner();
      renderWeightSliders();
      renderBizParams();

      $("#selJenis").onchange = e => {
        state.jenis = e.target.value;
        const bw = D.config.bobot_dasar[state.jenis];
        state.weights = { kepadatan: bw.kepadatan, kompetitor_inv: bw.kompetitor_inv, aksesibilitas: bw.aksesibilitas, daya_beli: bw.daya_beli };
        const bp = D.config.parameter_bisnis_awal[state.jenis];
        Object.assign(state.biz, bp);
        renderWeightSliders();
        renderBizParams();
        renderAll();
      };
      $("#selSegmen").onchange = e => { state.segmen = e.target.value; renderAll(); };
      $("#thrHijau").oninput = e => { state.thrHijau = +e.target.value || 65; renderAll(); };
      $("#thrKuning").oninput = e => { state.thrKuning = +e.target.value || 40; renderAll(); };

      renderAll();
    })
    .catch(err => {
      $("#statusBanner").innerHTML = `<div class="banner-warn">Gagal memuat data: ${err.message}. Jalankan lewat server lokal (mis. <code>python3 -m http.server -d docs</code>).</div>`;
    });
})();
