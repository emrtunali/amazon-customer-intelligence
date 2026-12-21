export const $ = id => document.getElementById(id);
export const number = n => n == null ? "—" : n.toLocaleString();
export const percent = n => n == null ? "—" : number(n) + "%";

export function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

export async function api(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error("Request failed. Please try again.");
  return response.json();
}

export function post(path, body) {
  return api(path, {method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(body)});
}

export function evidence(rows) {
  const grid = element("div", "", "evidence-grid");
  for (const row of rows) {
    const card = element("article", "", "evidence");
    card.append(element("strong", `${row.rating}/5 · ${row.id}`),
      element("h4", row.title || "Customer review"),
      element("p", row.body.slice(0, 200) + (row.body.length > 200 ? "…" : "")));
    const details = element("details");
    details.append(element("summary", "Read full review"),
      element("p", row.body), element("small", "ASIN: " + row.product));
    card.append(details);
    grid.append(card);
  }
  if (!rows.length) grid.append(element("p", "No matching review evidence.", "empty"));
  return grid;
}

export function metric(label, value, detail) {
  const article = element("article", "", "metric");
  article.append(element("div", label, "metric-label"), element("strong", value), element("small", detail));
  return article;
}

export function empty(message) {
  return element("p", message, "empty");
}
