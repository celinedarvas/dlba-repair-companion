import {readRepairs, warrantyReminderDate} from "./repair-store.mjs";

const element = (tag, text) => Object.assign(document.createElement(tag), {textContent: text ?? ""});
const displayDate = date => new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {timeZone:"UTC",dateStyle:"medium"});

function external(label, url) {
  const link = element("a", label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function reminder(record) {
  const date = warrantyReminderDate(record.warranty);
  if (!date) return null;
  const today = new Date();
  const localDate = [today.getFullYear(), String(today.getMonth()+1).padStart(2,"0"), String(today.getDate()).padStart(2,"0")].join("-");
  if (record.warranty < localDate) return element("p", "Warranty ended " + displayDate(record.warranty) + ".");
  const start = date < localDate ? localDate : date;
  const end = new Date(start + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  const details = element("details");
  details.append(
    element("summary", "Set a warranty reminder"),
    element("p", date < localDate ? "The warranty ends in less than two months. Add a reminder for today." : "Check your equipment on " + displayDate(start) + ", two months before the warranty ends."),
    element("p", "Open Google Calendar, add an Email notification, then save the event."),
  );
  const parameters = new URLSearchParams({
    action:"TEMPLATE", text:"Check warranty before it ends",
    dates:start.replaceAll("-","") + "/" + end.toISOString().slice(0,10).replaceAll("-",""),
    details:"Warranty ends " + displayDate(record.warranty) + ". Check your Home Manual for the equipment and coverage.",
  });
  details.append(external("Open Google Calendar", "https://calendar.google.com/calendar/render?" + parameters));
  return details;
}

function fixGuide(record) {
  const details = element("details");
  const form = element("form");
  const issue = element("input");
  issue.required = true;
  issue.maxLength = 300;
  issue.placeholder = "Example: Water stays at the bottom after a cycle";
  const label = element("label", "What are you trying to fix?");
  label.append(issue);
  const result = element("div");
  result.setAttribute("aria-live", "polite");
  const key = element("input");
  key.type = "password";
  key.autocomplete = "off";
  key.maxLength = 4096;
  const gemini = element("details");
  const keyLabel = element("label", "Gemini API key (if needed)");
  keyLabel.append(key);
  const ai = element("button", "Ask Gemini for help");
  ai.type = "button";
  gemini.append(element("summary","Get AI help finding a guide"),
    element("p","This sends the item details and problem description to Google Gemini. Leave out personal details."),
    keyLabel, ai);
  const identity = [record.brand, record.model, record.title].filter(Boolean).join(" ");
  function showLinks(query, intro) {
    result.replaceChildren(
      element("p", intro),
      external("Search for the manufacturer’s guide", "https://www.google.com/search?" + new URLSearchParams({q:query + " official manual"})),
      element("br"),
      external("Search YouTube", "https://www.youtube.com/results?" + new URLSearchParams({search_query:query})),
    );
  }
  form.onsubmit = event => {
    event.preventDefault();
    showLinks(identity + " " + issue.value.trim(), record.model
      ? "Use a guide that matches your model."
      : "Find the model on the label so you can check that the guide matches.");
  };
  ai.onclick = async () => {
    if (!issue.reportValidity()) return;
    ai.disabled = true;
    result.textContent = "Finding a guide…";
    try {
      const body = JSON.stringify({item:identity, issue:issue.value.trim(), geminiApiKey:key.value.trim()});
      key.value = "";
      const response = await fetch("/api/repair-guide", {method:"POST", headers:{"Content-Type":"application/json"}, body});
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      showLinks(identity + " " + data.topic, data.next);
    } catch (error) {
      showLinks(identity + " " + issue.value.trim(), (error.message || "Gemini is unavailable.") + " You can still search below.");
    } finally {ai.disabled = false;}
  };
  form.append(label, element("button", "Find a guide"), gemini, result);
  details.append(element("summary","Get help fixing it"), form);
  return details;
}

export function renderManual(records, remove, activeRepair) {
  const output = document.getElementById("records");
  const repairs = readRepairs();
  output.replaceChildren();
  const visible = activeRepair ? records.filter(record => record.repair === activeRepair) : records;
  for (const record of visible) {
    const card = element("article");
    card.className = "entry";
    const repair = repairs.find(item => item.id === record.repair);
    card.append(element("h3", record.title));
    const lines = [
      record.source, [record.brand, record.model].filter(Boolean).join(" · "),
      record.date && "Bought, installed or finished " + displayDate(record.date),
      record.who && "Work done by " + record.who,
      record.warranty && "Warranty ends " + displayDate(record.warranty),
      record.coverage, record.notes,
    ];
    card.append(element("p", lines.filter(Boolean).join(" · ")));
    if (repair) {
      const link = element("a", repair.name + " · Open repair history");
      link.href = "?repair=" + encodeURIComponent(repair.id) + "#quote";
      link.onclick = event => { event.preventDefault(); history.pushState(null, "", link.href); location.reload(); };
      card.append(link);
    }
    const alert = reminder(record);
    if (alert) card.append(alert);
    card.append(fixGuide(record));
    const button = element("button","Remove record");
    button.type = "button";
    button.className = "secondary";
    button.onclick = () => remove(record);
    card.append(button);
    output.append(card);
  }
  if (!output.children.length) output.append(element("p", activeRepair ? "No records linked to this repair yet." : "No records yet."));
}
