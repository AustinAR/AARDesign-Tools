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
  // Stressline 2020 standard concrete, UDL in kN/m keyed by stock length.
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
    const trials = sections.map(([name, mass, d, b, I]) => {
      const w = line + (mass * 9.81) / 1000;
      return {
        name,
        w,
        d,
        b,
        sag: peakSag(span, w, I, point * 1000, position + bearing / 2),
      };
    });
    const r = trials.find((t) => t.sag <= limit);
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
 <svg viewBox="0 0 490 156" role="img" aria-label="Bare beam section and depth"><path d="M${110 - (54 * r.b) / r.d} 26h${(108 * r.b) / r.d}M110 26v104M${110 - (54 * r.b) / r.d} 130h${(108 * r.b) / r.d}" stroke="#438b8a" stroke-width="10"/><path stroke="currentColor" d="M184 21h20m-10 0v114m-10 0h20"/><g fill="currentColor" font-size="18"><text x="213" y="63">${depth} mm steel zone</text><text x="213" y="94">+ fire protection</text><text x="213" y="118">+ finishes</text></g></svg>
 <p>Add space for plates, packing, fire protection and finishes. A cavity wall may need more than one beam or a wider support. This sketch does not establish what supports each leaf.</p>
 <details><summary>How the depth was estimated</summary><p>${breakdown} Applied load ${fmt(line)} kN/m plus ${fmt(r.w - line)} kN/m steel self-weight.</p><p>${gap} mm clear opening + ${bearing} mm for support centres = ${span} mm calculation span. Assumes ${bearing} mm bearing each end. The first listed section meeting the span ÷ ${ratio} sag target is shown. This is a stiffness comparison only. Final steelwork may be deeper.</p></details>`;
  }

  function compare(rev, title) {
    const scope = $("scope").value,
      explicit = $("type").selectedIndex === 1;
    const method = +$("method").value,
      roof = method === 4,
      incoming = method === 5;
    const cad =
      explicit || ["old", "outside"].includes(scope) || (incoming && !!scope);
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
    $("sag").parentElement.hidden = $("cadHelp").hidden = !cad;
    $("cadHelp").textContent =
      "Steel CAD estimate · include all wall leaves carried by the beam. The receiving beam’s own weight is added automatically.";
    if (cad && rev && incoming && !explicit && scope === "new") {
      $("opening").value = +$("stock").value - 2 * +$("bearing").value;
      $("reverse").selectedIndex = 0;
    }
    if (cad) rev = false;
    for (const option of document.querySelectorAll("[data-beam]"))
      option.disabled = option.hidden = !cad;
    if (!cad && $("masonry").selectedOptions[0].disabled)
      $("masonry").value = "";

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
      }[masonry] ?? +masonry;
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
    $("loads").hidden = !cad && scope !== "new";
    if ($("loads").hidden) {
      title("Choose the wall to continue");
      $("output").textContent =
        "Measure the clear gap between masonry faces, excluding the frame. Existing or external openings use a steel depth estimate for CAD. New internal walls use the standard lintel tables.";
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
    if (!(gap >= 150 && gap <= (cad ? 12000 : 4500) && Number.isInteger(gap)))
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
    const rows = [];
    function add(material, code, length, depth, limit) {
      if ((n("wide") && n("wide") < 100) || (n("high") && depth > n("high")))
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
    const len = lengths.find((v) => v >= need);
    if (len) {
      const ref = String(len).padStart(4, "0");
      add(
        "Steel",
        "BSD100" + ref,
        len,
        len < 2850 ? 143 : 219,
        len <= 2100 ? 19 : len <= 2700 ? 20 : len === 4800 ? 27 : 29,
      );
    }
    for (const [code, d, stock, values] of concrete) {
      const i = stock.findIndex((v) => (rev ? v === need : v >= need));
      if (i >= 0) add("Concrete", code, stock[i], d, values[i]);
    }
    const material = $("material").value;
    const fit = rows
      .filter((r) => r.ok && r.material === material)
      .sort((a, b) => a.depth - b.depth || a.capacity - b.capacity);
    const best = fit[0];
    const example = assumed;
    const label = (r) =>
      r.material === "Steel" ? "Catnic " + r.code : "Stressline " + r.code;
    title(
      best
        ? best.material +
            " lintel · " +
            best.depth +
            " mm deep · " +
            best.length +
            " mm long"
        : "No listed fit",
    );
    const card = (r) =>
      `<div class="candidate ${r === best ? "best" : ""}"><div><strong>${label(r)}</strong><br>${r.length} mm long · ${r.depth} mm deep<br>Allow ${Math.ceil((r.length - gap) / 2)} mm each side if centred</div><div>Table limit<br><b>${fmt(r.capacity)} kN total</b></div></div>`;
    $("output").innerHTML =
      geometry +
      (example
        ? "<p><b>Example weights in use.</b> Verify these before relying on the estimate.</p>"
        : "") +
      `<p>Load across the opening · <b>${fmt(total)} kN</b></p>` +
      (best
        ? card(best) +
          "<p>Indicative allowance only · engineer to confirm. Check the available masonry each side, especially near corners. 100 mm wall · " +
          "Shallowest matching standard size.</p>"
        : "<p>No standard " +
          material.toLowerCase() +
          " lintel in this selection covers the opening, size limits and load. Ask the supplier or an engineer for a project-specific design.</p>") +
      (fit.length > 1
        ? `<details id="alternatives"><summary>Other matching sizes (${fit.length - 1})</summary>${fit.slice(1).map(card).join("")}</details>`
        : "") +
      `<details><summary>How the load was worked out</summary><p>${breakdown} ${fmt(line)} kN per metre × ${fmt(gap / 1000)} m opening = ${fmt(total)} kN total.</p><p>All comparisons use the same opening. Concrete limits per metre are multiplied by the clear opening in metres. Steel limits already cover the whole opening. The table limit is the published allowance for this comparison, not the load required.</p></details>`;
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
    if (
      ["reverse", "stock"].includes(e.target.id) ||
      (e.target.id === "opening" && $("type").selectedIndex === 0)
    ) {
      $("scope").value = "";

      $("floorType").selectedIndex = 0;
      for (const id of [
        "roofRun",
        "feedSpan",
        "feedLeft",
        "feedLoad",
        "reaction",
        "offset",
      ])
        $(id).value = "";
      $("feedRight").value = "0";
      $("feed").selectedIndex =
        $("position").selectedIndex =
        $("extra").selectedIndex =
          0;
      for (const id of ["working", "line", "height", "weight", "first", "area"])
        $(id).value = "";
      $("second").value = $("sides").value = "";
      $("method").selectedIndex = $("masonry").selectedIndex = 0;
    }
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
