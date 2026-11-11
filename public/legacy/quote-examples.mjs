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
  ["price", "Price and scope"], ["windows", "Windows and doors"], ["permits", "Permits"],
  ["visit", "Visit fee"], ["payment", "Payments"], ["extra", "What could cost extra"],
  ["cleanup", "Cleanup"], ["terms", "Terms and warranty"],
];

const missing = "Not stated in this quote.";
const dagTerms = "The quote refers to separate contract terms. Warranty details are not stated.";
const dagCleanup = "Daily cleanup and construction waste disposal are included.";
const dagExtras = "West wall reframing may add cost. The estimate excludes unknown conditions.";

export const quoteExamples = {
  northeast: {
    name: "DAG · Northeast corner room",
    fields: {
      price: "$11,482.34 project estimate for one window, an entry door, and a storm door.",
      windows: "DAG supplies and installs the specified window and doors. Door installation charges are listed separately in the estimate.",
      finishes: "Interior and exterior trim work and related paint or stain are included.",
      permits: "The permit line says “None Specified” and lists $0.",
      payment: "$5,740 due at signing. Later payments are mentioned without amounts or dates.",
      extra: "The estimate excludes unforeseen or unknown conditions.",
      cleanup: dagCleanup,
      terms: dagTerms,
    },
  },
  three: {
    name: "DAG · Three-season room",
    fields: {
      price: "$25,820.05 project estimate with Option A.",
      finishes: "Painting and floor tile are included.",
      drainage: "The quote does not list the footing trench or channel drain described by Hadley.",
      windows: "DAG supplies and installs three windows and the specified storm door. The estimate includes the Option A window package.",
      permits: "The permit line says “None Specified” and lists $0.",
      payment: "$12,910 due at signing. Later payments are mentioned without amounts or dates.",
      extra: dagExtras,
      cleanup: dagCleanup,
      terms: dagTerms,
    },
    questions: {windows: "Can you list my chosen window option and the updated total in writing?"},
  },
  four: {
    name: "DAG · Four-season room proposal",
    fields: {
      price: "$46,291.93 project estimate. Includes insulation, electrical work, a raised concrete floor, and detectors. The file and scope heading name different room types.",
      windows: "DAG lists three windows, one entry door, and one storm door, with separate prices for the product packages.",
      finishes: "Floor tile and wall painting are included.",
      permits: "Required permitting is listed at $1,550 and is included in the estimate.",
      payment: "$23,145 due at signing. Later payments are mentioned without amounts or dates.",
      extra: dagExtras,
      cleanup: dagCleanup,
      terms: dagTerms,
    },
    questions: {price: "Is this a three-season room or a four-season conditioned room? Does the price include any heating or cooling equipment?"},
  },
  hadley: {
    name: "Hadley · Three-season room",
    fields: {
      price: "$75/hour × 94 estimated hours = $7,050 for listed labor. $2,850 materials allowance. Several tasks still need a price.",
      finishes: "Painting and interior finish work still need a price.",
      drainage: "Footing and channel drain work are listed with estimated hours.",
      windows: "The homeowner supplies the windows and door. Hadley lists installation in the labor estimate.",
      extra: "Roofing, insulation, interior finishes, painting, and finish electrical are marked TBD. A 15% markup applies to materials the contractor brings.",
      cleanup: "The quote lists a $100 waste disposal allowance.",
    },
    questions: {price: "Can you price the tasks still marked TBD and confirm whether the $2,850 allowance already includes the 15% markup?"},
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
  const line = quote.text.split(/\n|(?<=\.)\s+/).find(part => patterns[key].test(part));
  return line ? "Quote mentions: " + line.trim() : missing;
}

function element(tag, value, className) {
  const item = document.createElement(tag);
  if (value) item.textContent = value;
  if (className) item.className = className;
  return item;
}

export function setupQuoteExamples({renderOriginal}) {
  const byId = id => document.getElementById(id);
  const result = byId("results");
  const questionView = byId("quoteQuestions");
  const picks = [byId("quoteExample1"), byId("quoteExample2")];
  const texts = [byId("quoteText"), byId("secondQuoteText")];
  let secondImport = 0;
  let comparing = false;

  for (const pick of picks) {
    for (const [id, example] of Object.entries(quoteExamples)) {
      const option = element("option", example.name);
      option.value = id;
      pick.append(option);
    }
  }

  function show(id) {
    for (const view of ["quoteStart", "quoteForm", "results", "quoteQuestions"]) {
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
      const text = await readQuoteFile(file);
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

  function questionScreen(quotes) {
    questionView.replaceChildren(
      element("h2", "Questions to ask before signing"),
      element("p", "Ask the contractor to put the answers in the updated quote."),
      card("Ask about surprise costs", questions.extra),
    );
    const grid = element("div", null, "quote-grid" + (quotes.length === 1 ? " quote-grid-single" : ""));
    for (const quote of quotes) {
      const prompt = quoteFields.map(([key]) => quote.questions?.[key] ?? questions[key]);
      const panel = element("section", null, "quote-card quote-card-white");
      panel.append(element("h3", "Ask " + quote.name));
      const list = element("ul");
      list.append(...prompt.map(value => element("li", value)));
      const status = element("p", "", "fine");
      status.setAttribute("role", "status");
      panel.append(list, action("Copy questions", async () => {
        try { await navigator.clipboard.writeText(prompt.map(q => "• " + q).join("\n")); status.textContent = "Questions copied."; }
        catch { status.textContent = "Select and copy the questions above."; }
      }), status);
      grid.append(panel);
    }
    const buttons = element("div", null, "quote-actions");
    buttons.append(action(comparing ? "Back to comparison" : "Back to quote review", () => show("results"), true));
    questionView.append(grid, buttons);
    show("quoteQuestions");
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
      row.append(title, ...values.map(value => element("td", value)));
      body.append(row);
    }
    output.append(head, body);
    const wrap = element("div", null, "quote-table-scroll");
    wrap.tabIndex = 0;
    wrap.setAttribute("aria-label", "Quote details table");
    wrap.append(output);
    return wrap;
  }

  function review() {
    const first = selected(0);
    const quotes = comparing ? [first, selected(1)] : [first];
    if (quotes.some(q => !q.fields && !q.text)) {
      const error = byId("quoteInputError");
      error.textContent = "Choose a sample, upload a PDF, or paste text for each quote.";
      error.hidden = false;
      return;
    }
    result.replaceChildren();
    if (!comparing && !first.fields) {
      renderOriginal();
      result.prepend(element("h2", "Review your quote"));
      result.append(element("p", "Check the extracted wording with your contractor.", "fine"));
    } else if (!comparing) {
      result.append(
        element("h2", first.name),
        element("p", "See what the estimate covers and what to ask before paying a deposit."),
      );
      const totals = element("div", null, "quote-grid");
      if (first === quoteExamples.three) {
        totals.append(card("$25,820.05 project estimate", "Includes Option A, the insulated window package."),
          card("$12,910 due at signing", "The quote mentions later payments. Ask for the amounts and due dates."));
      } else {
        totals.append(card("Price and scope", quoteDetail(first, "price")),
          card("Payments", quoteDetail(first, "payment")));
      }
      result.append(totals);
      const fields = [["windows", "Windows and doors"], ["visit", "Visit fee"], ["permits", "Permits"], ["cleanup", "Cleanup"], ["extra", "Extra repairs"], ["terms", "Terms and warranty"]];
      if (first !== quoteExamples.three) fields.unshift(["price", "Price and scope"]);
      result.append(table(["What to check", "What the quote says", "What to ask"], fields.map(([key, title]) =>
        [title, quoteDetail(first, key), first.questions?.[key] ?? questions[key]]), true));
    } else {
      const samplePair = quotes.includes(quoteExamples.three) && quotes.includes(quoteExamples.hadley);
      result.append(
        element("h2", "Compare your quotes"),
        element("p", samplePair
          ? "Both quotes describe a three-season room. They cover different work and use different pricing."
          : "See what each quote covers and where the contractor needs to clarify details."),
        card("Check the work before comparing the totals", "Ask both contractors to price the same work, including materials you would need to buy yourself."),
      );
      const fields = [["price", "Price"], ["windows", "Windows and door"], ["finishes", "Painting and finishes"], ["drainage", "Footing and drainage"], ["fees", "Fees and permits"], ["extra", "What could cost extra"], ["payment", "Payments"]];
      const value = (quote, key) => key === "fees"
        ? "Visit fee: " + quoteDetail(quote, "visit") + " Permits: " + quoteDetail(quote, "permits")
        : quoteDetail(quote, key);
      result.append(table(["What to check", ...quotes.map(q => q.name)], fields.map(([key, title]) =>
        [title, ...quotes.map(quote => value(quote, key))])));
      if (quotes.some(q => !q.fields)) {
        result.append(element("p", "For uploaded quotes, check the extracted wording. A matching line may need more context.", "fine"));
      }
    }
    const buttons = element("div", null, "quote-actions");
    buttons.append(action("Back", () => show("quoteForm"), true), action("Review questions", () => questionScreen(quotes)));
    if (!comparing) {
      buttons.append(action("Compare another quote", () => {
        comparing = true;
        if (!picks[1].value && !texts[1].value.trim()) picks[1].value = "hadley";
        update();
        show("quoteForm");
      }, true));
    }
    result.append(buttons);
    show("results");
  }

  byId("review").onclick = review;
  update();
}
