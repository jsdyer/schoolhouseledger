import { byId, element, number, sourceLink } from "./ui.mjs?v=desks";
import { annualCosts, deskState, deskLink, deskYear, winningIndex } from "./desk-model.mjs";

const get = name => byId("desks-" + name);
const dollars = n => "$" + number(n);
const cents = n => "$" + n.toLocaleString("en-CA",{minimumFractionDigits:2,maximumFractionDigits:2});
const play = "#desks=" + deskYear + "&view=play";

export function deskGame(data) {
  const rows = annualCosts(data.schools);
  const panel = byId("desks");
  const opening = deskState(rows,play);
  get("open").hidden = !opening;
  if (!opening) return () => false;
  const source = row => data.source + "#page=" + row.page;
  const cards = Array.from(get("cards").children);
  const all = get("all"), board = get("board");
  const sorted = [...rows].sort((a,b)=>a.label.localeCompare(b.label,"en"));
  let state;

  const sameTotal = rows.every(row=>row.total===rows[0].total);
  get("insight").textContent = sameTotal
    ? "All " + rows.length + " schools in this edition reported " + dollars(rows[0].total) +
      " each. Enrolment ranged from " + Math.min(...rows.map(r=>r.enrolled)) + " to " + Math.max(...rows.map(r=>r.enrolled)) + "."
    : "Compare annual spending divided by enrolment for each school in this edition.";
  const scale = Math.max(1,rows[0].pupil);
  get("ranks").replaceChildren(...rows.map(row=>{
    const link = sourceLink("",source(row));
    const track = element("span"), bar = element("i");
    bar.style.width = row.pupil/scale * 100 + "%";
    track.setAttribute("aria-hidden","true");
    track.append(bar);
    link.append(element("b",row.label),element("span",row.enrolled+" pupils"),element("strong",cents(row.pupil)),track);
    return link;
  }));

  const labels = [...opening.pair.map(r=>r.label),"A tie"];
  get("picks").replaceChildren(...labels.map((label,i)=>{
    const button = element("button",label);
    button.type = "button";
    button.onclick = () => {
      state.answer = true;
      update(i);
      focusTitle();
    };
    return button;
  }));
  cards.forEach((card,i)=>{
    const select = card.querySelector("select");
    select.replaceChildren(...sorted.map(r=>new Option(r.label,r.name)));
    select.onchange = () => {
      const chosen = rows.find(r=>r.name===select.value);
      if (chosen===state.pair[1-i]) state.pair.reverse();
      else state.pair[i] = chosen;
      update();
    };
  });

  function focusTitle() {
    get("title").focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function draw(pick=null) {
    const {pair,answer,per} = state;
    const key = per ? "pupil" : "total";
    const win = winningIndex(pair,per);
    const maximum = Math.max(1,...pair.map(r=>r[key]));
    const status = pick===null ? "" : pick===win ? "Correct! " : "You chose " + labels[pick] + ". ";
    let message = "One desk for each pupil enrolled that year.";
    if (answer && per) {
      message = win===2 ? "Both came to " + cents(pair[0].pupil) + " per pupil." :
        pair[win].label + " spent " + cents(Math.abs(pair[0].pupil - pair[1].pupil)) + " more per pupil.";
    } else if (answer) {
      message = win===2 ? "Both spent " + dollars(pair[0].total) + " that year." :
        pair[win].label + " spent " + dollars(Math.abs(pair[0].total - pair[1].total)) + " more.";
    }
    get("title").textContent = !answer ? "Which school spent more?" :
      per ? "Spending per pupil" : win===2 ? "It’s a tie!" : "Annual spending";
    get("result").textContent = status + message;
    get("picks").hidden = answer;
    get("actions").hidden = !answer;
    get("retry").hidden = !answer;
    get("per").textContent = per ? "Yearly totals" : "Per pupil";
    get("guide").textContent = per ? "Annual total ÷ pupils enrolled. Rounded to the nearest cent." :
      answer ? "Switch schools above or divide the totals by enrolment." : "Pick a school or call a tie. Compare total spending for the year.";
    cards.forEach((card,i)=>{
      const row = pair[i];
      const name = card.querySelector("h3"), select = card.querySelector("select");
      select.hidden = !answer;
      select.value = row.name;
      name.hidden = answer;
      name.textContent = row.label;
      card.querySelector(".desk-count").textContent = number(row.enrolled) + " enrolled";
      const pupils = card.querySelector(".desk-pupils");
      if (pupils.childElementCount !== row.enrolled) {
        pupils.replaceChildren(...Array.from({length:row.enrolled},()=>element("i")));
      }
      const bill = card.querySelector(".desk-bill");
      bill.querySelector("strong").textContent = !answer ? "$ ?" : per ? cents(row.pupil) : dollars(row.total);
      bill.querySelector("span").style.width = (answer ? row[key]/maximum*100 : 0)+"%";
    });
    board.hidden = !state.all;
    all.setAttribute("aria-expanded",String(state.all));
    all.textContent = state.all ? "Hide list" : "All " + rows.length + " schools";
    get("register").href = "#" + new URLSearchParams({school:pair[0].name,compare:pair[1].name,year:deskYear});
    get("proof").hidden = !answer;
    get("proof").replaceChildren(element("span","BC public schools report · 1894–95"),
      ...pair.map(row=>sourceLink(row.label + " p. " + row.printed + " ↗",source(row))),
      element("small","Each desk represents a pupil enrolled at some point in the year. Daily attendance varied. The report’s printed costs per pupil can differ by a cent from the rounded values here."));
    get("copy").textContent = answer ? "Copy result" : "Copy game";
    get("manual").hidden = true;
  }
  function update(pick) {
    window.history.replaceState(null,"",deskLink(state));
    draw(pick);
  }
  get("per").onclick = () => {state.per = !state.per; update();};
  all.onclick = () => {
    state.all = !state.all;
    update();
    if (state.all) {
      board.focus({preventScroll:true});
      board.scrollIntoView({block:"nearest"});
    }
  };
  get("retry").onclick = () => {
    state = deskState(rows,play);
    update();
    focusTitle();
  };
  get("copy").onclick = async () => {
    const url = new URL(deskLink(state),location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      get("copy").textContent = "Copied!";
    } catch {
      const manual = get("manual"), field = manual.querySelector("input");
      manual.hidden = false;
      field.value = url;
      field.select();
    }
  };

  return () => {
    state = deskState(rows,location.hash);
    panel.hidden = !state;
    if (!state) return false;
    draw();
    focusTitle();
    return true;
  };
}
