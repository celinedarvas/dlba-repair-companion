const storageKey = "dlba-repairs-v1";

export function readRepairs() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function saveRepair({id, name, trade, notes, message}) {
  const items = readRepairs();
  const current = items.find(item => item.id === id);
  const repair = current ?? {id: crypto.randomUUID(), versions: []};
  Object.assign(repair, {name: name.trim(), trade, notes, message, updated: new Date().toISOString()});
  if (!repair.name) throw Error("Give this repair a name.");
  if (!current) items.push(repair);
  localStorage.setItem(storageKey, JSON.stringify(items));
  return repair;
}

export function saveQuote(id, text, title) {
  const items = readRepairs();
  const repair = items.find(item => item.id === id);
  if (!repair) throw Error("Choose a saved repair first.");
  if (!text.trim()) throw Error("Add the quote text before saving it.");
  if (repair.versions.some(version => version.text === text.trim())) throw Error("This quote is already saved.");
  repair.versions.push({text: text.trim(), title: title.trim(), added: new Date().toISOString()});
  localStorage.setItem(storageKey, JSON.stringify(items));
  return repair;
}

export function warrantyReminderDate(expiry) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry ?? "")) return "";
  const [year, month, day] = expiry.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 3, 1));
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toISOString().slice(0, 10);
}

export function quoteTotal(text) {
  const totals = [...text.matchAll(/^(?:\s*)(?:grand total|project estimate|total price|contract price|project total|total)(?:\s*)(?:[:–-]\s*)?\$([\d,]+(?:\.\d{1,2})?)\s*$/gim)];
  if (totals.length !== 1) return null;
  return Number(totals[0][1].replaceAll(",", ""));
}
