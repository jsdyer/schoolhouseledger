// The only year with expenditure in this edition. Missing values stay missing.
export const deskYear = 1895;
const opening = ["Aldergrove", "Cloverdale"];

export function annualCosts(schools) {
  return Object.entries(schools).flatMap(([name, school]) => {
    const row = school.years[deskYear];
    if (!row || !Number.isInteger(row.enrolled) || row.enrolled <= 0 ||
        !Number.isFinite(row.spending) || row.spending < 0) return [];
    return [{
      name, label:name.replace(", East", " East"),
      printed:school.printed, page:school.page,
      enrolled:row.enrolled, total:row.spending, pupil:row.spending / row.enrolled,
    }];
  }).sort((a,b) => b.pupil - a.pupil || a.name.localeCompare(b.name,"en"));
}

export function deskState(rows, hash) {
  const params = new URLSearchParams(hash.slice(1));
  if (params.get("desks") !== String(deskYear)) return null;
  const answer = params.get("view") === "answer";
  const find = name => rows.find(r=>r.name===name);
  const pair = opening.map(find);
  if (!pair.every(Boolean)) return null;
  const [first,second] = ["first","second"].map(key=>find(params.get(key)));
  return {
    pair:answer && first && second && first!==second ? [first,second] : pair,
    answer, per:answer && params.get("unit")==="pupil",
    all:answer && params.get("all")==="1",
  };
}

export function deskLink({pair,answer,per,all}) {
  const params = new URLSearchParams({desks:deskYear,view:answer ? "answer" : "play"});
  if (answer) {
    if (pair.some((row,i)=>row.name!==opening[i])) {
      params.set("first",pair[0].name);
      params.set("second",pair[1].name);
    }
    if (per) params.set("unit","pupil");
    if (all) params.set("all","1");
  }
  return "#" + params;
}

export function winningIndex([a,b], per=false) {
  // Compare unrounded quotients. The two source figures may have different denominators.
  const left = per ? a.pupil : a.total, right = per ? b.pupil : b.total;
  return left === right ? 2 : left > right ? 0 : 1;
}
