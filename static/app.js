const $ = id => document.getElementById(id);
const number = n => n == null ? "—" : n.toLocaleString();
const percent = n => n == null ? "—" : number(n) + "%";
const create = (tag, text, cls) => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
async function api(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error("Request could not be completed.");
  return response.json();
}
function bars(id, items) {
  const target = $(id);
  target.replaceChildren();
  const max = Math.max(1, ...items.map(i => i.count));
  for (const {name, count} of items) {
    const row = create("div", "", "bar-row");
    const track = create("div", "", "track");
    const fill = create("div", "", "fill");
    fill.style.width = count / max * 100 + "%";
    track.append(fill);
    row.append(create("span", name), track, create("span", number(count)));
    target.append(row);
  }
  if (!items.length) target.textContent = "No review data available.";
}
function trend(points) {
  const target = $("trend");
  target.replaceChildren();
  if (!points.length) { target.textContent = "Import reviews to see historical ratings."; return; }
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 400 170");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Monthly average rating, scale 1 to 5");
  const add = (tag, attrs, text) => {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if(text) node.textContent = text;
    svg.append(node); return node;
  };
  for(let star=1;star<=5;star++){
    const y = 140-(star-1)*30;
    add("line",{x1:25,x2:390,y1:y,y2:y,stroke:"#e6e8de"});
    add("text",{x:4,y:y+3},String(star));
  }
  const coords = points.map((p,i)=>[25+i*365/Math.max(1,points.length-1),140-(p.rating-1)*30]);
  add("polyline",{points:coords.map(c=>c.join(",")).join(" "),fill:"none",stroke:"#6a9b30","stroke-width":2.5,"stroke-linejoin":"round"});
  coords.forEach(([x,y],i)=>{const dot=add("circle",{cx:x,cy:y,r:2.5,fill:"#6a9b30"});const title=document.createElementNS(ns,"title");title.textContent=points[i].month+": "+points[i].rating;dot.append(title);});
  add("text",{x:25,y:163},points[0].month);
  if(points.length>1)add("text",{x:390,y:163,"text-anchor":"end"},points.at(-1).month);
  target.append(svg);
}
function voices(target, rows) {
  target.replaceChildren();
  for(const row of rows){
    const card=create("div","","review");
    card.append(create("strong",row.rating+" / 5 · "+row.id),create("p",row.title || "Customer review"),create("p",row.body.slice(0,280)));
    target.append(card);
  }
}
async function load(){
  try {
    const data=await api("/api/dashboard?product="+encodeURIComponent($("product").value));
    const selection=$("product").value;
    $("product").replaceChildren(new Option("All products",""),...data.products.map(p=>new Option(p,p)));
    $("product").value=selection;
    $("average").textContent=number(data.average);
    const rounded = Math.round(data.average || 0);
    $("stars").textContent = "★".repeat(rounded) + "☆".repeat(5-rounded);
    $("volume").textContent=number(data.total);
    $("total").textContent=number(data.total)+" customer reviews";
    $("negative").textContent=percent(data.negative_rate);
    $("verified").textContent=percent(data.verified_rate);
    $("pulse").textContent=percent(data.negative_rate===null?null:Math.round(100-data.negative_rate));
    $("status").textContent=data.total?"":"No reviews imported yet. Run the documented ingestion command to populate Signal.";
    trend(data.trend);
    bars("distribution",data.distribution.map((count,i)=>({name:(i+1)+" stars",count})).reverse());
    bars("topics",data.topics);
    voices($("voices"),data.reviews.slice(0,3));
  }catch(error){$("status").textContent=error.message;}
}
$("product").addEventListener("change",load);
$("question-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const button=event.currentTarget.querySelector("button");
  button.disabled=true;$("response").textContent="Searching review evidence…";
  try{
    const data=await api("/api/ask",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question:$("question").value,product:$("product").value})});
    const sources=create("div","");
    voices(sources,data.sources);
    $("response").replaceChildren(create("p",data.answer),sources);
  }catch(error){$("response").textContent=error.message;}finally{button.disabled=false;}
});
$("evaluate").addEventListener("click",async()=>{
  $("evaluate").disabled=true;$("metrics").textContent="Training and evaluating…";
  try{
    const data=await api("/api/model");
    $("metrics").textContent=data.status==="ready"? "Held-out sample: "+data.test_size+" reviews · Negative class F1: "+data.metrics["1"]["f1-score"].toFixed(3)+" · Accuracy: "+data.metrics.accuracy.toFixed(3):"Insufficient labeled reviews to evaluate.";
  }catch(error){$("metrics").textContent=error.message;}finally{$("evaluate").disabled=false;}
});
load();
