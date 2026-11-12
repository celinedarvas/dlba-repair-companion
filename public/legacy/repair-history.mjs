import {readRepairs, saveQuote, quoteTotal} from "./repair-store.mjs";

const el = (tag, text) => Object.assign(document.createElement(tag), {textContent: text ?? ""});
const money = value => new Intl.NumberFormat("en-US", {style:"currency", currency:"USD"}).format(value);

export function setupRepairHistory(openVersionReview) {
  const section = document.getElementById("repairHistory");
  const chosen = document.getElementById("historyRepair");
  const manual = document.getElementById("recordRepair");
  const output = document.getElementById("historyDetails");
  const status = document.getElementById("historyStatus");
  const title = document.getElementById("versionName");
  const selection = new URLSearchParams(location.search).get("repair");
  for (const repair of readRepairs()) {
    for (const select of [chosen, manual]) {
      const option = el("option", repair.name);
      option.value = repair.id;
      select.append(option);
    }
  }
  if (readRepairs().some(repair => repair.id === selection)) {
    chosen.value = manual.value = selection;
    section.open = true;
  }
  function button(label, callback) {
    const node = el("button", label);
    node.type = "button";
    node.className = "secondary";
    node.onclick = callback;
    return node;
  }
  function render() {
    const repair = readRepairs().find(item => item.id === chosen.value);
    output.replaceChildren();
    if (!repair) return;
    const notes = el("details");
    notes.append(el("summary", "Call notes"), el("p", repair.notes || "No call notes saved."));
    if (repair.message) notes.append(el("p", repair.message));
    const edit = el("a", "Open saved notes in Step 1");
    edit.href = "/?repair=" + encodeURIComponent(repair.id);
    notes.append(edit);
    output.append(notes);
    const recordLink = el("button", "Open Home Manual for this repair");
    recordLink.type = "button";
    recordLink.className = "secondary";
    recordLink.onclick = () => {
      manual.value = repair.id;
      document.getElementById("recordFilter").value = repair.id;
      document.querySelector('[data-tab="manual"]').click();
      document.getElementById("records").scrollIntoView({block:"nearest"});
    };
    output.append(recordLink);
    const versionList = el("ol");
    repair.versions.forEach((version, index) => {
      const row = el("li", "Version " + (index + 1) + (version.title ? " · " + version.title : "") + " ");
      row.append(button("Review this version", () => openVersionReview([version], [index + 1], repair.name)));
      versionList.append(row);
    });
    if (!repair.versions.length) output.append(el("p", "No quote versions saved yet."));
    else output.append(versionList);
    if (repair.versions.length < 2) return;

    const makePicker = (label, index) => {
      const wrapper = el("label", label);
      const picker = el("select");
      repair.versions.forEach((version, i) => {
        const option = el("option", "Version " + (i + 1) + (version.title ? " · " + version.title : ""));
        option.value = i;
        picker.append(option);
      });
      picker.selectedIndex = index;
      wrapper.append(picker);
      output.append(wrapper);
      return picker;
    };
    const first = makePicker("Earlier version", 0);
    const second = makePicker("Revised version", repair.versions.length - 1);
    output.append(button("Compare versions", () => {
      const indexes = [first.selectedIndex, second.selectedIndex];
      if (indexes[0] === indexes[1]) {status.textContent = "Choose two different versions."; return;}
      status.textContent = "";
      openVersionReview(indexes.map(index => repair.versions[index]), indexes.map(index => index + 1), repair.name);
    }));
  }
  chosen.onchange = () => {manual.value = chosen.value;status.textContent = "";render();};
  render();

  return {
    save(text) {
      try {
        const repair = saveQuote(chosen.value, text, title.value);
        status.textContent = "Version " + repair.versions.length + " saved to " + repair.name + ".";
        title.value = "";
        render();
      } catch (error) {
        status.textContent = error.message;
      }
    },
  };
}

export function describeRevision(quotes) {
  const totals = quotes.map(quote => quoteTotal(quote.text));
  if (totals.some(total => total === null)) return "Check the full quotes for the totals. The app couldn’t find a clear total in both versions.";
  const difference = totals[1] - totals[0];
  const change = difference === 0 ? "The listed total stayed the same." :
    "The listed total went " + (difference > 0 ? "up " : "down ") + money(Math.abs(difference)) + ".";
  return money(totals[0]) + " → " + money(totals[1]) + ". " + change;
}
