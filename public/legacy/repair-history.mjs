import {downloadRepairHistory} from "./repair-export.mjs";
import {readRepairs, saveQuote, quoteTotal} from "./repair-store.mjs";

const el = (tag, text) => Object.assign(document.createElement(tag), {textContent: text ?? ""});
const money = value => new Intl.NumberFormat("en-US", {style:"currency", currency:"USD"}).format(value);

export function setupRepairHistory(openVersionReview) {
  const section = document.getElementById("repairHistory");
  const chosen = document.getElementById("historyRepair");
  const manual = document.getElementById("recordRepair");
  const output = document.getElementById("historyDetails");
  const status = document.getElementById("historyStatus");
  const selection = new URLSearchParams(location.search).get("repair");
  const download = document.getElementById("downloadRepairHistory");
  download.disabled = readRepairs().length === 0;
  download.onclick = () => {
    const repairs = readRepairs();
    if (!repairs.length) {
      status.textContent = "No repairs saved in this browser yet.";
      return;
    }
    downloadRepairHistory(repairs);
    status.textContent = "Notes and quotes CSV downloaded.";
  };
  for (const repair of readRepairs()) {
    for (const select of [chosen, manual]) {
      const option = el("option", repair.name);
      option.value = repair.id;
      select.append(option);
    }
  }
  if (readRepairs().some(repair => repair.id === selection)) {
    chosen.value = manual.value = selection;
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
    output.append(el('p',repair.versions.length+' saved quote'+(repair.versions.length===1?'':'s')+' for '+repair.name+'.'));

    const makePicker = (label, index) => {
      const wrapper = el("label", label);
      const picker = el("select");
      repair.versions.forEach((version, i) => {
        const option = el("option", version.title || "Saved quote " + (i + 1));
        option.value = i;
        picker.append(option);
      });
      picker.selectedIndex = index;
      wrapper.append(picker);
      output.append(wrapper);
      return picker;
    };
    const requested=Number(new URLSearchParams(location.search).get("version"))-1;
    const firstIndex=Number.isInteger(requested)&&requested>=0&&requested<repair.versions.length?requested:0;
    const first = makePicker("First quote", firstIndex);
    output.append(button("View this quote",()=>openVersionReview([repair.versions[first.selectedIndex]],[first.selectedIndex+1],repair.name,repair.id)));
    if(repair.versions.length<2){output.append(el('p','Save another quote under this repair to compare two.'));return;}
    const second = makePicker("Second quote", firstIndex===repair.versions.length-1?0:repair.versions.length-1);
    output.append(button("Compare these quotes", () => {
      const indexes = [first.selectedIndex, second.selectedIndex];
      if (indexes[0] === indexes[1]) {status.textContent = "Choose two different quotes."; return;}
      status.textContent = "";
      openVersionReview(indexes.map(index => repair.versions[index]), indexes.map(index => index + 1), repair.name,repair.id);
    }));
  }
  chosen.onchange = () => {manual.value = chosen.value;status.textContent = "";render();};
  render();
  const selectedVersion=Number(new URLSearchParams(location.search).get('version'));
  const selectedRepair=readRepairs().find(item=>item.id===selection);


  function chooseComparison() {
    window.dispatchEvent(new window.CustomEvent('choose-saved-quotes'));
    for(const menu of document.querySelectorAll('.saved-stage-menu'))menu.open=false;
    render();section.scrollIntoView({behavior:'smooth',block:'center'});
    output.querySelector('select')?.focus({preventScroll:true});
  }
  if(selectedRepair)queueMicrotask(chooseComparison);
  return {
    chooseComparison,
    get linkedRepair() { return readRepairs().some(repair => repair.id === selection) ? selection : ""; },
    async save(text, title, repairId, repairName) {
      const trade = document.querySelector('#trades [aria-pressed="true"]')?.textContent || "Electrical";
      const repair = await saveQuote(repairId, text, title, {name:repairName,trade});
      if (!repairId) {
        for (const select of [chosen, manual, document.getElementById("recordFilter")]) {
          const option = el("option", repair.name);
          option.value = repair.id;
          select.append(option);
        }
      }
      chosen.value = manual.value = repair.id;
      download.disabled = false;
      render();
      return repair;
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
