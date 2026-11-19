import {quoteTotal} from "./repair-store.mjs";

const headings = [
  "Repair ID", "Repair name", "Trade", "Last updated", "Call notes", "Contractor message",
  "Quote version", "Quote title", "Quote saved", "Quote total (USD)", "Quote text",
];

function csvCell(value) {
  let text = String(value ?? "");
  // Keep imported notes and quote text from being interpreted as spreadsheet formulas.
  if (/^\s*[=+@-]|^[\t\r\n]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function repairHistoryCsv(repairs) {
  const rows = [headings];
  for (const repair of repairs) {
    const details = [repair.id, repair.name, repair.trade, repair.updated, repair.notes, repair.message];
    const versions = repair.versions ?? [];
    if (!versions.length) rows.push([...details, "", "", "", "", ""]);
    versions.forEach((version, index) => {
      const text = version.text ?? "";
      rows.push([...details, index + 1, version.title, version.added, quoteTotal(text), text]);
    });
  }
  return "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function downloadRepairHistory(repairs) {
  const csv = new Blob([repairHistoryCsv(repairs)], {type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(csv);
  const link = document.createElement("a");
  link.href = url;
  link.download = "dlba-repair-history.csv";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
