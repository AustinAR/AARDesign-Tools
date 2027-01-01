(() => {
  const $ = (id) => document.getElementById(id),
    n = (id) => $(id).valueAsNumber,
    idx = (id) => $(id).selectedIndex;
  const options = (id, list) =>
    $(id).replaceChildren(...list.map((x) => new Option(x, x)));
  // BSW clear spans. Each row is ground then intermediate, at 400/450/480/600.
  const bsw = [
    [145, "C16", 3127, 3006, 2941, 2705, 2990, 2873, 2811, 2531],
    [145, "C24", 3325, 3198, 3129, 2903, 3181, 3058, 2992, 2773],
    [170, "C16", 3659, 3518, 3443, 3138, 3500, 3364, 3279, 2937],
    [170, "C24", 3890, 3741, 3663, 3398, 3722, 3579, 3502, 3248],
    [195, "C16", 4189, 4029, 3943, 3565, 4007, 3845, 3726, 3338],
    [195, "C24", 4453, 4284, 4193, 3892, 4262, 4098, 4011, 3721],
    [220, "C16", 4698, 4537, 4441, 3988, 4514, 4300, 4167, 3734],
    [220, "C24", 4918, 4777, 4722, 4385, 4759, 4616, 4518, 4193],
  ];
  // Table 16 engineering spans, apartment then house.
  const jji = [
    ["195A+", 3621, 3372, 3086, 4024, 3768, 3459],
    ["220A+", 4012, 3740, 3427, 4318, 4152, 3834],
    ["220B+", 4493, 4183, 3826, 4724, 4542, 4292],
    ["220C", 4669, 4345, 3970, 4871, 4683, 4459],
    ["220D", 5182, 4815, 4391, 5297, 5093, 4890],
    ["300A+", 5116, 4783, 4393, 5116, 4919, 4723],
  ];
  // SpaceJoist p19 overall lengths, including 100 mm at each end.
  const sj = [
    ["SJ9", 219, 4940, 4360],
    ["SJ10", 254, 5430, 5010],
    ["SJ12", 304, 5900, 5600],
  ];
  const pitches = [
    [400, 450, 480, 600],
    [400, 480, 600],
    [400, 600],
  ];
  let data = [],
    selected;
  function loads() {
    const s = idx("system"),
      r = idx("room"),
      custom = !s && r === 3;
    $("dead").readOnly = $("live").readOnly = !custom;
    $("dead").value =
      s === 2 ? 0.75 : s === 1 ? (r ? 1.35 : 0.75) : r === 2 ? 0.24 : 0.5;
    $("live").value = 1.5;
    $("basis").textContent = [
      "Exclude joist weight. Ground below 0.25, intermediate 0.25–0.50. Confirm actual build-up. Use Custom to edit.",
      "Engineering span as defined by the supplier. Includes partition allowance. Floor self-weight limit " +
        (r ? "1.0" : "0.4") +
        " kN/m². Imposed point action 2 kN. Width is for quantities only.",
      "Top chord 0.55 + bottom 0.20 kN/m². Includes self-weight and 0.35 partition allowance. Deduct 200 mm from overall length for clear span.",
    ][s];
  }
  function configure(reset) {
    const s = idx("system"),
      m = idx("mode");
    if (reset) {
      options(
        "room",
        [
          [
            "Intermediate · bedroom",
            "Intermediate · living room",
            "Suspended ground · light",
            "Custom · domestic",
          ],
          ["House · intermediate", "Apartment · intermediate"],
          ["Domestic · TR26"],
        ][s],
      );
      loads();
      $("measure").textContent = s === 1 ? "Engineering span" : "Clear span";
      $("span").value = 3700;
      $("sort").selectedIndex = 0;
      $("sort").options[3].disabled = !!s;
    }
    const names = [
      ["45 × 145", "45 × 170", "45 × 195", "45 × 220"],
      jji.map((x) => "JJI " + x[0]),
      sj.map((x) => x[0] + " · " + x[1]),
    ][s];
    options("section", m ? names : ["Any", ...names]);
    if (m && !s) $("section").selectedIndex = 2;
    options("centres", m === 3 ? pitches[s] : ["Any", ...pitches[s]]);
    for (const [id, hide] of Object.entries({
      grade: s || m === 3,
      span: m === 1,
      centres: m === 2,
    })) {
      $(id).closest("label").hidden = !!hide;
    }
    $("grade").selectedIndex = 0;
    $("sort").selectedIndex = [0, 2, 1, 0][m];
  }
  function calculate() {
    const s = idx("system"),
      m = idx("mode"),
      g = n("dead"),
      q = n("live"),
      L = n("span");
    const fail = (t) => {
      $("status").textContent = t;
      $("view").hidden = true;
      $("rows").replaceChildren();
    };
    for (const id of ["dead", "live", "width", "span", "depth"]) {
      if (
        (id === "span" && m === 1) ||
        (id === "depth" && !$(id).value && !$(id).validity.badInput)
      )
        continue;
      if (!Number.isFinite(n(id)) || !$(id).validity.valid)
        return fail(
          "Check the value for " + $(id).parentElement.textContent.trim(),
        );
    }
    if (!s && (g > 0.5 || q > 1.5))
      return fail(
        "Outside the selected BSW bands. Ask an engineer to assess these loads.",
      );
    data = [];
    function add(name, d, grade, spans) {
      pitches[s].forEach((c, i) => {
        const max = spans[i];
        if (
          (m !== 1 && max < L) ||
          d > n("depth") ||
          (!s && idx("grade") && $("grade").value !== grade) ||
          ($("section").value !== "Any" && $("section").value !== name) ||
          (m !== 2 && $("centres").value !== "Any" && +$("centres").value !== c)
        )
          return;
        data.push({
          name,
          d,
          grade,
          c,
          max,
          L: m === 1 ? max : L,
          count: Math.ceil(n("width") / c) + 1,
        });
      });
    }
    if (!s)
      for (const [d, grade, ...a] of bsw)
        add("45 × " + d, d, grade, a.slice(g < 0.25 ? 0 : 4));
    if (s === 1)
      for (const [name, ...a] of jji)
        add("JJI " + name, parseInt(name), "JJI", a.slice(idx("room") ? 0 : 3));
    if (s === 2)
      for (const [name, d, ...a] of sj)
        add(
          name + " · " + d,
          d,
          "TR26",
          a.map((v) => v - 200),
        );
    if (!data.length)
      return fail(
        "No listed option meets these inputs. Review the constraints or seek specific design advice.",
      );
    const rank = (x) => [x.d, -x.c, -x.max, x.d * x.count][idx("sort")];
    data.sort(
      (a, b) =>
        rank(a) - rank(b) ||
        a.d - b.d ||
        b.c - a.c ||
        a.grade.localeCompare(b.grade),
    );
    $("status").textContent =
      (m === 3
        ? "Lowest listed grade · " +
          (data.some((x) => x.grade === "C16") ? "C16" : "C24")
        : data.length + " table " + (data.length === 1 ? "match" : "matches")) +
      " · " +
      (s === 1 ? "engineering" : "clear") +
      " span";
    $("view").hidden = false;
    $("rows").innerHTML = data
      .map(
        (x, i) =>
          `<tr><td><button data-i="${i}" aria-label="View ${x.name} ${x.grade} at ${x.c} centres">${x.name}</button></td><td>${x.grade}</td><td>${x.c}</td><td>${x.max}</td><td>${m === 1 ? "—" : x.max - L}</td></tr>`,
      )
      .join("");
    draw(0);
  }
  function draw(i) {
    selected = i;
    document
      .querySelectorAll("#rows button")
      .forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    const { L, d, name, c, count, grade } = data[i],
      w = n("width"),
      s = idx("system"),
      v = idx("camera");
    const quantity = !s
      ? " · " + ((count * 45 * d * L) / 1e9).toFixed(3) + " m³ clear-run timber"
      : "";
    $("takeoff").textContent =
      count +
      " joist lines · " +
      (count - 1) +
      " bays at up to " +
      c +
      " mm" +
      quantity +
      ". Excludes bearings, trimming, doubling and waste. Last bay may be shorter. Schematic, profile simplified.";
    const dx = v === 0 ? 0.55 : v === 1 ? 0 : 1,
      dy = v === 0 ? 0.52 : v === 1 ? 1 : 0;
    const run = v === 2 ? 0 : L,
      h = v === 1 ? 0 : d;
    const tilt = v === 0 ? 0.16 : 0;
    const k = Math.min(
      510 / (run + w * dx + 90),
      (v === 2 ? 145 : 214) / (w * dy + h + 90 + run * tilt),
    );
    const pt = (x, y, z) =>
      [
        300 + k * (x - run / 2 + dx * (y - w / 2)),
        156 + k * ((w / 2 - y) * dy + z - h / 2 + (x - run / 2) * tilt),
      ].join(",");
    let shapes = "";
    const poly = (points, fill) =>
      (shapes +=
        '<polygon points="' +
        points.join(" ") +
        '" fill="' +
        fill +
        '" stroke="#214656" stroke-width=".85"/>');
    if (!v) {
      for (const x of [0, run]) {
        const rail = (y, z) => pt(x, y, h + z);
        poly([rail(0, 0), rail(w, 0), rail(w, 110), rail(0, 110)], "#9baeb5");
      }
    }
    for (let j = count - 1; j >= 0; j--) {
      const y = Math.min(j * c, w),
        b = s === 2 ? 36 : 22.5;
      const a = pt(0, y - b, 0),
        e = pt(run, y - b, 0),
        f = pt(run, y + b, 0),
        g = pt(0, y + b, 0);
      if (v !== 2) poly([a, e, f, g], j ? "#b6d9d6" : "#58c0b1");
      if (v !== 1) {
        if (s === 2 && v === 0) {
          const strip = (x, z) => pt(x, y - b, z);
          for (const z of [0, h - 47])
            poly(
              [
                strip(0, z),
                strip(run, z),
                strip(run, z + 47),
                strip(0, z + 47),
              ],
              "#439691",
            );
          const steps = 2 * Math.ceil(run / 600);
          shapes +=
            '<polyline fill="none" stroke="#688695" stroke-width="2" points="' +
            Array.from({ length: steps + 1 }, (_, i) =>
              strip((i * run) / steps, i % 2 ? 47 : h - 47),
            ).join(" ") +
            '"/>';
        } else
          poly(
            [a, e, pt(run, y - b, h), pt(0, y - b, h)],
            j ? "#699fa6" : "#197672",
          );
        poly([e, f, pt(run, y + b, h), pt(run, y - b, h)], "#eac391");
      }
    }
    if (v === 2) {
      const dimY = 156 + (k * h) / 2 + 25;
      const left = 300 - (k * w) / 2,
        right = 600 - left;
      shapes += `<path stroke="currentColor" d="M${left} ${dimY}H${right}m-4 5 8 -10M${left - 4} ${dimY + 5}l8 -10"/><text x="300" y="${dimY + 21}" fill="currentColor" font-size="16" text-anchor="middle">${w} mm axis to axis</text>`;
    }
    $("drawing").innerHTML =
      `<svg viewBox="0 0 600 316" role="img" aria-label="${count} joist lines across ${w} mm"><g fill="currentColor" text-anchor="middle" font-size="19"><text x="300" y="27">${name} · ${grade} · ${c} mm centres</text>${shapes}<text x="300" y="301">${L} span × ${w} across · ${d} deep (mm)</text></g></svg>`;
  }
  $("rows").onclick = (e) => {
    const b = e.target.closest("tr")?.querySelector("button");
    if (b) draw(+b.dataset.i);
  };
  $("inputs").oninput = (e) => {
    const id = e.target.id;
    if (id === "system" && idx("system") && idx("mode") === 3)
      $("mode").selectedIndex = 0;
    $("mode").options[3].disabled = !!idx("system");
    if (["system", "mode"].includes(id)) configure(id === "system");
    if (id === "room") loads();
    calculate();
  };
  $("sort").onchange = calculate;
  $("camera").onchange = () => draw(selected);
  configure(true);
  calculate();
})();
