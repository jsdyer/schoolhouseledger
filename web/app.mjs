import {
  byId,
  element,
  choices,
  number,
  sourceLink,
  table,
  downloadCsv,
  loadEdition,
  failed,
} from "./ui.mjs?v=desks";
import { deskGame } from "./desks.mjs";
import { history, schoolYear, attendanceValue, registerRows } from "./model.mjs?v=register";
try {
  const data = await loadEdition("school-year records");
  const names = Object.keys(data.schools).sort();
  const registerMetric = byId("register-metric");
  for (const id of ["first", "second"])
    choices(
      id,
      names.map((s) => [s, s.replace(", East", " East")]),
    );
  choices(
    "year",
    data.years.map((y) => [y, schoolYear(y)]),
  );
  // Keep the select as the narrow-screen control. Both views share the URL.
  const years = byId("years");
  for (const year of data.years) {
    const button = element("button", schoolYear(year));
    button.type = "button";
    button.value = year;
    button.onclick = () => {
      byId("year").value = year;
      byId("year").dispatchEvent(new Event("change", {bubbles:true}));
    };
    years.append(button);
  }
  const roll = byId("roll");
  function drawRoll(pair, selected, labels, year) {
    // Use the same zero and upper bound across schools and years.
    const maximum = Math.max(1, ...pair.flatMap(s =>
      Object.values(s.years).flatMap(r => [r.enrolled, r.daily])));
    roll.replaceChildren();
    selected.forEach((record, i) => {
      const sheet = element("article");
      sheet.append(element("h3", labels[i]), element("small", schoolYear(year)));
      if (!record) {
        sheet.append(element("p", "No entry for this school year."));
      } else {
        for (const [caption, value, key] of [
          ["Enrolled", record.enrolled, "enrolled"],
          ["Daily average", record.daily, "daily"],
        ]) {
          const line = element("div");
          line.className = key;
          line.append(element("span", caption), element("strong", number(value)));
          const track = element("div"), bar = element("div");
          track.className = "track";
          track.setAttribute("aria-hidden", "true");
          bar.style.width = (100 * value / maximum) + "%";
          track.append(bar);
          line.append(track);
          sheet.append(line);
        }
        sheet.append(sourceLink("Report page " + pair[i].printed,
          data.source + "#page=" + pair[i].page));
      }
      roll.append(sheet);
    });
    roll.append(element("small", "Both schools use the same scale, from 0 to " +
      number(maximum) + " pupils, across every year shown."));
    roll.hidden = false;
  }
  function readSelection() {
    const params = new URLSearchParams(location.hash.slice(1));
    const first = names.includes(params.get("school")) ? params.get("school") : "Langley, East";
    const second = names.includes(params.get("compare")) ? params.get("compare")
      : first === "Langley" ? "Langley, East" : "Langley";
    registerMetric.value = params.get("order") === "daily" ? "daily" : "enrolled";
    const metric = params.get("metric");
    byId("metric").value = ["daily","enrolled"].includes(metric) ? metric : "ratio";
    const year = Number(params.get("year"));
    byId("first").value = first;
    byId("second").value = second;
    byId("year").value = data.years.includes(year) ? year : data.end;
  }
  const routeDesk = deskGame(data);
  readSelection();
  let csv;
  const money = (n) => (n == null ? "—" : "$" + number(n));
  function renderRegister(year, pair) {
    const rows = registerRows(data.schools, year, registerMetric.value);
    const recorded = rows.filter(row => row.value != null);
    const maximum = recorded[0]?.value || 1;
    const metricLabel = registerMetric.selectedOptions[0].textContent;
    byId("register-year").textContent = schoolYear(year);
    byId("register-summary").textContent = metricLabel + " · " + recorded.length +
      " of " + rows.length + " schools with an entry";
    byId("roster").replaceChildren(...rows.map(({name,value}) => {
      const label = name.replace(", East"," East");
      const item = element("div");
      item.className = "entry";
      const bar = element("div");
      bar.className = "ruling";
      bar.setAttribute("aria-hidden","true");
      if (value != null) {
        const mark = element("span");
        mark.style.width = 100 * value / maximum + "%";
        bar.append(mark);
      }
      const figures = element("div");
      figures.append(element("b",label), bar, element("span", value == null ? "No entry" : number(value)));
      item.append(figures);
      for (const [i,field] of ["first","second"].entries()) {
        const title = i ? "Second" : "First";
        const button = element("button", title);
        button.type = "button";
        button.setAttribute("aria-label",title + " school: " + label);
        button.setAttribute("aria-pressed", String(pair[i] === name));
        button.onclick = () => {
          byId(field).value = name;
          byId(field).dispatchEvent(new Event("change",{bubbles:true}));
          // Restore focus after replacing the register rows.
          byId("roster").children[rows.findIndex(r=>r.name===name)].querySelectorAll("button")[i].focus({preventScroll:true});
        };
        item.append(button);
      }
      return item;
    }));
  }
  byId("view-all").onclick = () => {
    byId("register").open = true;
    byId("register").querySelector("summary").focus({preventScroll:true});
    byId("register").scrollIntoView({block:"start"});
  };
  byId("back-to-pair").onclick = () => {
    byId("register").open = false;
    roll.focus({preventScroll:true});
    roll.scrollIntoView({block:"start"});
  };
  function render() {
    const ids = [byId("first").value, byId("second").value],
      year = +byId("year").value;
    const pair = ids.map((k) => data.schools[k]);
    const selected = pair.map((s) => s.years[year]);
    const labels = ids.map((s) => s.replace(", East", " East"));
    for (const button of years.children)
      button.setAttribute("aria-pressed", String(Number(button.value) === year));
    drawRoll(pair, selected, labels, year);
    renderRegister(year, ids);
    byId("finding").textContent = selected
      .map((r, i) =>
        r
          ? labels[i] +
            " enrolled " +
            r.enrolled +
            " pupils and averaged " +
            number(r.daily) +
            " present per day."
          : labels[i] + " has no entry for " + schoolYear(year) + ".",
      )
      .join(" ");
    function cells(key, format = number) {
      return selected.map((r) => (r && r[key] != null ? format(r[key]) : "—"));
    }
    table(
      "comparison",
      ["Measure", ...labels],
      [
        ["Pupils enrolled", ...cells("enrolled")],
        ["Average daily attendance", ...cells("daily")],
        ["Reported annual expenditure", ...cells("spending", money)],
        ["Monthly teacher salary", ...cells("salary", money)],
        [
          "Source page",
          ...pair.map((s) =>
            sourceLink(
              "Printed p. " + s.printed,
              data.source + "#page=" + s.page,
            ),
          ),
        ],
      ],
    );
    const h = history(...pair, data.years);
    const metric = byId("metric").value;
    const values = h.map(({left,right}) => [left,right].map(r => attendanceValue(r,metric)));
    const ratio = metric === "ratio";
    const top = Math.max(ratio ? 100 : 1, ...values.flat().map(v => Math.ceil(v || 0)));
    byId("scale").textContent = "Both schools use a scale from 0 to " + number(top) + ". " +
      (ratio ? "We divide average daily attendance by everyone enrolled during the year and multiply by 100. Pupils could join or leave during the year, so this cannot measure how often an individual missed school. " : "") +
      "A dash means no figure is available.";
    byId("annual-chart").replaceChildren(...h.map((entry,i) => {
      const label = schoolYear(entry.year);
      const button = element("button");
      button.type = "button";
      button.setAttribute("aria-pressed", String(year === entry.year));
      button.append(element("b", "View " + label));
      values[i].forEach((value,j) => {
        const line = element("span"), track = element("i");
        line.className = "year-line";
        track.setAttribute("aria-hidden", "true");
        if (value != null) {
          const bar = element("em");
          bar.style.width = (100 * value / top) + "%";
          track.append(bar);
        }
        line.append(element("span",labels[j]),track,element("strong",value == null ? "—" : number(value)));
        button.append(line);
      });
      button.onclick = () => {
        byId("year").value = entry.year;
        byId("year").dispatchEvent(new Event("change",{bubbles:true}));
        byId("schools").focus();
        byId("schools").scrollIntoView();
      };
      return button;
    }));
    table(
      "annual",
      [
        "School year",
        labels[0] + " enrolled",
        "Daily average",
        labels[1] + " enrolled",
        "Daily average",
      ],
      h.map(({ year, left, right }) => [
        schoolYear(year),
        left?.enrolled ?? "—",
        left?.daily ?? "—",
        right?.enrolled ?? "—",
        right?.daily ?? "—",
      ]),
    );
    for (const [i, row] of Array.from(byId("annual").tBodies[0].rows).entries()) {
      if (data.years[i] === year) row.className = "current";
    }
    csv = [
      [
        "school",
        "year_ending",
        "enrolment",
        "average_daily_attendance",
        "expenditure_CAD",
        "monthly_teacher_salary_CAD",
        "source",
      ],
    ];
    ids.forEach((s, i) =>
      Object.entries(pair[i].years).forEach(([y, r]) =>
        csv.push([
          s,
          y,
          r.enrolled,
          r.daily,
          r.spending,
          r.salary,
          data.source + "#page=" + pair[i].page,
        ]),
      ),
    );
  }
  byId("csv").onclick = () => downloadCsv("school-comparison.csv", csv);
  document.querySelector("main").addEventListener("change", () => {
    byId("desks").hidden = true;
    const params = new URLSearchParams({
      school: byId("first").value, compare: byId("second").value, year: byId("year").value,
    });
    if (byId("metric").value !== "ratio") params.set("metric",byId("metric").value);
    if (registerMetric.value === "daily") params.set("order","daily");
    window.history.replaceState(null, "", "#" + params);
    render();
  });
  window.addEventListener("hashchange", () => {
    const leavingGame = !byId("desks").hidden;
    if (routeDesk()) return;
    if (!location.hash || new URLSearchParams(location.hash.slice(1)).has("school")) {
      readSelection();
      render();
      if (leavingGame && location.hash) {
        byId("schools").focus({preventScroll:true});
        byId("schools").scrollIntoView();
      }
    }
  });
  render();
  routeDesk();
  byId("view-all").hidden = false;
  if (location.hash === "#attendance") byId("attendance").scrollIntoView();
} catch {
  failed();
}
