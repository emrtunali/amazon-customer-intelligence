import {element, number, empty} from "./dom.js";

export function bars(target, items) {
  target.replaceChildren();
  const maximum = Math.max(1, ...items.map(item => item.count));
  for (const {name,count} of items) {
    const row = element("div", "", "bar-row");
    const track = element("div", "", "bar-track");
    const fill = element("div", "", "bar-fill");
    fill.style.width = count / maximum * 100 + "%";
    track.append(fill);
    row.append(element("span", name), track, element("span", number(count)));
    target.append(row);
  }
  if (!items.length) target.append(empty("No data in this scope."));
}

function svgChart(target, label) {
  target.replaceChildren();
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 420 208");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);
  target.append(svg);
  const add = (tag, attrs, text, parent = svg) => {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key,value]) => node.setAttribute(key,value));
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  };
  return add;
}

function axes(add, yLabels) {
  yLabels.forEach((label,i) => {
    const y = 175 - i * 37.5;
    add("line", {x1:35,x2:405,y1:y,y2:y,stroke:"#e3e9df"});
    add("text", {x:4,y:y+4}, label);
  });
}

export function ratingTrend(target, points) {
  if (!points.length) {target.replaceChildren(empty("No historical reviews.")); return;}
  const add = svgChart(target, "Average rating by month, scale 1 to 5");
  axes(add, ["1","2","3","4","5"]);
  const coordinates = points.map((point,i) => [
    35+i*370/Math.max(1,points.length-1), 175-(point.rating-1)*37.5
  ]);
  add("polyline", {points:coordinates.map(c=>c.join(",")).join(" "),fill:"none",stroke:"#64894a","stroke-width":2.2,"stroke-linejoin":"round"});
  coordinates.forEach(([x,y],i) => {
    const circle=add("circle",{cx:x,cy:y,r:3,fill:"#64894a"});
    add("title",{},`${points[i].month}: ${points[i].rating} / 5 (${points[i].count} reviews)`,circle);
  });
  add("text",{x:35,y:201},points[0].month);
  if(points.length>1) add("text",{x:405,y:201,"text-anchor":"end"},points.at(-1).month);
}

export function precisionRecall(target, curve) {
  if (!curve.length) return;
  const add = svgChart(target,"Precision recall curve");
  axes(add,["0",".25",".5",".75","1"]);
  const points=curve.map(p=>[35+p.recall*370,175-p.precision*150]);
  add("polyline",{points:points.map(p=>p.join(",")).join(" "),stroke:"#618c48","stroke-width":2.5,fill:"none"});
  for(let i=0;i<=4;i++) add("text",{x:35+i*92.5,y:201,"text-anchor":"middle"},String(i/4));
  add("text",{x:219,y:15,"text-anchor":"middle"},"Precision vs. recall");
}

export function weights(target, features) {
  target.replaceChildren();
  const maximum=Math.max(.01,...features.map(f=>Math.abs(f.weight)));
  for(const f of features) {
    const row=element("div","","weight-row"+(f.weight<0?" negative":""));
    const track=element("div","","bar-track");
    const fill=element("div","","bar-fill");
    fill.style.width=Math.abs(f.weight)/maximum*100+"%";
    track.append(fill);
    row.append(element("span",f.word),track,element("span",f.weight.toFixed(2)));
    target.append(row);
  }
  if(!features.length) target.append(empty("No recognized model terms."));
}
