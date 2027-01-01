(() => {
  const $ = (id) => document.getElementById(id);
  const lengths = Array.from({ length: 22 }, (_, i) =>
    i < 16 ? 750 + i * 150 : 3300 + (i - 16) * 300,
  );
  $("stock").replaceChildren(...lengths.map((l) => new Option(l, l)));
  const fmt = (x) =>
    x > 0 && x < 0.01
      ? x.toPrecision(3)
      : x.toLocaleString("en-GB", { maximumFractionDigits: 2 });
  // Stressline 2024 standard concrete, UDL in kN/m keyed by stock length.
  const concrete = [
    [
      "100 × 65",
      65,
      [750, 900, 1050, 1200, 1350, 1500, 1650, 1800, 2100],
      [23.9, 13.8, 8.9, 6.5, 5.3, 4.1, 3.2, 2.6, 1.8],
    ],
    [
      "R15A",
      140,
      [
        1050, 1200, 1350, 1500, 1650, 1800, 2100, 2400, 2700, 3000, 3300, 3600,
        4200,
      ],
      [40.2, 28.2, 21.8, 17, 13.6, 11.1, 7.8, 5.7, 4.4, 3.4, 2.7, 2.2, 1.5],
    ],
    [
      "R22A",
      215,
      [900, 1200, 1350, 1500, 1800, 2100, 2400, 2700, 3000, 3300, 3600, 4200],
      [67.6, 51.4, 44.5, 35.3, 23.7, 17, 12.7, 9.8, 7.8, 6.5, 5.2, 3.6],
    ],
    [
      "140 × 65",
      65,
      [900, 1050, 1200, 1350, 1500, 1800, 2100],
      [18.8, 12.3, 8.6, 6.3, 4.8, 3.1, 2.1],
      140,
    ],
    [
      "R15",
      100,
      [
        1050, 1200, 1350, 1500, 1650, 1800, 2100, 2400, 2700, 3000, 3300, 3600,
        4200,
      ],
      [35.9, 26.3, 19.3, 14.8, 11.8, 9.5, 6.6, 4.8, 3.6, 2.8, 2.2, 1.8, 1.2],
      140,
    ],
    [
      "RW22A",
      215,
      [1200, 1500, 1800, 2100, 2400, 2700, 3000, 3300, 3600, 4200],
      [61.6, 37.6, 25.1, 17.9, 13.3, 10.3, 8.1, 6.5, 5.3, 3.7],
      140,
    ],
    [
      "215 × 65",
      65,
      [900, 1050, 1200, 1500, 1800, 2100],
      [36.4, 23.7, 17, 9.6, 6.1, 4.2],
      215,
    ],
    [
      "R22",
      100,
      [900, 1200, 1350, 1500, 1800, 2100, 2400, 2700, 3000, 3300, 3600, 4200],
      [49, 26, 19.3, 14.8, 9.4, 6.5, 4.7, 3.5, 2.7, 2.1, 1.6, 1],
      215,
    ],
    [
      "RW22",
      140,
      [1200, 1500, 1800, 2100, 2400, 2700, 3000, 3300, 3600, 4200],
      [43.5, 25.1, 16.2, 11.2, 8.1, 6.1, 4.7, 3.7, 2.9, 1.9],
      215,
    ],
  ];
  const columns = [
    ["152 × 152 × 23", 23, 152.4, 152.2, 1250],
    ["152 × 152 × 30", 30, 157.6, 152.9, 1748],
    ["152 × 152 × 37", 37, 161.8, 154.4, 2210],
    ["152 × 152 × 44", 44, 166, 155.9, 2703],
    ["152 × 152 × 51", 51.2, 170.2, 157.4, 3227],
    ["203 × 203 × 46", 46.1, 203.2, 203.6, 4605],
    ["203 × 203 × 52", 52, 206.2, 204.3, 5296],
    ["203 × 203 × 60", 60, 209.6, 205.8, 6162],
    ["203 × 203 × 71", 71, 215.8, 206.4, 7655],
    ["203 × 203 × 86", 86.1, 222.2, 209.1, 9486],
  ];
  // British Steel UB table: name, mass (kg/m), depth and width (mm), major I (cm4).
  const sections = [
    ["127 × 76 × 13", 13, 127, 76, 473],
    ["152 × 89 × 16", 16, 152.4, 88.7, 834],
    ["178 × 102 × 19", 19, 177.8, 101.2, 1356],
    ["203 × 102 × 23", 23.1, 203.2, 101.8, 2105],
    ["203 × 133 × 25", 25.1, 203.2, 133.2, 2340],
    ["203 × 133 × 30", 30, 206.8, 133.9, 2896],
    ["254 × 146 × 31", 31.1, 251.4, 146.1, 4413],
    ["254 × 146 × 37", 37, 256, 146.4, 5537],
    ["254 × 146 × 43", 43, 259.6, 147.3, 6544],
    ["305 × 165 × 40", 40.3, 303.4, 165, 8503],
    ["305 × 127 × 48", 48.1, 311, 125.3, 9575],
  ];
  // Elastic displacement in mm. P in N, length in mm, w in N/mm.
  function peakSag(L, w, I, P, a) {
    const EI = 210000 * I * 10000;
    function at(x) {
      const left = x <= a,
        z = left ? x : L - x,
        b = left ? L - a : a;
      const point = (P * b * z * (L * L - b * b - z * z)) / (6 * L);
      return (point + (w * x * (L ** 3 - 2 * L * x * x + x ** 3)) / 24) / EI;
    }
    if (!P) return at(L / 2);
    // Positive downward loads give one maximum between the supports.
    let lo = 0,
      hi = L;
    for (let i = 0; i < 64; i++) {
      const x = (2 * lo + hi) / 3,
        y = (lo + 2 * hi) / 3;
      if (at(x) < at(y)) lo = x;
      else hi = y;
    }
    return at((lo + hi) / 2);
  }
  function allowance(
    title,
    gap,
    bearing,
    line,
    breakdown,
    example,
    point = 0,
    position = 0,
  ) {
    const span = gap + bearing,
      ratio = +$("sag").value,
      limit = span / ratio;
    const trials = [...sections, ...columns].map(([name, mass, d, b, I]) => {
      const w = line + (mass * 9.81) / 1000;
      return {
        name,
        w,
        d,
        b,
        sag: peakSag(span, w, I, point * 1000, position + bearing / 2),
      };
    });
    const [r, uc] = [
      trials.slice(0, sections.length),
      trials.slice(sections.length),
    ].map((group) => group.find((t) => t.sag <= limit));
    title(
      r
        ? "Allow " + Math.ceil(r.d) + " mm for bare steel"
        : "Beyond the listed beam range",
    );
    const intro =
      "<p>CAD study only · one simply supported beam. " +
      (point
        ? "Incoming reaction " +
          fmt(point) +
          " kN at " +
          fmt(position) +
          " mm from the left face. "
        : "") +
      (example ? "Example weights in use. " : "") +
      "Strength, lateral stability, local forces, bearings and connections are unchecked.</p>";
    if (!r) {
      $("output").innerHTML =
        intro +
        "<p>Even the deepest listed section exceeds the chosen sag limit. Review the opening or support arrangement before fixing headroom.</p>";
      return;
    }
    const depth = Math.ceil(r.d);
    $("output").innerHTML =
      intro +
      `<div class="candidate best"><div><strong>UB ${r.name}</strong><br>${r.d} mm deep × ${r.b} mm wide<br>${gap + 2 * bearing} mm overall with assumed ends</div><div>Sag estimate<br><b>${fmt(r.sag)} mm</b> of ${fmt(limit)} mm</div></div>
 ${uc ? `<div class="candidate"><div><strong>UC ${uc.name}</strong> · used horizontally<br>${uc.d} mm deep × ${uc.b} mm wide<br>${gap + 2 * bearing} mm overall</div><div>Sag estimate<br><b>${fmt(uc.sag)} mm</b> of ${fmt(limit)} mm</div></div>` : "<p>No listed UC meets the sag target.</p>"}
 <svg viewBox="0 0 490 156" role="img" aria-label="Bare beam section and depth"><path d="M${110 - (54 * r.b) / r.d} 26h${(108 * r.b) / r.d}M110 26v104M${110 - (54 * r.b) / r.d} 130h${(108 * r.b) / r.d}" stroke="#438b8a" stroke-width="10"/><path stroke="currentColor" d="M184 21h20m-10 0v114m-10 0h20"/><g fill="currentColor" font-size="18"><text x="213" y="63">${depth} mm UB zone</text><text x="213" y="94">+ fire protection</text><text x="213" y="118">+ finishes</text></g></svg>
 <p>Add space for plates, packing, fire protection and finishes. A cavity wall may need more than one beam or a wider support. This sketch does not establish what supports each leaf.</p>
 <details><summary>How the depth was estimated</summary><p>${breakdown} Applied load ${fmt(line)} kN/m plus ${fmt(r.w - line)} kN/m UB self-weight.${uc ? " UC self-weight " + fmt(uc.w - line) + " kN/m." : ""}</p><p>${gap} mm clear opening + ${bearing} mm for support centres = ${span} mm calculation span. Assumes ${bearing} mm bearing each end. The first listed section meeting the span ÷ ${ratio} sag target is shown. This is a stiffness comparison only. Final steelwork may be deeper.</p></details>`;
  }

  // Schematic cut ends, projected along a common axis. No fabrication detail.
  function lintelIcon(r, width) {
    const concrete = r.material === "Concrete";
    const cavity = r.code.startsWith("CG");
    const material = concrete ? "Concrete" : cavity ? "Cavity steel" : "Box steel";
    const scale = Math.min(36 / width, 48 / r.depth);
    const w = width * scale, h = r.depth * scale;
    const holes = Array.from({length: 8}, (_, i) =>
      `<path d="M${5 + i * 7} 5V${h - 3}" stroke="#204855" stroke-width="2" stroke-dasharray="1 5"/>`
    ).join("");
    const profile = cavity
      ? `<path fill="#82afb3" d="M2 51l47 -23h54L56 51Z"/>
         <path fill="#325967" d="M21 49V16L68 -7v33Z"/>
         <path fill="#659599" d="M21 16L68 -7l18 21L39 37Z"/>
         <path fill="#355b67" d="M39 37l47 -23v14L39 51Z"/>
         <path fill="#d4e6df" d="M21 51V16L39 37V51Z"/>
         <path d="M2 51h19V16L39 37v14h17" fill="none" stroke-width="2.5"/>`
      : `<g transform="translate(${(46-w)/2} ${38-h/2})">
         <path fill="${concrete?"#ced9dc":"#94c9c9"}" d="M0 0l56 -24h${w}L${w} 0Z"/>
         <g transform="translate(${w} 0) skewY(-23.2)">
           <rect width="56" height="${h}" fill="${concrete?"#8299a3":"#558a93"}"/>
           ${concrete?"":holes}
         </g>
         <rect width="${w}" height="${h}" fill="${concrete?"#b0c2c9":"#203e4b"}" stroke-width="2"/>
         ${concrete?`<g fill="#4f6874" stroke="none"><circle cx="5" cy="${h-5}" r="1.6"/><circle cx="${w-5}" cy="${h-5}" r="1.6"/></g>`:`<path d="M1 1h${w-2}v${h-2}H1Z" stroke="#94c9c9" stroke-width="2" fill="none"/>`}
         </g>`;
    return `<div class="profile"><svg viewBox="-2 -13 110 82" aria-hidden="true" stroke="#233f50" stroke-linejoin="round">${profile}</svg>${material}</div>`;
  }
  function compare(rev, title) {
    const scope = $("scope").value,
      explicit = $("type").selectedIndex === 1;
    const method = +$("method").value,
      roof = method === 4,
      incoming = method === 5;
    const cad = explicit || (incoming && !!scope);
    const cavity = !explicit && scope === "cavity";
    const extra = roof || incoming ? $("extra").selectedIndex : 0;
    const wallMode = method === 2 || method === 3 || extra > 0,
      floorMode = method === 3 || extra === 2;
    $("extra").parentElement.hidden = !(roof || incoming);
    $("roofInputs").hidden = !roof;
    $("beamEnd").hidden = !incoming;
    const feed = $("feed").selectedIndex;
    $("feedDetails").hidden = feed !== 0;
    for (const [id, hide] of Object.entries({
      feedSpan: feed === 2,
      feedLeft: feed !== 0,
      feedRight: feed !== 0,
      feedLoad: feed !== 1,
      reaction: feed !== 2,
      offset: !$("position").selectedIndex,
    }))
      $(id).parentElement.hidden = hide;

    $("scopeLabel").hidden = explicit;
    $("internalOnly").hidden = cad;
    $("reverse").parentElement.hidden =
      $("material").parentElement.hidden =
      $("sizeLimits").hidden =
      $("sizeHelp").hidden =
        cad;
    $("sag").parentElement.hidden = false;
    $("cadHelp").hidden = !cad;
    $("cadHelp").textContent = incoming
      ? "A beam end applies a concentrated load. The lintel tables cover evenly spread loads only. Comparing UB and UC steel sections."
      : "Steel weight is included. Include all supported leaves.";
    if (cad && rev && !explicit) {
      $("opening").value = +$("stock").value - 2 * +$("bearing").value;
      $("reverse").selectedIndex = 0;
    }
    if (cad) rev = false;
    $("material").parentElement.hidden = cad || cavity || scope === "215";
    if (cavity || scope === "215") $("material").selectedIndex = 0;
    $("cavity").parentElement.hidden = !cavity || cad;
    $("outer").parentElement.hidden = !cavity || cad || method > 1;
    for (const o of $("masonry").options) {
      const ok =
        explicit ||
        !o.value ||
        (cavity
          ? ["cavity", "denseCavity"].includes(o.value)
          : o.value === "custom" ||
            (scope === "215"
              ? o.value === "double"
              : !o.dataset.beam && (scope === "100" || o.value !== "brick")));
      o.hidden = o.disabled = !ok;
    }
    if ($("masonry").selectedOptions[0].disabled) $("masonry").value = "";
    const n = (id) => +$(id).value;
    $("wall").hidden = !wallMode;
    $("floor").hidden = !floorMode;
    const both = n("sides") === 2;
    $("second").parentElement.hidden = !both;
    const masonry = $("masonry").value,
      custom = masonry === "custom",
      customFloor = $("floorType").value === "custom";
    const unitWeight =
      {
        brick: 2.5,
        double: (2.2 * 215) / 102.5 + 0.3,
        cavity: 3.4,
        denseCavity: 4.7,
      }[masonry] ??
      (!explicit && scope === "140" ? (+masonry - 0.3) * 1.4 + 0.3 : +masonry);
    $("assumed").textContent = custom
      ? "Include all supported leaves, mortar and finishes."
      : masonry
        ? "Example · " +
          fmt(unitWeight) +
          " kN/m² including finishes. " +
          (masonry === "brick" && !cad
            ? "Check actual 102.5 mm leaf support with the 100 mm lintel supplier."
            : "Verify actual wall weight.")
        : "Measure the full height above the opening.";
    $("floorNote").hidden = customFloor;

    for (const [id, hide] of Object.entries({
      opening: rev,
      stock: !rev,
      line: method !== 1,
      working: method !== 0,
      weight: !custom,
      area: !customFloor,
    }))
      $(id).parentElement.hidden = !!hide;
    $("loads").hidden = !cad && !scope;
    if ($("loads").hidden) {
      title("Choose the wall to continue");
      $("output").textContent =
        "Enter the clear opening and choose the wall type to compare sizes.";
      return;
    }
    const bearing = n("bearing"),
      gap = rev ? n("stock") - 2 * bearing : n("opening");
    if (!(
      (cad || ($("high").validity.valid && $("wide").validity.valid)) &&
      $("bearing").validity.valid &&
      bearing >= 150
    ))
      return title("Check advanced limits · minimum bearing 150 mm");
    if (!(gap >= 150 && gap <= 12000 && Number.isInteger(gap)))
      return title("Check the opening and bearings.");
    const need = gap + 2 * bearing;
    const geometry = `<p>${gap} mm opening + ${bearing} mm minimum bearing at each end</p>
 <svg viewBox="0 0 520 122" role="img" aria-label="Opening with end bearings, schematic"><path fill="#829ba5" d="M32 105V48h52v57m352 0V48h52v57"/><rect x="32" y="20" width="456" height="28" fill="#579e9c"/><path stroke="currentColor" d="M94 74h332m-326 -6 -6 6 6 6m320 -12 6 6 -6 6" fill="none"/><text x="260" y="102" fill="currentColor" text-anchor="middle" font-size="20">${gap} mm clear</text></svg>`;
    title(
      cad
        ? "Steel depth study · " + gap + " mm clear"
        : "Minimum length · " + need + " mm",
    );
    const guide = (t) =>
      ($("output").innerHTML = geometry + "<p>" + t + "</p>");
    const ids = method === 0 ? ["working"] : method === 1 ? ["line"] : [];
    if (wallMode) ids.push("height");
    if (floorMode) ids.push("first", ...(both ? ["second"] : []));
    if (roof) ids.push("roofRun", "roofWeight", "roofLive");
    if (incoming) {
      ids.push(
        ...[
          ["feedSpan", "feedLeft", "feedRight", "feedFloor", "feedMass"],
          ["feedSpan", "feedLoad"],
          ["reaction"],
        ][feed],
      );
      if ($("position").selectedIndex) ids.push("offset");
    }
    if (wallMode && custom) ids.push("weight");
    if (floorMode && !n("sides"))
      return guide("Choose whether the floor bears on one side or both.");
    if (floorMode && customFloor) ids.push("area");
    if (
      !ids.every((id) => $(id).value !== "" && $(id).validity.valid) ||
      (wallMode && !masonry)
    )
      return guide(
        roof || incoming
          ? "Complete the " +
              (roof ? "roof span" : "incoming beam details") +
              " and any additional loads. Check the values under assumptions."
          : wallMode
            ? "Complete the wall and any floor details to see an indicative lintel size."
            : "Enter the known load to see an indicative lintel size.",
      );
    const wall = (n("height") / 1000) * (custom ? n("weight") : unitWeight);
    const floor = floorMode
      ? ((n("first") + (both ? n("second") : 0)) / 2000) *
        (customFloor ? n("area") : n("floorType"))
      : 0;
    const roofLoad = roof
      ? (n("roofRun") * (n("roofWeight") + n("roofLive"))) / 2000
      : 0;
    const line =
      method === 1
        ? n("line")
        : method === 0
          ? (n("working") * 1000) / gap
          : (wallMode ? wall : 0) + floor + roofLoad;
    const total = method === 0 ? n("working") : (line * gap) / 1000;
    const position = $("position").selectedIndex ? n("offset") : gap / 2;
    const feedLine =
      feed === 0
        ? ((n("feedLeft") + n("feedRight")) / 2000) * n("feedFloor") +
          (n("feedMass") * 9.81) / 1000
        : n("feedLoad");
    const point = incoming
      ? feed === 2
        ? n("reaction")
        : (feedLine * n("feedSpan")) / 2000
      : 0;
    if (incoming && position > gap)
      return guide(
        "Place the incoming beam within the clear opening, between 0 and " +
          gap +
          " mm.",
      );
    if (!Number.isFinite(total + point) || total + point <= 0)
      return guide("Check the load values.");
    const breakdown = [
      wallMode
        ? `Wall · ${fmt(n("height") / 1000)} m × ${fmt(custom ? n("weight") : unitWeight)} kN/m² = ${fmt(wall)} kN/m.`
        : "",
      floorMode
        ? `Floor · half of ${fmt((n("first") + (both ? n("second") : 0)) / 1000)} m × ${fmt(customFloor ? n("area") : n("floorType"))} kN/m² = ${fmt(floor)} kN/m.`
        : "",
      roof
        ? `Roof · half of ${fmt(n("roofRun") / 1000)} m × (${fmt(n("roofWeight"))} + ${fmt(n("roofLive"))}) kN/m² = ${fmt(roofLoad)} kN/m.`
        : "",
      incoming
        ? (feed === 2
            ? "Entered reaction"
            : `Incoming beam · half of ${fmt(n("feedSpan") / 1000)} m × ${fmt(feedLine)} kN/m`) +
          " = " +
          fmt(point) +
          " kN."
        : "",
      method <= 1 ? "Uniform load entered directly." : "",
    ]
      .filter(Boolean)
      .join(" ");
    const assumed =
      roof ||
      (incoming && feed === 0) ||
      (wallMode && (!custom || (floorMode && !customFloor)));
    if (cad)
      return allowance(
        title,
        gap,
        bearing,
        line,
        breakdown,
        assumed,
        point,
        position,
      );
    const outer =
      method <= 1 ? n("outer") : wallMode ? (n("height") * 2.2) / 1000 : 0;
    const ratio = outer > 0 ? (line - outer) / outer : 0;
    const splitKnown =
      method > 1 ||
      ($("outer").value !== "" && $("outer").validity.valid && outer <= line);
    const width = cavity ? 200 + n("cavity") : +scope;
    const rows = [];
    function add(material, code, length, depth, limit) {
      if ((n("wide") && n("wide") < width) || (n("high") && depth > n("high")))
        return;
      const steel = material === "Steel";
      const capacity = steel ? limit : (limit * gap) / 1000;
      rows.push({
        material,
        code,
        length,
        depth,
        capacity,
        ok: steel ? total <= limit : line <= limit,
      });
    }
    const range = [
      [90, 105, 105, 136, 136, 175, 215, 224],
      [110, 125, 105, 140, 140, 180, 220, 221],
      [150, 165, 118, 144, 148, 188, 222, 223],
    ].find(
      ([min, max]) =>
        n("cavity") >= min && n("cavity") <= max && $("cavity").validity.valid,
    );
    let note = "";
    if (cavity) {
      if (!range)
        note =
          "Listed Catnic cavity widths are 90–105, 110–125 and 150–165 mm.";
      else if (!splitKnown)
        note =
          "Enter the outer leaf share of the load to check cavity lintels.";
      else if (!outer || ratio < 1 - 1e-10 || ratio > 3 + 1e-10)
        note =
          "Catnic requires an inner to outer load ratio from 1:1 to 3:1. This split falls outside that range.";
      else {
        const len = lengths.find(
          (l) =>
            l >= need &&
            l <= 3600 &&
            (range[0] !== 110 || l >= 900) &&
            (!rev || l === need),
        );
        if (len) {
          const i = [1500, 1800, 2100, 2400, 2700, 3600].findIndex(
            (end) => len <= end,
          );
          add(
            "Steel",
            "CG" + range[0] + "/100",
            len,
            range[i + 2],
            [15, 18, 20, 22, 26, 26][i],
          );
        }
      }
      if (splitKnown)
        note +=
          " Inner " +
          fmt(line - outer) +
          " kN/m · outer " +
          fmt(outer) +
          " kN/m.";
    } else {
      const len = lengths.find(
        (l) =>
          l >= need && (width === 100 || l >= 1050) && (!rev || l === need),
      );
      if (len && width !== 215)
        add(
          "Steel",
          "BSD" + width + String(len).padStart(4, "0"),
          len,
          len < 2850 ? 143 : 219,
          len <= 2100 ? 19 : len <= 2700 ? 20 : len === 4800 ? 27 : 29,
        );
      for (const [code, d, stock, values, w = 100] of concrete) {
        if (w !== width) continue;
        const i = stock.findIndex((v) => (rev ? v === need : v >= need));
        if (i >= 0) add("Concrete", code, stock[i], d, values[i]);
      }
    }
    const material = $("material").value;
    const fit = rows
      .filter((r) => r.ok && (!material || r.material === material))
      .sort((a, b) => a.depth - b.depth || a.capacity - b.capacity);
    const best = fit[0];
    const example = assumed;
    const label = (r) =>
      r.material === "Steel" ? "Catnic " + r.code : "Stressline " + r.code;
    const picks = fit.filter(
      (r, i) => fit.findIndex((x) => x.material === r.material) === i,
    );
    const others = fit.filter((r) => !picks.includes(r));
    allowance(title, gap, bearing, line, breakdown, assumed);
    const beams = $("output").innerHTML;
    const beamTitle = $("answer").textContent;
    title(
      best
        ? best.material +
            " lintel · " +
            best.depth +
            " mm deep · " +
            best.length +
            " mm long"
        : "No listed lintel fit · " + beamTitle,
    );
    const card = (r) =>
      `<div class="candidate lintel ${r === best ? "best" : ""}">${lintelIcon(r,width)}<div><strong>${label(r)}</strong><br>${r.material === "Concrete" ? width + " mm wide · " : ""}${r.length} mm long · ${r.depth} mm deep<br>Allow ${Math.ceil((r.length - gap) / 2)} mm each side if centred</div><div>Load limit<br><b>${fmt(r.capacity)} kN total</b></div></div>`;
    $("output").innerHTML =
      (best ? "" : geometry) +
      (example
        ? "<p><b>Example weights in use.</b> Verify these before relying on the estimate.</p>"
        : "") +
      `<p>Load across the ${gap} mm opening · <b>${fmt(total)} kN</b></p>` +
      (note ? "<p>" + note + "</p>" : "") +
      (best
        ? "<p>Shallowest matches · illustrative profiles</p>" +
          picks.map(card).join("")
        : "<p>No standard " +
          (material ? material.toLowerCase() + " " : "") +
          "lintel matches the selected wall, load and limits.</p>") +
      (others.length
        ? `<details id="alternatives"><summary>Other matching lintels (${others.length})</summary>${others.map(card).join("")}</details>`
        : "") +
      (best
        ? `<details><summary>Compare steel beams · UB and UC</summary>${beams}</details>`
        : beams) +
      `<details><summary>Opening and load calculation</summary>${best ? geometry : ""}<p>${breakdown} ${fmt(line)} kN per metre × ${fmt(gap / 1000)} m opening = ${fmt(total)} kN total.</p><p>All comparisons use the same opening. Concrete limits per metre are multiplied by the clear opening in metres. Steel limits already cover the whole opening. The table limit is the published allowance for this comparison, not the load required.</p></details>`;
  }
  function update() {
    const lintel = $("type").selectedIndex !== 2,
      mode = $("solve").selectedIndex,
      rev = $("reverse").selectedIndex;
    $("lintelInputs").hidden = !lintel;
    $("beamInputs").hidden = !!lintel;
    $("ub").parentElement.hidden = mode === 0;
    const preset = mode !== 0 && $("ub").value;
    $("inertia").readOnly = $("elastic").readOnly = !!preset;
    if (preset) {
      $("inertia").value = preset;
      $("elastic").value = 210;
    }
    $("output").replaceChildren();
    const title = (t) => ($("answer").textContent = t);
    if (lintel) return compare(rev, title);
    const fields = ["inertia", "ratio", "length", "load", "elastic"];
    const values = fields.map((id, i) => {
      const el = $(id),
        off = i === mode;
      el.parentElement.hidden = off;
      return off ? null : el.validity.valid && +el.value > 0 ? +el.value : NaN;
    });
    if (values.some(Number.isNaN))
      return title("Enter the beam details to estimate sag.");
    let caption, items, summary, note;
    {
      let [I, r, L, w, E] = values;
      E *= 1000;
      I *= 10000;
      if (mode === 0) I = (5 * w * L ** 3 * r) / (384 * E);
      if (mode === 2) L = Math.cbrt((384 * E * I) / (5 * w * r));
      if (mode === 3) w = (384 * E * I) / (5 * L ** 3 * r);
      const delta = (5 * w * L ** 4) / (384 * E * I);
      if (
        ![L, w, I, delta, w * L ** 2].every((x) => Number.isFinite(x) && x > 0)
      )
        return title("Values outside calculation range.");
      summary = [
        "Required I · " + fmt(I / 10000) + " cm⁴",
        "Midspan deflection · " + fmt(delta) + " mm",
        "Span at target · " + fmt(L) + " mm",
        "Line load at target · " + fmt(w) + " kN/m",
      ][mode];
      caption = fmt(L) + " mm · " + fmt(w) + " kN/m";
      items = [
        ...(mode === 0
          ? [["Required stiffness property I", fmt(I / 10000) + " cm⁴"]]
          : []),
        ["Total service load", fmt((w * L) / 1000) + " kN"],
        ["Each reaction", fmt((w * L) / 2000) + " kN"],
        ["Peak moment", fmt((w * L ** 2) / 8e6) + " kNm"],
        ["Midspan deflection", fmt(delta) + " mm"],
      ];
      if (mode === 0 && E === 210000) {
        const matches = Array.from($("ub").options).filter(
          (o) => +o.value >= I / 10000,
        );
        summary = matches.length
          ? matches[0].textContent + " · stiffness only"
          : "No listed size reaches the target";
        for (const o of matches.slice(0, 1))
          items.push([o.textContent, fmt(+o.value) + " cm⁴"]);
        if (!matches.length)
          items.push(["Listed UB stiffness", "None reach target"]);
      }
      note =
        "Elastic bending only. This does not establish a safe load or select a steel section.";
    }
    title(summary);
    $("output").innerHTML =
      `<svg viewBox="0 0 520 190" role="img" aria-label="Uniform loading, ${caption}"><g stroke="currentColor" fill="none" stroke-width="2"><path d="M50 28H470"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${50 + i * 42} 28v48l-5 -8m5 8 5 -8"/>`).join("")}
 <rect x="32" y="82" width="456" height="20" fill="#579e9c"/>
 <path d="M50 102l-15 23h30zM470 102l-15 23h30zM450 131h40"/><path d="M50 103Q260 155 470 103" stroke-dasharray="5 5"/></g>
 <text x="260" y="168" font-size="19" text-anchor="middle" fill="currentColor">${caption}</text></svg>
 <dl>${items.map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join("")}</dl><p>${note}</p>`;
  }
  $("inputs").oninput = (e) => {
    if (e.target.id === "scope") $("material").selectedIndex = 0;
    if (
      ["solve", "ub"].includes(e.target.id) &&
      $("solve").selectedIndex &&
      !$("ub").value
    )
      $("properties").open = true;
    update();
  };
  for (const input of document.querySelectorAll("#inputs input")) {
    input.enterKeyHint = "done";
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || event.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
    });
  }
  update();
})();
