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
    // FP McCann p. 4, serviceability UDL for 100 mm square lintels
    [
      "FP McCann",
      100,
      [
        750, 900, 1050, 1200, 1350, 1500, 1650, 1800, 2100, 2400, 2700, 3000,
        3300, 3600,
      ],
      [
        22.91, 14.66, 10.18, 7.48, 5.73, 4.53, 3.67, 3.03, 2.17, 1.63, 1.27,
        1.02, 0.83, 0.69,
      ],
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
  function compare(rev, title) {
    const n = (id) => +$(id).value,
      method = n("method"),
      wallMode = method === 2 || method === 3;
    $("wall").hidden = !wallMode;
    $("floor").hidden = method !== 3;
    const both = n("sides") === 2;
    $("second").parentElement.hidden = !both;
    const masonry = $("masonry").value,
      custom = masonry === "custom",
      customFloor = $("floorType").value === "custom";
    $("assumed").textContent = custom
      ? "Include mortar and finishes on both faces."
      : masonry
        ? "Example only · " +
          masonry +
          " kN/m² including finishes. Confirm the actual wall weight."
        : "Measure the full height above the lintel. Use verified weights for your project.";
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
    const scope = $("scope").value;
    $("loads").hidden = scope !== "new";
    if (scope !== "new") {
      title(
        scope
          ? "Project-specific design needed"
          : "Choose the wall to continue",
      );
      $("output").innerHTML = scope
        ? "<p>These tables cover only new internal 100 mm masonry walls. For an extension opening, ask a structural engineer to check the existing structure, both wall leaves, loads and supports before sizing or removing anything.</p><p>Send a marked-up plan and section with the opening, wall build-up, available piers, floor and roof directions and any loads above. Agree temporary support separately.</p><a href='https://www.istructe.org/find-an-engineer/'>Find a structural engineer →</a>"
        : "<p>For a new internal doorway, measure between the masonry faces, excluding the frame. An opening through the original rear wall needs an engineer, even if it will become internal.</p>";
      return;
    }
    const bearing = n("bearing"),
      gap = rev ? n("stock") - 2 * bearing : n("opening");
    if (!(
      $("high").validity.valid &&
      $("wide").validity.valid &&
      $("bearing").validity.valid &&
      bearing >= 150
    ))
      return title("Check advanced limits · minimum bearing 150 mm");
    if (!(gap >= 150 && gap <= 4500 && Number.isInteger(gap)))
      return title("Check the opening and bearings.");
    const need = gap + 2 * bearing;
    const geometry = `<p>${gap} mm opening + ${bearing} mm minimum bearing at each end</p>
 <svg viewBox="0 0 520 122" role="img" aria-label="Opening with end bearings, schematic"><path fill="#829ba5" d="M32 105V48h52v57m352 0V48h52v57"/><rect x="32" y="20" width="456" height="28" fill="#579e9c"/><path stroke="currentColor" d="M94 74h332m-326 -6 -6 6 6 6m320 -12 6 6 -6 6" fill="none"/><text x="260" y="102" fill="currentColor" text-anchor="middle" font-size="20">${gap} mm clear</text></svg>`;
    title("Minimum length · " + need + " mm");
    const guide = (t) =>
      ($("output").innerHTML = geometry + "<p>" + t + "</p>");
    if (method === 4)
      return guide(
        "Ask a structural engineer to establish the loads and supports. No lintel has been selected.",
      );
    const ids = [
      ["working"],
      ["line"],
      ["height"],
      ["height", "first", ...(both ? ["second"] : [])],
    ][method];
    if (wallMode && custom) ids.push("weight");
    if (method === 3 && !n("sides"))
      return guide("Choose whether the floor bears on one side or both.");
    if (method === 3 && customFloor) ids.push("area");
    if (
      !ids.every((id) => $(id).value !== "" && $(id).validity.valid) ||
      (wallMode && !masonry)
    )
      return guide(
        wallMode
          ? "Complete the wall and any floor details to see an indicative lintel size."
          : "Enter the known load to see an indicative lintel size.",
      );
    const wall = (n("height") / 1000) * (custom ? n("weight") : +masonry);
    const floor =
      method === 3
        ? ((n("first") + (both ? n("second") : 0)) / 2000) *
          (customFloor ? n("area") : n("floorType"))
        : 0;
    const line = wallMode
      ? wall + floor
      : method === 1
        ? n("line")
        : (n("working") * 1000) / gap;
    const total = method === 0 ? n("working") : (line * gap) / 1000;
    if (!Number.isFinite(total) || !Number.isFinite(line) || total <= 0)
      return guide("Check the load values.");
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
      add(
        "Steel",
        "BHD100" + ref,
        len,
        len <= 2100 ? 143 : len <= 3600 ? 219 : 295,
        len <= 1500 ? 29 : len <= 2700 ? 39 : 51,
      );
    }
    for (const [code, d, stock, values] of concrete) {
      const i = stock.findIndex((v) => (rev ? v === need : v >= need));
      if (i >= 0) add("Concrete", code, stock[i], d, values[i]);
    }
    const preference = $("material").selectedIndex;
    const fit = rows
      .filter(
        (r) =>
          r.ok &&
          (!preference ||
            r.material === (preference === 1 ? "Concrete" : "Steel")),
      )
      .sort(
        (a, b) =>
          a.material.localeCompare(b.material) ||
          a.depth - b.depth ||
          a.capacity - b.capacity,
      );
    const best = fit[0];
    const example = wallMode && (!custom || (method === 3 && !customFloor));
    const label = (r) =>
      r.material === "Steel"
        ? "Catnic " + r.code
        : r.depth === 100
          ? "FP McCann 100 × 100"
          : "Stressline " + r.code;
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
          (preference
            ? "Shallowest listed match for the selected material."
            : best.material === "Concrete"
              ? "Shallowest matching concrete size."
              : "No listed concrete size meets these inputs.") +
          "</p>"
        : "<p>No match for these loads and dimensions. Check material and size limits or seek a specific design.</p>") +
      (fit.length > 1
        ? `<details id="alternatives"><summary>Other matching sizes (${fit.length - 1})</summary>${fit.slice(1).map(card).join("")}</details>`
        : "") +
      `<details><summary>How the load was worked out</summary><p>${wallMode ? "Wall " + fmt(wall) + " kN/m" + (method === 3 ? " + floor " + fmt(floor) + " kN/m" : "") + ". " : ""}${fmt(line)} kN per metre × ${fmt(gap / 1000)} m opening = ${fmt(total)} kN total.</p><p>All comparisons use the same opening. Concrete limits per metre are multiplied by the clear opening in metres. Steel limits already cover the whole opening. The table limit is the published allowance for this comparison, not the load required.</p></details>`;
  }
  function update() {
    const lintel = !$("type").selectedIndex,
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
    if (["old", "outside", "other"].includes($("scope").value)) {
      title("Beam sizing needs a separate design");
      $("output").textContent =
        "A simple sag calculation cannot size this opening. Start an independent check only for a known, evenly loaded beam.";
      $("beamInputs").hidden = true;
      const button = document.createElement("button");
      button.textContent = "Start a separate beam check";
      button.onclick = () => {
        $("scope").value = "";
        $("length").value = $("load").value = "";
        update();
      };
      $("output").append(button);
      return;
    }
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
    if (["opening", "reverse", "stock"].includes(e.target.id)) {
      $("scope").value = "";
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
