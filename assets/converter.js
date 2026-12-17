(() => {
  "use strict";
  const $ = (id) => document.getElementById(id),
    key = "aar-converter-v1",
    rad = Math.PI / 180;
  const names = {
    scales: "Scales & paper",
    levels: "Slopes",
    measure: "Measurements",
  };
  const icons = [
    "M2 16L16 2l6 6-14 14z M6 12l3 3m0-6 2 2m1-5 3 3",
    "M2 20L22 4v16z M14 20a10 10 0 0 0-2-6",
    "M2 4v16M22 4v16M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5",
  ];
  const icon = (d, w = 20) =>
    `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const copyIcon = icon("M8 8h13v13H8z M4 16H2V2h14v2", 17);
  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
  $("digits").value = prefs.digits || "";
  const fmt = (n, d = 2) =>
    n.toLocaleString("en-GB", {
      maximumFractionDigits: $("digits").value === "" ? d : +$("digits").value,
      useGrouping: true,
    });
  const datum = (n) => n.toFixed(3);
  function expression(raw) {
    if (/\d\s+\d/.test(raw)) throw Error();
    const t =
      raw
        .replaceAll("−", "-")
        .replaceAll("×", "*")
        .replaceAll("÷", "/")
        .replace(/(?<=\d),(?=\d{3}(?:\D|$))/g, "")
        .replace(/\s/g, "")
        .match(/\d+\.?\d*|\.\d+|./g) || [];
    let i = 0;
    function term() {
      const v = t[i++];
      if (v === "(") {
        const n = sum();
        if (t[i++] !== ")") throw Error();
        return n;
      }
      if (v === "-" || v === "+") return (v === "-" ? -1 : 1) * term();
      return Number(v);
    }
    function product() {
      let n = term();
      while (["*", "/"].includes(t[i]))
        n = t[i++] === "*" ? n * term() : n / term();
      return n;
    }
    function sum() {
      let n = product();
      while (["+", "-"].includes(t[i]))
        n += (t[i++] === "+" ? 1 : -1) * product();
      return n;
    }
    const n = sum();
    if (i !== t.length || !Number.isFinite(n)) throw Error();
    return n;
  }
  const labels = {
    mm: "Millimetres",
    cm: "Centimetres",
    m: "Metres",
    km: "Kilometres",
    in: "Inches",
    ft: "Feet",
    yd: "Yards",
    mi: "Miles",
    ha: "Hectares",
    ac: "Acres",
    L: "Litres",
    gal: "UK gallons",
  };
  for (const [power, prefix] of [
    ["²", "Square"],
    ["³", "Cubic"],
  ])
    for (const k of ["mm", "cm", "m", "km", "in", "ft", "yd", "mi"])
      labels[k + power] = prefix + " " + labels[k].toLowerCase();
  const imperial = [
    { in: 25.4, ft: 304.8, yd: 914.4, mi: 1609344 },
    {
      "in²": 25.4 ** 2,
      "ft²": 304.8 ** 2,
      "yd²": 914.4 ** 2,
      ac: 43560 * 304.8 ** 2,
      "mi²": 1609344 ** 2,
    },
    { "in³": 25.4 ** 3, "ft³": 304.8 ** 3, "yd³": 914.4 ** 3, gal: 4546090 },
  ];
  const glyphs = {
    "1/2": "½",
    "1/3": "⅓",
    "2/3": "⅔",
    "1/4": "¼",
    "3/4": "¾",
    "1/5": "⅕",
    "2/5": "⅖",
    "3/5": "⅗",
    "4/5": "⅘",
    "1/6": "⅙",
    "5/6": "⅚",
    "1/8": "⅛",
    "3/8": "⅜",
    "5/8": "⅝",
    "7/8": "⅞",
    "1/10": "⅒",
  };
  const up = "⁰¹²³⁴⁵⁶⁷⁸⁹",
    down = "₀₁₂₃₄₅₆₇₈₉";
  const pretty = (t) =>
    t.replace(
      /(\d+)\/(\d+)/g,
      (all, a, b) =>
        glyphs[all] ||
        a.replace(/\d/g, (i) => up[i]) + "⁄" + b.replace(/\d/g, (i) => down[i]),
    );
  function plain(t) {
    for (const [f, g] of Object.entries(glyphs)) t = t.replaceAll(g, " " + f);
    return t
      .replace(
        /([⁰¹²³⁴⁵⁶⁷⁸⁹]+)⁄([₀₁₂₃₄₅₆₇₈₉]+)/g,
        (_, a, b) =>
          " " +
          [...a].map((i) => up.indexOf(i)).join("") +
          "/" +
          [...b].map((i) => down.indexOf(i)).join(""),
      )
      .trim();
  }
  const standard = [
    1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 1250, 2500,
    5000, 10000,
  ];
  function collage(s) {
    const tile = (i, style = "") =>
      `<button type="button" data-tile="${i}" aria-pressed="${[s.sheet, s.to].includes(i)}" style="${style}">${s.series}${i}</button>`;
    let x = 0,
      y = 0,
      w = 100,
      h = 100,
      out = "";
    for (let i = 1; i <= 10; i++) {
      const splitWidth = Boolean(s.land) === (i % 2 === 1);
      if (splitWidth) w /= 2;
      else h /= 2;
      out += tile(
        i,
        `left:${x}%;top:${y}%;width:${w}%;height:${h}%;font-size:${Math.max(9, 23 - i * 2)}px`,
      );
      if (splitWidth) x += w;
      else y += h;
    }
    return `<div class="collage">${tile(0)}<div class="tiles" style="aspect-ratio:${s.land ? "396/280" : "280/396"}">${out}</div></div>`;
  }
  function fraction(x) {
    const sign = x < 0 ? "−" : "",
      n = Math.abs(x);
    if (!n) return "0";
    for (let q = 1; q <= 64; q++) {
      const p = Math.round(n * q);
      if (p && Math.abs(p / q - n) < 1e-10)
        return (
          sign +
          (p >= q ? Math.floor(p / q).toLocaleString("en-GB") : "") +
          (p % q ? (p >= q ? " " : "") + (p % q) + "/" + q : "")
        );
    }
    let d = 16;
    while (n * d < 8 && d < 1048576) d *= 2;
    let a = Math.round(n * d);
    if (!a) return sign + "<1/1048576";
    while (d > 1 && a % 2 === 0) {
      a /= 2;
      d /= 2;
    }
    const whole = Math.floor(a / d);
    return (
      sign +
      (whole ? whole.toLocaleString("en-GB") : "") +
      (a % d ? (whole ? " " : "") + (a % d) + "/" + d : "")
    );
  }
  const metric = [
    { mm: 1, cm: 10, m: 1000, km: 1 },
    { "mm²": 1, "cm²": 100, "m²": 1e6, ha: 1e10, "km²": 1e12 },
    { "mm³": 1, "cm³": 1000, L: 1e6, "m³": 1e9 },
  ];
  const units = metric.map((m, i) => ({ ...m, ...imperial[i] }));
  let state = {
    levels: {
      run: 8400,
      delta: 140,
      start: 12.45,
      dir: 1,
      locks: [],
      divisions: 4,
    },

    scales: {
      ratio: 50,
      actual: 2400,
      target: 100,
      lock: "ratio",
      series: "A",
      next: "sheet",
      sheet: 3,
      to: 4,
      ppi: 300,
      land: 1,
    },
    measure: { mode: 0, values: [2400, 15300000, 15300000000] },
  };
  function derive(id, s) {
    if (id === "levels") {
      const g = s.delta / s.run;
      return {
        ...s,
        end: s.start + ((s.dir ? -1 : 1) * s.delta) / 1000,
        gradient: g ? 1 / g : Infinity,
        angle: Math.atan(g) / rad,
        percent: g * 100,
        per: g * 1000,

        radians: Math.atan(g),
      };
    }

    if (id === "scales")
      return {
        ...s,
        paper: s.actual / s.ratio,
        factor: s.ratio / s.target,
        print: (s.ratio / s.target) * 100,
      };
    return Object.fromEntries(
      Object.entries(units[s.mode]).map(([u, k]) => [u, s.values[s.mode] / k]),
    );
  }
  function edit(id, k, n) {
    const s = structuredClone(state[id]),
      v = derive(id, s);
    if (id === "measure") s.values[s.mode] = n * units[s.mode][k];
    if (id === "scales") {
      if (n <= 0) throw Error();
      if (k === "actual" && s.lock === "actual") s.actual = n;
      else if (k === "paper") {
        if (s.lock === "actual") s.ratio = s.actual / n;
        else s.actual = n * s.ratio;
      } else if (k === "print" || k === "factor")
        s.target = (s.ratio * (k === "print" ? 100 : 1)) / n;
      else {
        s[k] = n;
        if (s.lock === "paper") {
          if (k === "actual") s.ratio = n / v.paper;
          if (k === "ratio") s.actual = n * v.paper;
        }
      }
    }
    if (id === "levels") {
      const fixed = (a) => s.locks.includes(a);
      if (fixed(k)) throw Error();
      if (k === "divisions") {
        if (!Number.isInteger(n) || n < 1 || n > 500) throw Error();
        s.divisions = n;
      } else {
        const grades = ["gradient", "angle", "percent", "per", "radians"];
        const grade = grades.includes(k),
          fixedGrade = grades.some(fixed);
        const fixedHeight = fixed("delta") || (fixed("start") && fixed("end"));
        const g = v.delta / v.run;
        if (k === "start" || k === "end") {
          const change = n - v[k];
          if (
            (fixed("delta") || (fixedGrade && fixed("run"))) &&
            !fixed(k === "end" ? "start" : "end")
          )
            s.start += change;
          else {
            const start = k === "start" ? n : v.start,
              end = k === "end" ? n : v.end;
            s.start = start;
            s.dir = +(end < start);
            s.delta = Math.abs(end - start) * 1000;
            if (fixedGrade && g) s.run = s.delta / g;
            else if (fixedGrade && !g) s.start = v.start + change;
          }
        } else {
          if (grade) {
            if (
              n < 0 ||
              (k === "angle" && n >= 90) ||
              (k === "radians" && n >= Math.PI / 2)
            )
              throw Error();
            const slope = {
              gradient: 1 / n,
              angle: Math.tan(n * rad),
              percent: n / 100,
              per: n / 1000,
              radians: Math.tan(n),
            }[k];
            if (fixedHeight) s.run = s.delta / slope;
            else s.delta = s.run * slope;
          } else {
            s[k] = n;
            if (fixedGrade) {
              if (k === "run") s.delta = n * g;
              else s.run = n / g;
            }
          }
          if (fixed("end"))
            s.start = v.end - ((s.dir ? -1 : 1) * s.delta) / 1000;
        }
        if (!(s.delta >= 0 && s.run > 0)) throw Error();
        const result = derive(id, s);
        for (const a of [...s.locks, k]) {
          const target = a === k ? n : v[a];
          if (
            result[a] !== target &&
            (!Number.isFinite(result[a]) ||
              !Number.isFinite(target) ||
              Math.abs(result[a] - target) >
                1e-8 * Math.max(1, Math.abs(target)))
          )
            throw Error();
        }
      }
    }

    if (
      Object.entries(derive(id, s)).some(
        ([a, b]) =>
          typeof b === "number" &&
          !Number.isFinite(b) &&
          !(a === "gradient" && !s.delta),
      )
    )
      throw Error();
    state[id] = s;
  }
  const path = (d) =>
    `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4"/>`;
  const label = (x, y, k, t) =>
    `<text x="${x}" y="${y}" data-focus="${k}" text-anchor="middle">${t}</text>`;
  const dimension = (k, v) =>
    path("M46 137v32M394 137v32M40 161H400M41 166l10-10M389 166l10-10") +
    label(220, 181, k, fmt(v) + " mm");
  function drawing(id, v) {
    let body = "";
    if (id === "levels") {
      const rise = Math.min(88, ((348 * v.delta) / v.run) * 4),
        a = 86 + ((v.dir ? -1 : 1) * rise) / 2,
        b = 172 - a;
      body =
        `<defs><pattern id="earth" width="10" height="9" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r=".8" fill="currentColor"/><circle cx="8" cy="8" r=".6" fill="currentColor"/></pattern></defs>
  <path d="M12 ${a}H46L394 ${b}H428V141H12Z" fill="url(#earth)" opacity=".42"/>` +
        path(`M12 ${a}H46L394 ${b}H428 M46 ${a}V142M394 ${b}V142`) +
        [
          [46, a, "start"],
          [394, b, "end"],
        ]
          .map(
            ([x, y, k]) =>
              label(x, y - 21, k, datum(v[k])) +
              `<path fill="currentColor" d="M${x} ${y}l-7-13h14z"/>`,
          )
          .join("") +
        `<g stroke="#71966c" fill="none">${[18, 26, 34, 402, 410, 418].map((x) => `<path d="M${x} ${x < 100 ? a : b}q0-8-4-13m4 13q0-12 4-18m-4 18l7-9"/>`).join("")}</g>
  <path opacity="${v.delta > 1e-8 ? 1 : 0}" transform="translate(220 65) rotate(${Math.atan((b - a) / 348) / rad + (v.dir ? 0 : 180)})" fill="var(--sea)" d="M-40-1H28V-5L42 0 28 5V1H-40Z"/>` +
        dimension("run", v.run);
    }

    return `<svg class="drawing" viewBox="0 0 440 190" aria-hidden="true">${body}</svg>`;
  }
  const formats = {
    B: [
      [1000, 1414],
      [707, 1000],
      [500, 707],
      [353, 500],
      [250, 353],
      [176, 250],
      [125, 176],
      [88, 125],
      [62, 88],
      [44, 62],
      [31, 44],
    ],
    C: [
      [917, 1297],
      [648, 917],
      [458, 648],
      [324, 458],
      [229, 324],
      [162, 229],
      [114, 162],
      [81, 114],
      [57, 81],
      [40, 57],
      [28, 40],
    ],
    A: [
      [841, 1189],
      [594, 841],
      [420, 594],
      [297, 420],
      [210, 297],
      [148, 210],
      [105, 148],
      [74, 105],
      [52, 74],
      [37, 52],
      [26, 37],
    ],
  };
  const groups = (html) => '<div class="fields">' + html + "</div>";
  const choice = (k, options, active) =>
    '<div class="switch">' +
    options
      .map(
        (t, i) =>
          `<button data-choice="${k}" data-value="${i}" aria-pressed="${i === active}">${t}</button>`,
      )
      .join("") +
    "</div>";
  const table = (titles, rows) =>
    "<table><tr>" +
    titles.map((t) => "<th>" + t + "</th>").join("") +
    "</tr>" +
    rows
      .map(
        (row) =>
          "<tr>" + row.map((t) => "<td>" + t + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table>";
  function render(id, input) {
    const s = state[id],
      v = derive(id, s),
      box = $(id),
      open = box.querySelector("details")?.open;
    const field = (k, name, u = "", can = false) => {
      const fixed = id === "levels" ? s.locks.includes(k) : s.lock === k;
      if (id === "levels") can = true;
      const value =
        id === "measure" && Object.hasOwn(imperial[s.mode], k)
          ? pretty(fraction(v[k]))
          : ["start", "end"].includes(k)
            ? datum(v[k])
            : !isFinite(v[k])
              ? "Level"
              : fmt(v[k], id === "measure" || k === "factor" ? 8 : 3);
      const lock = can
        ? `<button data-lock="${k}" aria-label="Keep ${name} fixed" aria-pressed="${fixed}">${icon("M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0" + (fixed ? "v3" : "") + "M12 14v3", 18)}</button>`
        : "";
      return `<div><label for="${id}-${k}">${name}</label><div class="field"><input id="${id}-${k}" data-key="${k}" ${id === "levels" && fixed ? "readonly" : ""} maxlength="80" value="${value}"  autocomplete="off" aria-label="${name} ${u}"><small>${u}</small>${lock}<button aria-label="Copy ${name}" data-copy="${value}">${copyIcon}</button></div></div>`;
    };
    const answer = (name, val, u) =>
      `<div class="answer">${name}<button data-copy="${val}">${val} ${u} ${copyIcon}</button></div>`;
    let main = "",
      more = "";
    if (id === "levels") {
      const lower = Math.min(v.start, v.end),
        upper = Math.max(v.start, v.end);
      if (!s.bounds || lower < s.bounds[0] || upper > s.bounds[1]) {
        const centre = Math.round((lower + upper) * 10) / 20,
          half = Math.max(0.5, Math.ceil((upper - lower) * 10) / 10);
        s.bounds = [centre - half, centre + half];
      }
      s.limit = Math.max(s.limit || 20000, Math.ceil(v.run / 10000) * 10000);

      const slide = (k, title) =>
        `<input type="range" ${s.locks.includes(k) ? "disabled" : ""} data-key="${k}" aria-label="${title}" min="${k === "run" ? 1 : s.bounds[0]}" max="${k === "run" ? s.limit : s.bounds[1]}" step="${k === "run" ? 1 : 0.001}" value="${v[k]}">`;
      main =
        groups(
          field("start", "Start level", "m") + field("end", "End level", "m"),
        ) +
        '<div class="profile">' +
        slide("start", "Adjust start level") +
        drawing(id, v) +
        slide("end", "Adjust end level") +
        "</div>" +
        slide("run", "Adjust horizontal run") +
        groups(
          field("run", "Horizontal run", "mm", true) +
            field(
              "delta",
              v.delta < 1e-8 ? "Level" : v.dir ? "Fall" : "Rise",
              "mm",
              true,
            ) +
            field("gradient", "Gradient · 1 in") +
            field("angle", "Angle", "°") +
            field("percent", "Slope", "%") +
            field("per", "Change per metre", "mm"),
        ) +
        "<p>Lock values to hold them steady. The arrow points downhill. Shallow slopes are exaggerated.</p>";
      const rows = Array.from({ length: s.divisions + 1 }, (_, i) => {
        const t = i / s.divisions;
        return [
          i,
          fmt(v.run * t),
          fmt((s.dir ? -1 : 1) * v.delta * t || 0),
          datum(v.start + (v.end - v.start) * t),
        ];
      });
      more =
        field("divisions", "Equal divisions · 1–500") +
        table(["Point", "Run (mm)", "Δ (mm)", "Level (m)"], rows) +
        field("radians", "Radians") +
        "<p>Height changes are measured from the start. Levels are displayed to three decimal places.</p>";
    }
    if (id === "measure") {
      const list = (obj) =>
        groups(
          Object.keys(obj)
            .map((k) => field(k, labels[k] || k, k))
            .join(""),
        );
      main =
        choice("mode", ["Length", "Area", "Volume"], s.mode) +
        "<h3>Metric</h3>" +
        list(metric[s.mode]) +
        "<h3>Imperial</h3>" +
        list(imperial[s.mode]) +
        "<p>Approximate fractions. Enter mixed numbers such as 2⅜ or 2 3/8.</p>";
      more =
        "<p>Fractions round to sixteenths, with finer steps below one unit. Calculations retain full precision. Gallons are UK imperial.</p>";
    }

    if (id === "scales") {
      const sheets = formats[s.series],
        factor = 2 ** ((s.sheet - s.to) / 2);
      const select = (k, title) =>
        `<label>${title} <select data-sheet="${k}">${sheets.map((a, i) => `<option value="${i}" ${i === s[k] ? "selected" : ""}>${s.series}${i}</option>`).join("")}</select></label>`;
      const [w, h] = s.land ? [...sheets[s.sheet]].reverse() : sheets[s.sheet];
      const paper = s.page === 1;
      const switcher = choice(
        "page",
        ["Drawing scales", "Print & paper"],
        paper ? 1 : 0,
      );
      const presets = paper
        ? `<label class="standard">Paper standard<select data-series>${["A", "B", "C"].map((l) => `<option value="${l}" ${l === s.series ? "selected" : ""}>${l} series${l === "C" ? " · envelopes" : ""}</option>`).join("")}</select></label>`
        : `<label class="standard">Standard scale <select data-standard><option value="">Custom</option>${standard.map((n) => `<option value="${n}" ${s.ratio === n ? "selected" : ""}>1:${n}</option>`).join("")}</select></label>`;

      main =
        switcher + groups(presets + field("ratio", "Scale · 1 to", "", true));
      if (!paper) {
        main +=
          groups(
            field("paper", "Scaled size", "mm", true) +
              field("actual", "Real-world size", "mm", true),
          ) +
          "<p>Lock a measurement to find an unknown scale.</p>" +
          "<h3>Same dimension at other scales</h3>" +
          table(
            ["Scale", "Scaled size", "Print at"],
            standard.map((n) => [
              `<button data-scale="${n}">1:${n}</button>`,
              fmt(v.actual / n) + " mm",
              fmt((v.ratio / n) * 100) + "%",
            ]),
          );
        more = groups(
          field("target", "Target scale · 1 to") +
            field("factor", "CAD scale factor") +
            field("print", "Print at", "%"),
        );
      } else {
        const [tw, th] = s.land ? [...sheets[s.to]].reverse() : sheets[s.to];
        main +=
          choice("land", ["Portrait", "Landscape"], s.land) +
          `<p aria-live="polite">Tap the diagram to set sheet ${s.next === "sheet" ? 1 : 2}. Each tap switches to the other sheet.</p><div class="papergrid">${collage(s)}<div>${select("sheet", "Sheet 1")}<p>${w} × ${h} mm</p>${select("to", "Sheet 2")}<p>${tw} × ${th} mm</p></div></div>` +
          table(
            ["Resize", "Print at", "New scale"],
            [
              [s.sheet, s.to, factor],
              [s.to, s.sheet, 1 / factor],
            ].map(([a, b, f]) => [
              s.series + a + " → " + s.series + b,
              fmt(f * 100, 3) + "%",
              "1:" + fmt(s.ratio / f),
            ]),
          ) +
          "<p>Both directions use the drawing scale above. Printer margins can change the result.</p>";

        more =
          field("ppi", "Output resolution", "PPI") +
          answer(
            "Pixels",
            Math.round((tw * s.ppi) / 25.4) +
              " × " +
              Math.round((th * s.ppi) / 25.4),
            "",
          ) +
          table(
            ["Sheet", "Dimensions (mm)"],
            sheets.map(([a, b], i) => [
              s.series + i,
              s.land ? b + " × " + a : a + " × " + b,
            ]),
          );
      }
    }

    const html = `<h2><button class="line" data-close="${id}" aria-label="Collapse ${names[id]}">${names[id]}${icon("M5 15l7-7 7 7")}</button></h2>${main}<div class="error" role="status"></div><details ${open ? "open" : ""}><summary>Advanced</summary>${more}</details>`;
    if (!input) {
      box.innerHTML = html;
      return;
    }
    const fresh = document.createElement("section");
    fresh.innerHTML = html;
    function sync(a, b) {
      if (a === input) {
        if (a.type !== "range") a.defaultValue = b.defaultValue;
        return;
      }
      if (!a.contains(input)) {
        a.replaceWith(b.cloneNode(true));
        return;
      }
      Array.from(a.children).forEach((node, i) => sync(node, b.children[i]));
    }
    sync(box, fresh);
  }
  function fromHash() {
    return [
      ...new Set(
        location.hash
          .slice(1)
          .split(",")
          .filter((k) => Object.hasOwn(names, k)),
      ),
    ];
  }
  let active = fromHash();
  if (!active.length)
    active = Array.isArray(prefs.active)
      ? prefs.active.filter((k) => Object.hasOwn(names, k))
      : ["levels", "scales"];
  function refresh() {
    $("categories").innerHTML = Object.keys(names)
      .map(
        (id, i) =>
          `<button data-close="${id}" aria-pressed="${active.includes(id)}">${icon(icons[i], 24)}${names[id]}</button>`,
      )
      .join("");
    const prev = active.map(
      (id) => $(id) || Object.assign(document.createElement("section"), { id }),
    );
    $("workspace").replaceChildren(...prev);
    active.forEach((id) => render(id));
    if (active.length && !location.hash) {
      try {
        history.replaceState(null, "", "#" + active.join(","));
      } catch {}
    }
    if (!active.length)
      $("workspace").textContent = "Select a converter above to begin.";
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ active, digits: $("digits").value }),
      );
    } catch {}
  }
  refresh();
  addEventListener("hashchange", () => {
    active = fromHash();
    refresh();
  });
  $("digits").onchange = refresh;
  let timer;
  $("content").addEventListener("click", async (e) => {
    const el = e.target.closest("button,[data-focus]");
    if (!el) return;
    const d = el.dataset,
      id = el.closest("section")?.id,
      s = state[id];
    if (d.tile !== undefined) {
      s[s.next] = Number(d.tile);
      s.next = s.next === "sheet" ? "to" : "sheet";
      render(id);
      $(id)
        .querySelector('[data-tile="' + d.tile + '"]')
        .focus({ preventScroll: true });
      return;
    }
    if (d.close) {
      active = active.includes(d.close)
        ? active.filter((k) => k !== d.close)
        : [...active, d.close];
      try {
        history.replaceState(null, "", "#" + active.join(","));
      } catch {}
      refresh();
      $("categories")
        .querySelector('[data-close="' + d.close + '"]')
        .focus({ preventScroll: true });
      return;
    }
    if (d.focus) {
      $(id + "-" + d.focus).focus();
      return;
    }
    if (d.copy) {
      const val = d.copy.replaceAll(",", "");
      try {
        await navigator.clipboard.writeText(val);
      } catch {
        const a = document.createElement("textarea");
        document.body.append(a);
        a.value = val;
        a.select();
        const ok = document.execCommand("copy");
        a.remove();
        if (!ok) {
          prompt("Copy value", val);
          return;
        }
      }
      $("feedback").textContent = "Copied " + val;
      clearTimeout(timer);
      timer = setTimeout(() => ($("feedback").textContent = ""), 1300);
      return;
    }
    if (d.lock && id === "levels") {
      s.locks = s.locks.includes(d.lock)
        ? s.locks.filter((k) => k !== d.lock)
        : [...s.locks, d.lock];
    } else if (d.lock)
      s.lock =
        s.lock === d.lock
          ? {
              scales: { actual: "ratio", ratio: "actual", paper: "ratio" },
            }[id][d.lock]
          : d.lock;
    if (d.scale) {
      edit(id, "ratio", +d.scale);
    } else if (d.choice) {
      s[d.choice] = +d.value;
    }
    render(id);
    const attr = d.lock ? "lock" : d.choice ? "choice" : "scale";
    $(id)
      .querySelector(
        "[" +
          "data-" +
          attr +
          '="' +
          d[attr] +
          '"]' +
          (d.choice ? '[data-value="' + d.value + '"]' : ""),
      )

      ?.focus({ preventScroll: true });
  });
  const root = $("workspace");
  root.onchange = (e) => {
    if (e.target.hasAttribute("data-standard")) {
      if (e.target.value) {
        edit("scales", "ratio", +e.target.value);
        render("scales");
        $("scales").querySelector("select").focus({ preventScroll: true });
      } else $("scales-ratio").focus();
      return;
    }
    if (e.target.hasAttribute("data-series")) {
      state.scales.series = e.target.value;
      state.scales.next = "sheet";
      render("scales");
      $("scales").querySelector("[data-series]").focus({ preventScroll: true });
      return;
    }
    const k = e.target.dataset.sheet;
    if (k) {
      const id = e.target.closest("section").id;
      state[id][k] = +e.target.value;
      state[id].next = k === "sheet" ? "to" : "sheet";
      render(id);
      $(id)
        .querySelector('[data-sheet="' + k + '"]')
        .focus({ preventScroll: true });
    }
  };
  root.onfocusin = (e) => {
    if (e.target.matches("input:not([type=range])")) e.target.select();
  };
  root.onkeydown = (e) => {
    if (e.target.matches("input") && ["Enter", "Escape"].includes(e.key))
      e.target.blur();
  };
  root.onfocusout = (e) => {
    if (e.target.matches("input:not([type=range])")) {
      const box = e.target.closest("section");
      if (!box) return;
      e.target.value = e.target.defaultValue;
      box.querySelector(".error").textContent = "";
    }
  };
  root.oninput = (e) => {
    const input = e.target;
    if (!input.dataset.key) return;
    const box = input.closest("section"),
      id = box.id;
    try {
      const raw =
        id === "measure"
          ? plain(input.value).replace(
              /^([−+-]?[\d,]+)\s+(\d+)\s*\/\s*(\d+)$/,
              (_, w, n, d) =>
                (/^[−-]/.test(w) ? "-" : "") +
                "(" +
                w.replace(/^[−+-]/, "") +
                "+" +
                n +
                "/" +
                d +
                ")",
            )
          : input.value;
      if (input.readOnly) return;
      edit(id, input.dataset.key, expression(raw));

      render(id, input);
    } catch {
      box.querySelector(".error").textContent =
        "Check the value or unlock a conflicting dimension.";
    }
  };
})();
