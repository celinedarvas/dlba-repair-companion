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

function reminder(type, date, deadline) {
  if (!date) return null;
  const today = new Date();
  const localDate = [today.getFullYear(), String(today.getMonth()+1).padStart(2,"0"), String(today.getDate()).padStart(2,"0")].join("-");
  if (deadline < localDate) return element("p", type + " deadline passed on " + displayDate(deadline) + ".");
  const start = date < localDate ? localDate : date;
  const end = new Date(start + "T00:00:00Z");
  end.setUTCDate(end.getUTCDate() + 1);
  const startDay = start.replaceAll("-","");
  const endDay = end.toISOString().slice(0,10).replaceAll("-","");
  const title = type === "Warranty" ? "Check warranty before it ends" : "Check upcoming permit or inspection";
  const description = type + " deadline: " + displayDate(deadline) + ". See the saved record in My home records.";
  const details = element("section");
  details.className = "home-calendar-reminder";
  details.dataset.calendarReminder = type.toLowerCase();
  details.append(
    element("h4", "Set a " + type.toLowerCase() + " reminder"),
    element("p", "Add a calendar event for " + displayDate(start) + ". Open it on your phone and check that notifications are turned on."),
  );
  const parameters = new URLSearchParams({action:"TEMPLATE",text:title,dates:startDay+"/"+endDay,details:description});
  const download = element("button", "Download calendar event");
  download.type = "button";
  download.className = "secondary";
  download.onclick = () => {
    const timestamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g,"");
    const calendar = [
      "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Repair Companion//Repair reminders//EN","BEGIN:VEVENT",
      "UID:" + crypto.randomUUID() + "@repair-companion",
      "DTSTAMP:" + timestamp,"DTSTART;VALUE=DATE:" + startDay,"DTEND;VALUE=DATE:" + endDay,
      "SUMMARY:" + title,"DESCRIPTION:" + description.replaceAll(",","\\,"),
      "BEGIN:VALARM","TRIGGER:PT9H","ACTION:DISPLAY","DESCRIPTION:" + title,"END:VALARM",
      "END:VEVENT","END:VCALENDAR","",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([calendar],{type:"text/calendar"}));
    const anchor = element("a");
    anchor.href = url;
    anchor.download = type.toLowerCase() + "-reminder.ics";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  details.append(download, external("Open Google Calendar", "https://calendar.google.com/calendar/render?" + parameters));
  return details;
}

function permitReminderDate(deadline) {
  if (!deadline) return "";
  const date = new Date(deadline + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - 7);
  return date.toISOString().slice(0,10);
}

function textReminderPreview(record, type, deadline) {
  const due = new Date(deadline + "T00:00:00Z");
  if (!Number.isFinite(due.getTime())) return null;

  const details = element("details");
  const label = element("label", "When would you want the reminder?");
  const timing = element("select");
  for (const days of [30, 14, 7, 1]) {
    timing.add(new Option(days === 1 ? "1 day before" : days + " days before", String(days)));
  }
  label.append(timing);

  const preview = element("div");
  preview.setAttribute("aria-live", "polite");
  const dateLine = element("p");
  const message = element("blockquote", type === "warranty"
    ? "Contractor Hub reminder: Your warranty for " + record.title + " expires on " + displayDate(deadline) + ". Check My home records for details."
    : "Contractor Hub reminder: You have a permit or inspection deadline for " + record.title + " on " + displayDate(deadline) + ". Check My home records for details.");
  preview.append(dateLine, message);

  function updatePreview() {
    const date = new Date(due);
    date.setUTCDate(date.getUTCDate() - Number(timing.value));
    dateLine.textContent = "Example reminder date: " + displayDate(date.toISOString().slice(0,10));
  }
  timing.addEventListener("change", updatePreview);
  updatePreview();

  details.append(element("summary", "Preview a " + type + " text reminder"),
    element("p", "Demo preview · No text will be sent."), label, preview);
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
  const ai = element("button", "Find a guide with AI");
  ai.type = "submit";
  const identity = [record.brand, record.model, record.title].filter(Boolean).join(" ");
  function showLinks(query, intro) {
    result.replaceChildren(
      element("p", intro),
      external("Search for the manufacturer’s guide", "https://www.google.com/search?" + new URLSearchParams({q:query + " official manual"})),
      element("br"),
      external("Search YouTube", "https://www.youtube.com/results?" + new URLSearchParams({search_query:query})),
    );
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (ai.disabled || !issue.reportValidity()) return;
    ai.disabled = true;
    result.textContent = "Finding a guide…";
    try {
      const body = JSON.stringify({item:identity, issue:issue.value.trim()});
      const response = await fetch("/api/repair-guide", {method:"POST", headers:{"Content-Type":"application/json"}, body});
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      showLinks(identity + " " + data.topic, data.next);
    } catch (error) {
      showLinks(identity + " " + issue.value.trim(), (error.message || "AI guide suggestions are unavailable.") + " You can still search below.");
    } finally {ai.disabled = false;}
  };
  form.append(label, element("p","U-M GPT Toolkit uses the item and issue to suggest what to search for. Leave out personal details."), ai, result);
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
    card.id="manual-record-"+record.id;
    const repair = repairs.find(item => item.id === record.repair);
    card.append(element("h3", record.title));
    const lines = [
      record.source, [record.brand, record.model].filter(Boolean).join(" · "),
      record.date && "Bought, installed or finished " + displayDate(record.date),
      record.who && "Work done by " + record.who,
      record.warranty && "Warranty ends " + displayDate(record.warranty),
      record.coverage, record.permitType && "Permit type: " + record.permitType, record.permitNumber && "Permit #" + record.permitNumber,
      record.permitDue && "Permit or inspection deadline " + displayDate(record.permitDue), record.notes,
    ];
    card.append(element("p", lines.filter(Boolean).join(" · ")));
    if(record.attachmentId)card.append(external("Open attached screenshot or photo", "/api/repair-photos?" + new URLSearchParams({repair:record.id,photo:record.attachmentId})));
    if (repair) {
      const link = element("a", repair.name + " · See saved quote versions");
      link.href = "?repair=" + encodeURIComponent(repair.id) + "#quote";
      link.onclick = event => { event.preventDefault(); history.pushState(null, "", link.href); location.reload(); };
      card.append(link);
    }
    const warrantyAlert = reminder("Warranty", warrantyReminderDate(record.warranty), record.warranty);
    const permitAlert = reminder("Permit", permitReminderDate(record.permitDue), record.permitDue);
    if (warrantyAlert) card.append(warrantyAlert);
    if (permitAlert) card.append(permitAlert);
    for (const [type, deadline] of [["warranty", record.warranty], ["permit", record.permitDue]]) {
      if (!deadline) continue;
      const preview = textReminderPreview(record, type, deadline);
      if (preview) card.append(preview);
    }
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
