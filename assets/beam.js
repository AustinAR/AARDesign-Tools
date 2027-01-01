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
  function compare(rev, title) {
    const n = (id) => +$(id).value;
    const method = $("method").selectedIndex;
    $("wall").hidden = method < 2;
    $("floor").hidden = method !== 3;
    for (const [id, hide] of Object.entries({
      opening: rev,
      stock: !rev,
      line: method !== 1,
      working: method !== 0,
    }))
      $(id).parentElement.hidden = !!hide;
    const bearing = n("bearing"),
      gap = rev ? n("stock") - 2 * bearing : n("opening");
    const ids = [
      "bearing",
      rev ? "stock" : "opening",
      ...[
        ["working"],
        ["line"],
        ["height", "weight"],
        ["height", "weight", "area", "tributary"],
      ][method],
    ];
    if (!(
      $("high").validity.valid &&
      $("wide").validity.valid &&
      $("bearing").validity.valid &&
      bearing >= 150
    ))
      return title("Check advanced limits · minimum bearing 150 mm");
    if (!(gap > 0 && gap <= 4500 && Number.isInteger(gap)))
      return title("Check the opening and bearings.");
    const need = gap + 2 * bearing;
    const valid = ids.every((id) => $(id).validity.valid && n(id) > 0);
    const wall = n("height") * n("weight"),
      floor = method === 3 ? n("area") * n("tributary") : 0;
    const total = [
      n("working"),
      (n("line") * gap) / 1000,
      ((wall + floor) * gap) / 1000,
      ((wall + floor) * gap) / 1000,
    ][method];
    const line = (total * 1000) / gap;
    if (!Number.isFinite(line)) return title("Check the load values.");
    title(
      valid
        ? fmt(total) + " kN total · " + fmt(line) + " kN/m"
        : "Enter the loading to compare capacities",
    );
    const rows = [];
    function add(material, code, length, depth, limit) {
      if ((n("wide") && n("wide") < 100) || (n("high") && depth > n("high")))
        return;
      const steel = material === "Steel";
      const ok = valid && (steel ? total <= limit : line <= limit);
      rows.push({
        material,
        code,
        length,
        depth,
        ok,
        rating: limit + (steel ? " kN" : " kN/m"),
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
    const fit = rows
      .filter((r) => r.ok)
      .sort((a, b) => a.depth - b.depth || a.length - b.length);
    const best = fit[0];
    const group = (material, name) => {
      const list = rows.filter((r) => r.material === material);
      return (
        "<h3>" +
        name +
        "</h3>" +
        (list.length
          ? list
              .map(
                (r) =>
                  `<div class="candidate ${r === best ? "best" : ""}"><div><strong>${r.code}</strong><br>${r.length} long · 100 wide × ${r.depth} deep<br>${(r.length - gap) / 2} mm each end</div><div>${r.rating}<br><b>${!valid ? "Load needed" : !r.ok ? "Exceeded" : r === best ? "Shallowest fit" : "Within table"}</b></div></div>`,
              )
              .join("")
          : "<p>No listed size for these dimensions.</p>")
      );
    };
    $("output").innerHTML =
      `<p>${gap} mm clear + 2 × ${bearing} mm bearing · minimum length ${need} mm</p>
 ${valid && method >= 2 ? "<p>Wall " + fmt(wall) + " + floor " + fmt(floor) + " kN/m, applied over " + fmt(gap / 1000) + " m.</p>" : ""}
 <svg viewBox="0 0 520 122" role="img" aria-label="Opening with end bearings, schematic"><path fill="#829ba5" d="M32 105V48h52v57m352 0V48h52v57"/><rect x="32" y="20" width="456" height="28" fill="#579e9c"/><path stroke="currentColor" d="M94 74h332m-326 -6 -6 6 6 6m320 -12 6 6 -6 6" fill="none"/><text x="260" y="102" fill="currentColor" text-anchor="middle" font-size="20">${gap} mm clear</text></svg>
 <strong>${best ? "Shallowest listed fit · " + best.code + " · " + best.length + " mm" : !rows.length ? "No listed geometry. Review dimensions." : valid ? "No listed rating covers this load. Seek a bespoke design." : "Geometry only · enter load before selection"}</strong>
 ${group("Steel", "Catnic · steel")}${group("Concrete", "Stressline · prestressed concrete")}
 <p>Dimensions in mm. Shortlist by lowest depth, then shortest stock. Ratings use total kN for steel and kN/m for concrete. Confirm current data, actual dimensions and support details with the supplier.</p>`;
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
    const fields = ["inertia", "ratio", "length", "load", "elastic"];
    const values = fields.map((id, i) => {
      const el = $(id),
        off = i === mode;
      el.parentElement.hidden = off;
      return off ? null : el.validity.valid && +el.value > 0 ? +el.value : NaN;
    });
    if (values.some(Number.isNaN))
      return title("Enter positive values within the field limits.");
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
        ["Total service load", fmt((w * L) / 1000) + " kN"],
        ["Each reaction", fmt((w * L) / 2000) + " kN"],
        ["Peak moment", fmt((w * L ** 2) / 8e6) + " kNm"],
        ["Midspan deflection", fmt(delta) + " mm"],
      ];
      if (mode === 0 && E === 210000) {
        const matches = Array.from($("ub").options).filter(
          (o) => +o.value >= I / 10000,
        );
        for (const o of matches.slice(0, 3))
          items.push([o.textContent, o.value + " cm⁴"]);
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
  $("inputs").oninput = update;
  update();
})();
