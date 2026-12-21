import {$, api} from "./dom.js";
import {renderOverview, renderJourney, renderOpportunities} from "./overview.js";
import {initializeProducts, loadProducts} from "./products.js";
import {initializeAssistant} from "./assistant.js";
import {initializeModel} from "./model.js";

const views=[...document.querySelectorAll(".view")];
let sequence=0;

function route(){
  const name=location.hash.slice(1)||"overview";
  const active=views.find(view=>view.id===name)||views[0];
  for(const view of views)view.hidden=view!==active;
  document.querySelectorAll("nav a").forEach(link=>{
    const selected=link.hash==="#"+active.id;
    link.classList.toggle("active",selected);
    if(selected)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
  });
  $("page-title").textContent=active.dataset.title;
  document.querySelector(".filter-wrap").hidden=["products","model"].includes(active.id);
  window.scrollTo({top:0,behavior:"instant"});
  if(active.id==="products")loadProducts();
}

async function load(){
  const request=++sequence, selection=$("product").value;
  try{
    const data=await api("/api/dashboard?product="+encodeURIComponent(selection));
    if(request!==sequence)return;
    $("product").replaceChildren(new Option("All reviews",""),...data.products.map(id=>new Option(data.catalog[id]?.title?.slice(0,65)||id,id)));
    $("product").value=selection;
    $("status").hidden=!!data.total;
    $("status").textContent=data.total?"":"No reviews in this scope. Import the research dataset to get started.";
    renderOverview(data);renderJourney(data.journey);renderOpportunities(data.opportunities);
  }catch(error){if(request===sequence){$("status").hidden=false;$("status").textContent=error.message;}}
}

$("product").onchange=load;
window.addEventListener("signal:scope",event=>{$("product").value=event.detail;load();});
window.addEventListener("hashchange",route);
initializeProducts();initializeAssistant();initializeModel();route();load();
