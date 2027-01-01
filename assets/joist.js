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
  let data = [];
  // BSW 72 mm sections, four load bands at 400/450/480/600 centres.
  const wide = [
    [
      145,
      "C16",
      3651,
      3513,
      3440,
      3196,
      3495,
      3363,
      3292,
      3057,
      3363,
      3234,
      3166,
      2938,
      3147,
      3026,
      2960,
      2731,
    ],
    [
      170,
      "C16",
      4267,
      4108,
      4023,
      3739,
      4087,
      3933,
      3852,
      3577,
      3933,
      3784,
      3704,
      3439,
      3682,
      3541,
      3465,
      3167,
    ],
    [
      195,
      "C16",
      4822,
      4700,
      4603,
      4280,
      4676,
      4501,
      4407,
      4096,
      4501,
      4332,
      4241,
      3938,
      4215,
      4055,
      3968,
      3599,
    ],
    [
      220,
      "C16",
      5265,
      5119,
      5041,
      4775,
      5100,
      4957,
      4880,
      4612,
      4957,
      4818,
      4742,
      4439,
      4721,
      4566,
      4487,
      4025,
    ],
    [
      145,
      "C24",
      3904,
      3760,
      3681,
      3423,
      3740,
      3600,
      3524,
      3274,
      3600,
      3464,
      3390,
      3148,
      3370,
      3241,
      3172,
      2942,
    ],
    [
      170,
      "C24",
      4563,
      4394,
      4304,
      4003,
      4372,
      4209,
      4122,
      3831,
      4209,
      4051,
      3966,
      3684,
      3942,
      3792,
      3712,
      3444,
    ],
    [
      195,
      "C24",
      5068,
      4928,
      4852,
      4581,
      4910,
      4773,
      4699,
      4386,
      4773,
      4635,
      4540,
      4218,
      4513,
      4341,
      4249,
      3945,
    ],
    [
      220,
      "C24",
      5532,
      5381,
      5299,
      5023,
      5362,
      5213,
      5132,
      4862,
      5213,
      5068,
      4989,
      4724,
      4967,
      4826,
      4750,
      4445,
    ],
  ];
  function loads() {
    const s = idx("system"),
      r = idx("room"),
      custom = !s && r === 4;
    $("dead").readOnly = $("live").readOnly = !custom;
    $("dead").value =
      s === 2
        ? 0.75
        : s === 1
          ? r
            ? 1.35
            : 0.75
          : [0.5, 0.24, 0.75, 1.25, 0.5][r];
    $("live").value = 1.5;
    if (custom) $("advanced").open = true;
    $("example").textContent =
      s === 1
        ? "Intermediate floor only. Includes an allowance for partitions. Check the limits below."
        : s === 2
          ? "TR26 chords with 0.55 kN/m² above and 0.20 below. Includes self-weight and partition allowance."
          : [
              "Example for a boarded floor with a ceiling below. Check that all permanent layers excluding joists total 0.25–0.50 kN/m².",
              "For a verified build-up below 0.25 kN/m² excluding joists, such as a lightweight suspended floor without a ceiling.",
              "Extra layers such as tile backing or additional plasterboard may bring the total above 0.50 and up to 0.75 kN/m² excluding joists.",
              "Acoustic layers or dense finishes may bring the total above 0.75 and up to 1.25 kN/m² excluding joists.",
              "Enter the permanent weight excluding joists and the domestic imposed load in Advanced.",
            ][r];
    $("basis").textContent = [
      "Exclude joist weight. Presets use example build-ups, not measured loads. Confirm actual build-up. Use Custom to edit.",
      "Engineering span as defined by the supplier. Includes partition allowance. Floor self-weight limit " +
        (r ? "1.0" : "0.4") +
        " kN/m². Imposed point action 2 kN. Width is for quantities only.",
      "Top chord 0.55 + bottom 0.20 kN/m². Includes self-weight and 0.35 partition allowance. Deduct 200 mm from overall length for clear span.",
    ][s];
  }
  function configure(reset) {
    const s = idx("system");
    if (reset) {
      options(
        "room",
        [
          [
            "Boards, finishes and ceiling",
            "Light deck without ceiling",
            "Extra layers or tile backing",
            "Dense acoustic layers",
            "Custom · domestic",
          ],
          ["House · intermediate", "Apartment · intermediate"],
          ["Domestic · TR26"],
        ][s],
      );
      loads();
      $("measureHelp").textContent =
        s === 1
          ? "Use the engineering span confirmed by your JJI supplier. Do not reuse a clear opening or order length."
          : "Measure along the joists between the inside faces of the supports. Exclude the length resting on each support.";
      $("measure").textContent = s === 1 ? "Engineering span" : "Clear span";
    }
    const names =
      s === 1
        ? jji.map((x) => "JJI " + x[0])
        : s === 2
          ? sj.map((x) => x[0] + " · " + x[1])
          : [45, 72].flatMap((w) =>
              [145, 170, 195, 220].map((d) => w + " × " + d),
            );
    options("section", names);
    if (!s) $("section").selectedIndex = 2;
    options("centres", pitches[s]);
    options("pitch", ["Any", ...pitches[s]]);
    for (const id of ["grade", "filterGrade", "thick"]) {
      $(id).parentElement.hidden = !!s;
      $(id).selectedIndex = 0;
    }
  }
  // BSW additional dead load bands up to 0.75 and 1.25 kN/m², in bsw row order
  const heavy = [
    [2873, 2754, 2667, 2387, 2643, 2493, 2414, 2079],
    [3058, 2938, 2875, 2664, 2857, 2745, 2684, 2485],
    [3364, 3194, 3094, 2770, 3066, 2892, 2801, 2505],
    [3579, 3440, 3366, 3119, 3345, 3214, 3144, 2911],
    [3845, 3629, 3516, 3148, 3484, 3287, 3184, 2848],
    [4098, 3940, 3855, 3574, 3832, 3682, 3602, 3352],
    [4300, 4060, 3933, 3523, 3898, 3678, 3563, 3188],
    [4616, 4438, 4343, 4028, 4317, 4149, 4059, 3752],
  ];
  const key = (x) => [x.name, x.c, x.grade].join("|");
  let selectedKey = "";
  let expanded = false,
    sortKey = "max",
    direction = 1;
  function existing(list, L) {
    const s = idx("system"),
      name = $("section").value,
      c = +$("centres").value;
    $("context").textContent =
      $("system").value +
      " · " +
      $("measure").textContent +
      " " +
      (L > 0 ? L + " mm" : "not entered") +
      " · " +
      $("room").value +
      ". Uses loads above, independent of shortlist filters.";
    const box = $("check");
    if (idx("assembly")) {
      box.textContent =
        "Outside the single-joist tables. Check how the pair is supported, fixed together and loaded with a structural engineer. Do not double the listed span or treat two pieces as one wider joist.";
      return;
    }
    const family = list.filter((x) => x.name === name);
    const exact = family.filter((x) => x.c === c);
    const viable = exact.find((x) => x.max >= L);
    const valid = L > 0 && $("span").validity.valid;
    box.innerHTML =
      exact
        .filter((x) => s || !idx("grade") || x.grade === $("grade").value)
        .map((x) => {
          const widest = family
            .filter((y) => y.grade === x.grade && y.max >= L)
            .at(-1);
          return `<div><b>${x.grade} · maximum span ${x.max} mm</b><p>${!valid ? "Enter a whole span in mm above." : (x.max >= L ? "Within the table at " + c + " mm centres." : "Entered span exceeds the table at " + c + " mm centres.") + " " + (widest ? "Widest listed centres for this span · " + widest.c + " mm." : "No listed spacing reaches this span.")}</p></div>`;
        })
        .join("") +
      (!s && valid
        ? `<strong>${viable ? "Lowest listed grade at " + c + " mm centres · " + viable.grade : "Neither listed grade reaches this span at these centres."}</strong>`
        : "");
  }
  function calculate() {
    const s = idx("system"),
      g = n("dead"),
      q = n("live"),
      L = n("span");
    $("context").textContent = "";
    $("check").textContent = "Check the floor loads above.";
    $("summary").textContent = "";
    $("more").hidden = true;
    const fail = (t) => {
      $("status").textContent = t;
      $("view").hidden = true;
      $("rows").replaceChildren();
    };
    if (!$("use").value)
      return fail(
        "These domestic tables cannot establish a size for unknown, heavy or concentrated loads. Ask an engineer to confirm the loading.",
      );
    for (const id of ["dead", "live"]) {
      if (!Number.isFinite(n(id)) || !$(id).validity.valid)
        return fail(
          "Check the value for " + $(id).parentElement.textContent.trim(),
        );
    }
    if (!s && (g > 1.25 || q > 1.5))
      return fail(
        "Outside the selected BSW bands. Ask an engineer to assess these loads.",
      );
    data = [];
    function add(name, d, grade, spans) {
      pitches[s].forEach((c, i) => {
        const max = spans[i];
        data.push({
          name,
          d,
          grade,
          c,
          max,
          L,
          count: Math.ceil((n("width") || 4000) / c) + 1,
        });
      });
    }
    if (!s)
      for (const [i, [d, grade, ...a]] of bsw.entries())
        add(
          "45 × " + d,
          d,
          grade,
          g > 0.5
            ? heavy[i].slice(g > 0.75 ? 4 : 0)
            : a.slice(g < 0.25 ? 0 : 4),
        );
    if (!s)
      for (const [d, grade, ...a] of wide)
        add(
          "72 × " + d,
          d,
          grade,
          a.slice(g < 0.25 ? 0 : g <= 0.5 ? 4 : g <= 0.75 ? 8 : 12),
        );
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
    $("summary").textContent =
      "Floor layers " + g.toFixed(2) + " · room use " + q.toFixed(2) + " kN/m²";
    existing(data, L);
    const validSpan = $("span").validity.valid && L > 0;
    if (!validSpan)
      return fail(
        "Check the span in mm. Enter the " +
          $("measure").textContent.toLowerCase() +
          " for this system.",
      );
    if (!($("width").validity.valid && $("depth").validity.valid))
      return fail("Check the advanced layout values.");
    if (n("width") < 150)
      return fail("Check overall width in mm between outer joist centres.");
    const matches = data
      .filter(
        (x) =>
          x.max >= L &&
          !(x.d > n("depth")) &&
          (!idx("pitch") || x.c === +$("pitch").value) &&
          (!idx("filterGrade") || x.grade === $("filterGrade").value) &&
          (!idx("thick") || parseInt(x.name) === +$("thick").value),
      )
      .sort((a, b) => a.max - b.max);
    const pool = matches.filter((x) => x.max * 100 <= L * 115);
    if (!pool.length) {
      if (matches.length)
        return fail(
          "Longer spans are available. The nearest listed maximum is " +
            matches[0].max +
            " mm, beyond the shortlist limit of " +
            Math.floor((L * 115) / 100) +
            " mm. Compare individual sizes in ‘Check an existing joist’ below.",
        );
      if (data.some((x) => x.max >= L))
        return fail(
          "No listed joist meets the filters. Clear filters below to compare other sizes.",
        );
      return fail(
        "This span exceeds the longest entry for this floor. Try a different system or discuss an intermediate support with an engineer.",
      );
    }
    const best = (fn) => pool.reduce((a, b) => (fn(a) <= fn(b) ? a : b));
    const tags = new Map();
    for (const [title, x] of [
      ["Shallowest", best((x) => x.d)],
      ["Widest centres", best((x) => -x.c)],
      ["Closest span", pool[0]],
      ...(s || !n("width")
        ? []
        : [["Least timber", best((x) => parseInt(x.name) * x.d * x.count)]]),
    ]) {
      tags.set(x, [...(tags.get(x) || []), title]);
    }
    data = expanded
      ? pool
      : [...new Set([...tags.keys(), ...pool])].slice(0, 6);
    const selected = pool.find((x) => key(x) === selectedKey);
    if (selected && !data.includes(selected)) data[data.length - 1] = selected;
    data.sort(
      (a, b) =>
        direction *
        (sortKey === "grade"
          ? a.grade.localeCompare(b.grade)
          : a[sortKey] - b[sortKey] ||
            (sortKey === "d" ? a.name.localeCompare(b.name) : 0)),
    );
    document
      .querySelectorAll("[data-sort]")
      .forEach((btn) =>
        btn.parentElement.setAttribute(
          "aria-sort",
          btn.dataset.sort === sortKey
            ? direction === 1
              ? "ascending"
              : "descending"
            : "none",
        ),
      );
    $("status").textContent = "Joist options";
    $("more").hidden = pool.length <= 6;
    $("more").textContent = expanded
      ? "Show shortlist"
      : "Show all " + pool.length + " in range";
    $("view").hidden = false;
    $("rows").innerHTML = data
      .map(
        (x, i) =>
          `<tr><td><button data-i="${i}" aria-label="View ${x.name} ${x.grade} at ${x.c} centres">${x.name}</button></td><td>${x.grade}</td><td>${x.c}</td><td>${x.max}</td></tr>`,
      )
      .join("");
    $("picks").innerHTML = [...tags]
      .map(
        ([x, t]) =>
          `<button data-i="${data.indexOf(x)}">${t.join(" · ")}<small>${x.name} · ${x.grade} @ ${x.c}</small></button>`,
      )
      .join("");
    draw(selected ? data.indexOf(selected) : 0);
  }
  function draw(i) {
    selectedKey = key(data[i]);
    $("picks")
      .querySelectorAll("button")
      .forEach((b) => b.setAttribute("aria-pressed", +b.dataset.i === i));
    document
      .querySelectorAll("#rows button")
      .forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    const { L, d, name, c, count, grade } = data[i],
      w = n("width") || 4000,
      s = idx("system"),
      v = 0;
    const quantity = !s
      ? " · " +
        ((count * parseInt(name) * d * L) / 1e9).toFixed(3) +
        " m³ clear-run timber"
      : "";
    $("reading").textContent =
      (s
        ? name + " · " + d + " mm deep"
        : parseInt(name) + " mm wide × " + d + " mm deep") +
      " · " +
      c +
      " mm table centres. Check that the chosen deck can span this spacing.";
    $("takeoff").textContent = !$("width").value
      ? "Example drawing across 4 m. Enter the distance between the first and last joist centres for quantities."
      : count +
        " joist lines · " +
        (count - 1) +
        " equal bays at approximately " +
        +(w / (count - 1)).toFixed(2) +
        " mm centres" +
        quantity +
        ". Excludes bearings, trimming, doubling and waste. Check sheet joints and edge support. Schematic only.";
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
      const y = (j * w) / (count - 1),
        b = s === 2 ? 36 : s ? 22.5 : parseInt(name) / 2;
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
      `<svg viewBox="0 0 600 316" role="img" aria-label="${count} joist lines across ${w} mm"><g fill="currentColor" text-anchor="middle" font-size="19"><text x="300" y="27">${name} · ${grade} · ${c} mm table centres</text>${shapes}<text x="300" y="301">${L} span × ${w} across${$("width").value ? "" : " (example)"} · ${d} deep (mm)</text></g></svg>`;
  }
  $("rows").onclick = (e) => {
    const b = e.target.closest("tr")?.querySelector("button");
    if (b) draw(+b.dataset.i);
  };
  $("picks").onclick = (e) => {
    const b = e.target.closest("button");
    if (b) draw(+b.dataset.i);
  };
  $("more").onclick = () => {
    expanded = !expanded;
    calculate();
  };
  $("inputs").oninput = (e) => {
    expanded = false;
    if (e.target.id === "system") {
      if (
        ($("measure").textContent === "Engineering span") !==
        (idx("system") === 1)
      )
        $("span").value = "";
      configure(true);
    }
    if (e.target.id === "room") loads();
    calculate();
  };
  document.querySelectorAll("[data-sort]").forEach(
    (btn) =>
      (btn.onclick = () => {
        direction = sortKey === btn.dataset.sort ? -direction : 1;
        sortKey = btn.dataset.sort;
        calculate();
      }),
  );
  $("filters").oninput = () => {
    expanded = false;
    calculate();
  };
  $("reset").onclick = () => {
    $("depth").value = "";
    for (const id of ["pitch", "filterGrade", "thick"]) $(id).selectedIndex = 0;
    expanded = false;
    calculate();
  };
  $("build").oninput = calculate;
  configure(true);
  calculate();
})();
