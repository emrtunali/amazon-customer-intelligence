import {$, element, number, percent, empty, evidence} from "./dom.js";
import {bars, ratingTrend} from "./charts.js";

export function renderOverview(data) {
  $("average").textContent=number(data.average);
  const rounded=Math.round(data.average || 0);
  $("stars").textContent="★".repeat(rounded)+"☆".repeat(5-rounded);
  $("total").textContent=number(data.total)+" customer reviews";
  $("volume").textContent=number(data.total);
  $("negative").textContent=percent(data.negative_rate);
  $("verified").textContent=percent(data.verified_rate);
  $("pulse").textContent=percent(data.negative_rate===null?null:Math.round(100-data.negative_rate));
  const renderTrend=()=>{
    const window=Number($("trend-window").value);
    ratingTrend($("trend"),window?data.trend.slice(-window):data.trend);
  };
  $("trend-window").onchange=renderTrend;
  renderTrend();
  bars($("distribution"),data.distribution.map((count,index)=>({name:`${index+1} ${index===0?"star":"stars"}`,count})).reverse());
  $("overview-opportunities").replaceChildren(...data.opportunities.slice(0,3).map(item=>{
    const a=element("a","","insight");
    a.href="#opportunities";
    a.append(element("h3",item.name),element("strong",number(item.count)),element("p","Matching low-rated reviews · "+percent(item.share)));
    return a;
  }));
}

export function renderJourney(stages) {
  const map=$("journey-map");
  map.replaceChildren();
  const select = (stage, button) => {
    [...map.children].forEach(child=>{child.classList.toggle("active",child===button);child.setAttribute("aria-pressed",String(child===button));});
    $("journey-title").textContent=stage.name;
    $("journey-action").textContent=stage.action;
    $("journey-evidence").replaceChildren(evidence(stage.sources));
    $("journey-evidence").className="";
  };
  stages.forEach((stage,index)=>{
    const button=element("button","","journey-stage");
    button.type="button";button.setAttribute("aria-pressed","false");
    const track=element("div","","stage-track");
    const fill=element("span");fill.style.width=stage.share+"%";track.append(fill);
    button.append(element("span",stage.name,"stage-name"),element("strong",number(stage.count)),element("small",percent(stage.share)+" of low ratings"),track);
    button.onclick=()=>select(stage,button);
    map.append(button);
    if(index===0)select(stage,button);
  });
}

export function renderOpportunities(items) {
  const target=$("opportunity-list");
  target.replaceChildren();
  if(!items.length){target.append(empty("No opportunity signals."));return;}
  for(const item of items){
    const card=element("article","","panel opportunity-card");
    const score=element("div","","opportunity-number");
    score.append(element("strong",number(item.count)),element("small","matching reviews"));
    const info=element("div");
    const details=element("details");
    details.append(element("summary","Inspect supporting reviews"),evidence(item.sources));
    info.append(element("h3",item.name+" · "+percent(item.share)+" of low ratings"),element("p",item.action,"muted"),details);
    card.append(score,info);target.append(card);
  }
}
