import {$, element, post, evidence} from "./dom.js";
import {bars} from "./charts.js";

export function initializeAssistant(){
  const form=$("question-form"), input=$("question");
  $("prompts").addEventListener("click",event=>{
    const prompt=event.target.closest("[data-question]");
    if(prompt){input.value=prompt.dataset.question;form.requestSubmit();}
  });
  form.addEventListener("submit",async event=>{
    event.preventDefault();
    const button=form.querySelector("button");
    if(button.disabled)return;
    const question=input.value.trim();
    if(question.length<3)return;
    const conversation=$("conversation");
    conversation.append(element("div",question,"message user"));
    const response=element("article","Searching review evidence…","message answer");
    conversation.append(response);
    input.value="";button.disabled=true;
    try{
      const data=await post("/api/ask",{question,product:$("product").value});
      response.replaceChildren(element("p",data.answer));
      response.prepend(element("p",data.mode==="rag"?"LLM synthesis":"Evidence summary","eyebrow"));
      if(data.chart?.length){
        response.append(element("h3","Rating distribution of matching evidence"));
        const chart=element("div","","bars");bars(chart,data.chart);response.append(chart);
      }
      response.append(element("h3",data.mode==="rag"?"Cited review evidence":"Matching review evidence"),evidence(data.sources));
    }catch(error){response.textContent=error.message;}
    finally{button.disabled=false;input.focus();}
  });
}
