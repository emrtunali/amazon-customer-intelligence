import {$, api, post, element, metric, percent} from "./dom.js";
import {precisionRecall, weights} from "./charts.js";

function renderMatrix(matrix){
  const grid=element("div","","matrix");
  for(const label of ["","Predicted 0","Predicted 1"])grid.append(element("span",label));
  matrix.forEach((row,index)=>{
    grid.append(element("span","Actual "+index));
    row.forEach((count,column)=>grid.append(element("div",String(count),"matrix-cell"+(index!==column?" error":""))));
  });
  $("confusion").replaceChildren(grid);
}

async function evaluate(){
  const button=$("evaluate");
  button.disabled=true;$("model-status").textContent="Training and evaluating on held-out reviews…";
  try{
    const report=await api("/api/model");
    if(report.status!=="ready"){$("model-status").textContent="Insufficient training data.";return;}
    $("model-status").textContent=`Training: ${report.train_size.toLocaleString()} reviews · Test: ${report.test_size.toLocaleString()} reviews · Model: TF-IDF + logistic regression`;
    $("model-metrics").replaceChildren(
      metric("Accuracy",percent(Math.round(report.metrics.accuracy*1000)/10),"Overall test performance"),
      metric("Negative F1",report.metrics["1"]["f1-score"].toFixed(3),"Low-rating class"),
      metric("ROC AUC",report.roc_auc.toFixed(3),"Ranking performance"),
      metric("Average precision",report.average_precision.toFixed(3),"Precision–recall summary"));
    renderMatrix(report.confusion);
    precisionRecall($("pr-chart"),report.curve);
    const groups=$("feature-weights");groups.replaceChildren();
    for(const [label,items] of [["Toward low rating",report.features.filter(f=>f.weight>0)],["Toward higher rating",report.features.filter(f=>f.weight<0)]]){
      const group=element("div","","weight-group"),chart=element("div");
      group.append(element("h4",label),chart);weights(chart,items);groups.append(group);
    }
    $("model-results").hidden=false;
  }catch(error){$("model-status").textContent=error.message;}
  finally{button.disabled=false;}
}

export function initializeModel(){
  $("evaluate").onclick=evaluate;
  $("prediction-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const button=event.currentTarget.querySelector("button"),result=$("prediction-result");
    button.disabled=true;result.textContent="Analyzing review…";
    try{
      const data=await post("/api/predict",{text:$("prediction-text").value.trim()});
      const chart=element("div","","weight-grid");
      weights(chart,data.terms);
      result.replaceChildren(metric("Estimated low-rating probability",percent(Math.round(data.probability*1000)/10),"Model score, not a calibrated risk estimate"),element("h3","Most influential terms"),chart);
    }catch(error){result.textContent=error.message;}
    finally{button.disabled=false;}
  });
}
