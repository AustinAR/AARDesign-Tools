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
  function update() {
    const lintel = $("type").selectedIndex,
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
    const fields = lintel
      ? ["opening", "stock", "working"]
      : ["inertia", "ratio", "length", "load", "elastic"];
    const values = fields.map((id, i) => {
      const el = $(id),
        off = lintel ? i === 1 - rev : i === mode;
      el.parentElement.hidden = off;
      return off ? null : el.validity.valid && +el.value > 0 ? +el.value : NaN;
    });
    if (values.some(Number.isNaN))
      return title("Enter positive values within the field limits.");
    let caption, items, summary, note;
    if (lintel) {
      const [opening, stock, total] = values;
      const size = rev ? stock : lengths.find((l) => l >= opening + 300);
      const limit =
        size <= 2100 ? 19 : size <= 2700 ? 20 : size === 4800 ? 27 : 29;
      const gap = rev ? size - 300 : opening;
      caption = gap + " mm clear · " + size + " mm overall";
      summary =
        total > limit
          ? "Exceeds listed working load"
          : "Within listed UDL only";
      items = [
        ["Catnic reference", "BSD100" + String(size).padStart(4, "0")],
        ["Maximum opening", size - 300 + " mm"],
        ["Nominal height", (size < 2850 ? 143 : 219) + " mm"],
        ["Published total SWL", limit + " kN"],
        ["Entered total", fmt(total) + " kN"],
      ];
      note =
        "Confirm at least 150 mm bearing each end. Stock selection is geometric only. Check the complete specification with Catnic.";
    } else {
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
 ${lintel ? '<path d="M32 137v-35h36v35m384 0v-35h36v35"/>' : '<path d="M50 102l-15 23h30zM470 102l-15 23h30zM450 131h40"/><path d="M50 103Q260 155 470 103" stroke-dasharray="5 5"/>'}</g>
 <text x="260" y="168" font-size="19" text-anchor="middle" fill="currentColor">${caption}</text></svg>
 <dl>${items.map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`).join("")}</dl><p>${note}</p>`;
  }
  $("inputs").oninput = update;
  update();
})();
