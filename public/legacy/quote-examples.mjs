import {setupRepairHistory, describeRevision} from "./repair-history.mjs";
const questions = {
  price: "Is this a fixed price or an estimate? What could change the total?",
  windows: "Who buys the windows and doors, who installs them, and what is included in the price?",
  permits: "Is a permit needed, and who will handle and pay for it?",
  visit: "Do you charge for the visit? If I hire you, does that fee go toward the job?",
  payment: "How much is due upfront, and when is each remaining payment due?",
  extra: "If you find more damage, will you give me the price in writing and get my approval before starting the extra work?",
  cleanup: "Who handles cleanup and disposal, and are they included?",
  terms: "Can you share any referenced terms, the expected schedule, and what the warranty covers?",
};

export const quoteFields = [
  ["price", "Price and what’s included"], ["windows", "Windows and doors"], ["permits", "Permits"],
  ["visit", "Visit fee"], ["payment", "Payments"], ["extra", "What could cost extra"],
  ["cleanup", "Cleanup"], ["terms", "Terms and warranty"],
];

const missing = "The quote doesn’t say.";
const dagTerms = "The quote mentions a separate contract. Ask to see it and check if there’s a warranty.";
const dagCleanup = "They’ll clean up each day and take away the construction waste.";
const dagExtras = "If they need to rebuild the frame of the west wall or find damage after work starts, that could cost more.";

export const quoteExamples = {
  northeast: {
    name: "DAG · Northeast corner room",
    bestFor: "This one makes sense if you just need to replace one window and two doors.",
    clarify: "Ask if you’ll need to pay for a permit and when the rest of the money is due.",
    questions: {windows: "Can you confirm the total covers both buying and installing the window and both doors?", payment: "After the $5,740 deposit, what are the amounts and due dates for the rest?"},
    fields: {
      price: "$11,482.34 project estimate for one window, an entry door, and a storm door.",
      windows: "DAG supplies and installs the specified window and doors. Door installation charges are listed separately in the estimate.",
      finishes: "Interior and exterior trim work and related paint or stain are included.",
      permits: "The permit line says “None Specified” and lists $0.",
      payment: "$5,740 due at signing. The quote doesn’t say how much you’ll pay after that or when.",
      extra: "The estimate leaves out problems the contractor discovers after work starts, such as hidden damage.",
      cleanup: dagCleanup,
      terms: dagTerms,
    },
  },
  three: {
    name: "DAG · Three-season room",
    bestFor: "This one covers three insulated windows, floor tile, and painting. It’s for a three-season room.",
    clarify: "The quote gives the deposit, but the rest of the payment schedule is unclear. Rebuilding the west wall frame could cost extra.",
    fields: {
      price: "$25,820.05 estimated total with three insulated windows. In the quote, “Option A” is the name for those windows.",
      finishes: "Painting and floor tile are included.",
      drainage: "Footing and drainage work are not listed.",
      windows: "DAG buys and installs three insulated windows and a storm door. The estimate includes the windows.",
      permits: "The permit line says “None Specified” and lists $0.",
      payment: "$12,910 due at signing. The quote doesn’t say how much you’ll pay after that or when.",
      extra: dagExtras,
      cleanup: dagCleanup,
      terms: dagTerms,
    },
    questions: {
      windows: "Can you confirm the three insulated windows are the package included in my total?",
      payment: "After the $12,910 deposit, what are the amounts and due dates for the rest?",
      extra: "If the west wall needs new framing or you find hidden damage, can you send the added price and wait for my written approval?",
    },
  },
  four: {
    name: "DAG · Four-season room proposal",
    bestFor: "This one includes more insulation and electrical work.",
    clarify: "The file says four-season, but the work description says three-season. Check if the room will have heating and cooling.",
    fields: {
      price: "$46,291.93 project estimate. Includes insulation, electrical work, a raised concrete floor, and detectors. Ask which type of room this price is for.",
      windows: "DAG lists three windows, one entry door, and one storm door, with separate prices for the product packages.",
      finishes: "Floor tile and wall painting are included.",
      permits: "Required permitting is listed at $1,550 and is included in the estimate.",
      payment: "$23,145 due at signing. The quote doesn’t say how much you’ll pay after that or when.",
      extra: dagExtras,
      cleanup: dagCleanup,
      terms: dagTerms,
    },
    questions: {
      price: "Is this a three-season room or a four-season room I can heat and cool? Is the equipment included?",
      permits: "Does the $1,550 cover all required permits, and will you handle them?",
      payment: "After the $23,145 deposit, what are the amounts and due dates for the rest?",
      extra: "If the west wall needs new framing or you find hidden damage, can you send the added price and wait for my written approval?",
    },
  },
  hadley: {
    name: "Hadley · Three-season room",
    bestFor: "This one lists work under the room to support it and help water drain away. You’ll need to buy the windows and door yourself.",
    clarify: "Some work still needs a price, and you’ll need to buy the windows and door. Ask what the whole job will cost.",
    fields: {
      price: "$75/hour × 94 estimated hours = $7,050 for listed labor. $2,850 materials allowance. Several tasks still need a price.",
      finishes: "Painting and interior finish work still need a price.",
      drainage: "Footing and channel drain work are listed with estimated hours.",
      windows: "The homeowner supplies the windows and door. Hadley lists installation in the labor estimate.",
      extra: "Roofing, insulation, interior finishes, painting, and finish electrical still need prices. The contractor adds 15% to the cost of materials they bring.",
      cleanup: "The quote lists a $100 waste disposal allowance.",
    },
    questions: {
      price: "Can you price the unfinished items and tell me if the $2,850 materials budget already includes the extra 15%?",
      windows: "Which windows and door do I need to buy, and does your estimate cover installing all of them?",
      extra: "Can you estimate the five unpriced tasks in writing and get my approval before doing extra work?",
    },
  },
};

const patterns = {
  price: /\$|\bestimate\b|hourly|fixed price/i,
  windows: /window|door|equipment|fixture|material/i,
  permits: /permit|inspection/i,
  visit: /visit fee|diagnostic fee|service call|assessment fee/i,
  payment: /deposit|retainer|payment|due at signing|funding draw/i,
  extra: /change order|extra work|unforeseen|unknown conditions|exclu[ds]|\bTBD\b|allowance|markup/i,
  finishes: /paint|finish|floor tile/i,
  drainage: /footing|drainage|drain/i,
  cleanup: /clean.?up|disposal|waste removal/i,
  terms: /warrant|guarantee|terms and conditions|start date|completion date/i,
};

export function quoteDetail(quote, key) {
  if (quote.fields) return quote.fields[key] ?? missing;
  const lines = quote.text.split(/\n|(?<=\.)\s+/).map(part => part.trim()).filter(Boolean);
  const hits = lines.filter(line => patterns[key].test(line));
  if (key === "price") {
    hits.sort((a,b) => Number(/\b(total|lump sum|hourly|per hour)\b/i.test(b)) - Number(/\b(total|lump sum|hourly|per hour)\b/i.test(a)));
  }
  return hits.length ? hits.slice(0, 2).join(" / ") : "We couldn’t find a clear answer in the quote.";
}

export function comparisonSummary(quotes) {
  if (quotes[0] === quotes[1]) return "You selected the same sample twice. Choose another quote to see the differences.";
  if (!quotes.every(quote => quote.fields)) {
    return "Before you pick the cheaper quote, check if it covers the same work. Start with the one where you’re less sure what you’ll pay or what you’ll need to buy yourself.";
  }
  if (quotes.includes(quoteExamples.four)) {
    return "Want to use the room all year? Ask DAG about the $46,291.93 quote first. The file says four-season, but the work description says three-season. Ask which room you’re paying for and whether that price includes heating and cooling.";
  }
  if (quotes.includes(quoteExamples.hadley)) {
    return "Ask Hadley for the full price first. Some repairs still need a price, and you’ll have to buy the windows and door. Then check what both contractors would charge for the same work.";
  }
  return "If you just need a window and two doors, the northeast quote is the closer fit. If you want the three-season room, ask about the cost of rebuilding the west wall frame and when the rest of the payments are due.";
}

function element(tag, value, className) {
  const item = document.createElement(tag);
  if (value) item.textContent = value;
  if (className) item.className = className;
  return item;
}

export function setupQuoteExamples() {
  const byId = id => document.getElementById(id);
  const result = byId("results");
  const picks = [byId("quoteExample1"), byId("quoteExample2")];
  const texts = [byId("quoteText"), byId("secondQuoteText")];
  let secondImport = 0;
  let comparing = false;
  let savedReview = null;
  const history = setupRepairHistory((versions, numbers, name) => {
    savedReview = {name, quotes: versions.map((version, i) => ({
      name: "Version " + numbers[i] + (version.title ? " · " + version.title : ""),
      text: version.text,
    }))};
    comparing = versions.length === 2;
    review();
  });
  [byId("saveFirstVersion"), byId("saveSecondVersion")].forEach((button, index) => {
    button.onclick = () => {
      byId("repairHistory").open = true;
      history.save(picks[index].value ? "" : texts[index].value);
      byId("historyStatus").scrollIntoView({block: "nearest"});
    };
  });

  for (const pick of picks) {
    for (const [id, example] of Object.entries(quoteExamples)) {
      const option = element("option", example.name);
      option.value = id;
      pick.append(option);
    }
  }

  function show(id) {
    if (id !== "results") {
      const key = byId("quoteGeminiKey");
      if (key) key.value = "";
    }
    for (const view of ["quoteStart", "quoteForm", "results"]) {
      byId(view).hidden = view !== id;
    }
    const heading = byId(id).querySelector("h2, h3");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    }
  }

  function update() {
    byId("secondQuote").hidden = !comparing;
    byId("saveSecondVersion").hidden = !comparing;
    byId("quoteFiles").classList.toggle("quote-grid-single", !comparing);
    byId("uploadTitle").textContent = comparing ? "Upload two quotes" : "Upload one quote";
    byId("uploadIntro").textContent = comparing
      ? "Choose the two quotes you want to compare."
      : "Add a PDF or paste the quote text.";
    byId("firstQuoteLabel").textContent = comparing ? "Quote 1" : "Quote";
    byId("review").textContent = comparing ? "Compare quotes" : "Review quote";
    byId("changeOrderPanel").hidden = comparing || Boolean(picks[0].value);
    byId("uploadNote").textContent = comparing
      ? "The sample quotes use different pricing and cover different work."
      : "Choose a sample or add a quote you received.";
    byId("quoteInputError").hidden = true;
    for (let i = 0; i < picks.length; i++) {
      const example = quoteExamples[picks[i].value];
      byId("ownQuote" + (i + 1)).hidden = Boolean(example);
      byId("quoteName" + (i + 1)).textContent = example?.name ?? "Your own quote";
    }
  }

  function chooseMode(compare) {
    savedReview = null;
    comparing = compare;
    picks[0].value = texts[0].value.trim() ? "" : "three";
    picks[1].value = texts[1].value.trim() ? "" : "hadley";
    for (let i = 0; i < picks.length; i++) {
      byId("quoteSource" + (i + 1)).open = !picks[i].value;
    }
    update();
    show("quoteForm");
  }

  byId("oneQuoteMode").onclick = () => chooseMode(false);
  byId("twoQuoteMode").onclick = () => chooseMode(true);
  byId("quoteBack").onclick = () => show("quoteStart");
  document.querySelector('[data-tab="quote"]').addEventListener("click", () => show("quoteStart"));
  document.addEventListener("quote-trade-change", () => show("quoteStart"));
  picks.forEach(pick => { pick.onchange = update; });
  texts[1].addEventListener("input", () => { secondImport++; byId("secondFileStatus").textContent = ""; });

  byId("secondQuoteFile").onchange = async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const request = ++secondImport;
    const status = byId("secondFileStatus");
    status.textContent = "Reading quote…";
    try {
      const {readQuoteFile} = await import("./quote-file.mjs");
      const text = await readQuoteFile(file, status, () => request === secondImport);
      if (request !== secondImport) return;
      texts[1].value = text;
      status.textContent = "Imported. Check the extracted text before comparing.";
    } catch (error) {
      if (request === secondImport) status.textContent = error.message || "Could not read the file. Paste the quote text below.";
    }
  };

  function selected(index) {
    return quoteExamples[picks[index].value] ?? {name: "Your quote " + (index + 1), text: texts[index].value.trim()};
  }

  function action(label, callback, secondary = false) {
    const button = element("button", label, secondary ? "secondary" : "");
    button.type = "button";
    button.onclick = callback;
    return button;
  }

  function card(title, description) {
    const item = element("div", null, "quote-card");
    item.append(element("h3", title), element("p", description));
    return item;
  }

  function questionWithCopy(question, paragraph) {
    const status = element("span", "", "quote-copy-status");
    status.setAttribute("role", "status");
    const copy = action("", async () => {
      try {
        await navigator.clipboard.writeText(question);
        status.textContent = "Copied.";
      } catch {
        status.textContent = "Couldn’t copy. You can select and copy the question above.";
      }
    }, true);
    copy.classList.add("quote-copy-question");
    copy.setAttribute("aria-label", "Copy question: " + question);
    copy.title = "Copy question";
    const ns = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(ns, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "2");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    const outline = document.createElementNS(ns, "path");
    outline.setAttribute("d", "M3 16V4a1 1 0 0 1 1-1h10 M8 7h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z");
    icon.append(outline);
    copy.append(icon);
    const group = element("div", null, "quote-question-with-copy");
    group.append(paragraph, copy, status);
    return group;
  }

  function table(headers, rows, single = false) {
    const output = element("table", null, single ? "quote-table quote-table-single" : "quote-table");
    const head = element("thead");
    const header = element("tr");
    for (const name of headers) {
      const th = element("th", name);
      th.scope = "col";
      header.append(th);
    }
    head.append(header);
    const body = element("tbody");
    for (const [label, ...values] of rows) {
      const row = element("tr");
      const title = element("th", label);
      title.scope = "row";
      row.append(title, ...values.map(value => {
        const cell = element("td", typeof value === "string" ? value : value.text);
        if (value.ask) {
          const ask = element("p", null, "quote-followup");
          ask.append(element("strong", "Ask: "), document.createTextNode(value.ask));
          cell.append(questionWithCopy(value.ask, ask));
        }
        return cell;
      }));
      body.append(row);
    }
    output.append(head, body);
    const wrap = element("div", null, "quote-table-scroll");
    wrap.tabIndex = 0;
    wrap.setAttribute("aria-label", "Quote details table");
    wrap.append(output);
    return wrap;
  }

  function makeAiPanel(quotes) {
    const panel = element("details", null, "quote-ai");
    panel.append(element("summary", "Ask Gemini to explain these quotes"));
    panel.append(element("p", "Gemini can explain the wording, compare what each quote covers, and suggest questions based on what you uploaded. This sends the extracted quote text to Google. Remove personal details from the text first.", "fine"));
    const keyLabel = element("label", "Gemini API key");
    const key = element("input");
    key.id = "quoteGeminiKey";
    key.type = "password";
    key.autocomplete = "off";
    key.spellcheck = false;
    key.maxLength = 4096;
    keyLabel.htmlFor = key.id;
    const note = element("p", "Use a free-tier project with billing off. The key is cleared after each request.", "fine");
    const status = element("p");
    status.setAttribute("role", "status");
    const output = element("div", null, "quote-ai-result");
    const submit = action("Send quote text to Gemini", async () => {
      status.textContent = quotes.length === 1 ? "Reading your quote…" : "Reading your quotes…";
      output.replaceChildren();
      submit.disabled = true;
      try {
        const sourceTexts = quotes.map(q => q.text ?? Object.entries(q.fields).map(([field, value]) => field + ": " + value).join("\n"));
        const response = await fetch("/api/quote-help", {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({quotes: sourceTexts, geminiApiKey: key.value.trim()}),
        });
        const review = await response.json();
        if (!response.ok) throw Error(review.error || "Gemini couldn’t review the quote.");
        status.textContent = "";
        output.append(card("Gemini summary", review.summary));
        const findings = review.findings.map(row => [
          quotes[row.quote - 1].name + " · " + row.topic,
          row.evidence || "We couldn’t find this in the quote.",
          {text: row.meaning, ask: row.question},
        ]);
        output.append(table(["Quote and topic", "Wording from the quote", "What it means and what to ask"], findings));
      } catch (error) {
        status.textContent = error.message || "Gemini couldn’t review the quote.";
      } finally {
        key.value = "";
        submit.disabled = false;
      }
    });
    panel.append(keyLabel, key, note, submit, status, output);
    return panel;
  }

  function review() {
    const first = selected(0);
    const quotes = savedReview?.quotes ?? (comparing ? [first, selected(1)] : [first]);
    if (quotes.some(q => !q.fields && !q.text)) {
      const error = byId("quoteInputError");
      error.textContent = "Choose a sample, upload a PDF, or paste text for each quote.";
      error.hidden = false;
      return;
    }
    result.replaceChildren();
    result.append(
      element("h2", savedReview ? savedReview.name : comparing ? "Compare your quotes" : "Review your quote"),
    );
    if (savedReview && comparing) result.append(card("What changed in the price", describeRevision(quotes)));
    const overview = element("div", null, "quote-grid" + (comparing ? "" : " quote-grid-single"));
    for (const quote of quotes) {
      const summary = card(quote.name, quote.bestFor ?? "Start with two things. How much will I pay, and what do I need to buy myself?");
      overview.append(summary);
    }
    const fields = [
      ...quoteFields.slice(0, 2), ["finishes", "Painting and finishes"], ["drainage", "Footing and drainage"],
      ...quoteFields.slice(2),
    ];
    const rowQuestions = [];
    const rows = fields.map(([key, title]) => [
      title,
      ...quotes.map(quote => {
        const ask = quote.questions?.[key] ?? questions[key]
          ?? (key === "finishes" ? "Does the price include painting and finishing?" : "Is footing or drainage work needed, and is it included?");
        const text = quoteDetail(quote, key);
        rowQuestions.push({quote, key, ask});
        return {text, ask};
      }),
    ]);
    const top = element("div", null, "quote-grid" + (comparing ? "" : " quote-grid-single"));
    for (const [index, quote] of quotes.entries()) {
      const title = comparing && !savedReview ? `Quote ${index + 1} · ${quote.name.replace(/^Your quote \d+$/, "Your upload")}` : quote.name;
      const item = element("section", null, "quote-card quote-priority-card");
      item.append(
        element("h3", title),
        element("h4", "What to check first"),
        element("p", quote.clarify ?? "Check what the total covers and when you’ll need to pay."),
        element("h4", "Questions to ask before you sign"),
      );
      const firstTopic = quote === quoteExamples.three ? "windows" : quote === quoteExamples.northeast ? "permits" : "price";
      for (const key of [firstTopic, "payment"]) {
        const {ask} = rowQuestions.find(row => row.quote === quote && row.key === key);
        const question = questionWithCopy(ask, element("p", ask));
        question.classList.add("quote-priority-question");
        item.append(question);
      }
      top.append(item);
    }
    result.append(top);
    const details = element("details", null, "quote-overview");
    details.append(element("summary", comparing ? "See the full comparison" : "See all quote details"));
    if (comparing && !savedReview) details.append(element("p", comparisonSummary(quotes)));
    details.append(overview, table(["What to check", ...quotes.map(q => q.name)], rows));
    result.append(details);
    if (quotes.some(q => !q.fields)) result.append(makeAiPanel(quotes));
    const buttons = element("div", null, "quote-actions");
    buttons.append(action("Back", () => {
      if (savedReview) { savedReview = null; show("quoteStart"); }
      else show("quoteForm");
    }, true));
    if (!comparing && !savedReview) {
      buttons.append(action("Compare another quote", () => {
        comparing = true;
        if (!picks[1].value && !texts[1].value.trim()) picks[1].value = "hadley";
        update();
        show("quoteForm");
      }, true));
    }
    buttons.append(action("Continue to home manual →", () => {
      document.querySelector('[data-tab="manual"]').click();
      const heading = byId("manual").querySelector("h2");
      heading.tabIndex = -1;
      heading.focus();
    }));
    result.append(buttons);
    show("results");
  }

  byId("review").onclick = () => { savedReview = null; review(); };
  update();
}
