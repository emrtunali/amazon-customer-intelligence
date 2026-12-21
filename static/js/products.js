import {$, api, element, number, percent, empty} from "./dom.js";

const selection=new Set();
let rows=[], page=0, loadId=0;
const PAGE_SIZE=12;

function matching(){
  const search=$("product-search").value.trim().toUpperCase();
  return rows.filter(row=>[row.id,row.title,row.store].some(value=>String(value||"").toUpperCase().includes(search)));
}

function render(){
  const matches=matching();
  const totalPages=Math.max(1,Math.ceil(matches.length/PAGE_SIZE));
  page=Math.min(page,totalPages-1);
  $("product-page").textContent=`${matches.length} products · Page ${page+1} of ${totalPages}`;
  $("prev-page").disabled=page===0;
  $("next-page").disabled=page>=totalPages-1;
  const table=$("product-rows");
  table.replaceChildren();
  for(const row of matches.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
    const tr=element("tr");
    const control=element("td");
    const checkbox=element("input");checkbox.type="checkbox";
    checkbox.checked=selection.has(row.id);
    checkbox.disabled=selection.size>=4&&!checkbox.checked;
    checkbox.setAttribute("aria-label","Compare "+row.id);
    checkbox.onchange=()=>{
      if(checkbox.checked)selection.add(row.id);else selection.delete(row.id);
      render();compare();
    };
    control.append(checkbox);
    const product=element("td","","product-name");
    product.append(element("strong",row.title||row.id),element("small",[row.store,row.id].filter(Boolean).join(" · ")));
    tr.append(control,product,element("td",number(row.count)),
      element("td",number(row.average)),element("td",percent(row.negative_rate)));
    const risk=element("td");risk.append(element("span",percent(row.risk),"risk-value"));
    tr.append(risk,element("td",row.leading_issue||"—"));table.append(tr);
  }
  if(!matches.length){const tr=element("tr"),td=element("td","No products match.");td.colSpan=7;tr.append(td);table.append(tr);}
}

async function compare(){
  const target=$("comparison");
  if(!selection.size){target.replaceChildren(empty("Select products in the table to compare."));return;}
  const requested=[...selection].join("|");
  try{
    const query=new URLSearchParams([...selection].map(id=>["product",id]));
    const data=await api("/api/compare?"+query);
    if(requested!==[...selection].join("|"))return;
    target.replaceChildren(...data.map(item=>{
      const card=element("article","","panel compare-card");
      const list=element("dl");
      for(const [label,value] of [["Reviews",number(item.count)],["Average rating",number(item.average)],["Low ratings",percent(item.negative_rate)],["Risk bound",percent(item.risk)],["Top signal",item.leading_issue||"—"]]){
        list.append(element("dt",label),element("dd",value));
      }
      const link=element("button","Explore reviews ↗","secondary");
      link.onclick=()=>{window.dispatchEvent(new CustomEvent("signal:scope",{detail:item.id}));location.hash="overview";};
      card.append(element("h3",item.title||item.id),element("p",item.id,"muted"),list,link);return card;
    }));
  }catch(error){target.replaceChildren(empty(error.message));}
}

export async function loadProducts(){
  const id=++loadId;
  try{
    const data=await api("/api/products?minimum="+$("min-reviews").value);
    if(id!==loadId)return;
    rows=data;page=0;render();
  }catch(error){$("product-page").textContent=error.message;}
}

export function initializeProducts(){
  $("product-search").oninput=()=>{page=0;render();};
  $("min-reviews").onchange=loadProducts;
  $("prev-page").onclick=()=>{page--;render();};
  $("next-page").onclick=()=>{page++;render();};
  $("clear-comparison").onclick=()=>{selection.clear();render();compare();};
  compare();
}
