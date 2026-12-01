import {mountSavedNavigation} from '/legacy/saved-navigation.mjs?v=directory-shortcuts-1';

const byId = id => document.getElementById(id);
mountSavedNavigation(byId("directoryShortcuts"),{stage:"directory"});
const node = (tag, text = "", className = "") => Object.assign(document.createElement(tag), {textContent:text,className});
const filter = byId("tradeFilter");
const startTrade = new URLSearchParams(location.search).get("trade");
if ([...filter.options].some(option => option.value === startTrade)) filter.value = startTrade;
const contactList = byId("contactList");
const placeList = byId("propertyList");
const mapStatus = byId("mapStatus");
const directoryStatus = byId("directoryStatus");
const mapSelection = byId("mapSelection");
const showProperties = byId("showProperties");
const locations = new Map();
let contractors = [], properties = [], references = [];
let map, businessLayer, propertyLayer, homePin;

function link(label, href) {
  const anchor = node("a", label);
  anchor.href = href;
  if (href.startsWith("https:")) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }
  return anchor;
}

function card(item, kind, list = false) {
  const box = node("div");
  box.className = "contact-card";
  box.append(node("h3", item.name));
  const actions = node("div");
  actions.className = "contact-actions";
  const tools = node("div");
  tools.className = "contact-actions contractor-tools";
  let reviews;
  if (kind === "business") {
    box.append(node("p", item.trades.join(" · ")), node("p", item.area));
    if (item.homeownerListed) box.append(node("p", "Added by a homeowner"));
    if (item.submitted) box.append(node("p", "Self-listed by business · Not independently verified"));
    if (item.phone) {
      const call = link("Call " + item.phone, "tel:" + item.phone.replace(/\D/g, ""));
      call.className = "contractor-call";
      actions.append(call);
    }
    if (item.website) actions.append(link("Website", item.website));
    if (item.address) box.append(node("p", item.address));
    const matches = references.filter(record => record.contractor === item.id);
    const ratings = matches.map(record=>record.rating).filter(rating=>Number.isInteger(rating) && rating>=1 && rating<=5);
    if (ratings.length) {
      const average = ratings.reduce((sum,rating)=>sum+rating,0)/ratings.length;
      box.append(node("p", item.name + " · ★ " + average.toFixed(1) + " / 5 · " + ratings.length + (ratings.length===1 ? " homeowner rating" : " homeowner ratings"),"homeowner-rating"));
    }
    const mapsQuery = [item.name, item.address || item.area, item.phone].filter(Boolean).join(" ");
    const mapsParams = new URLSearchParams({api:"1",query:mapsQuery});
    actions.append(link("Open in Google Maps", "https://www.google.com/maps/search/?" + mapsParams));
    const review = node("button","Write a review");
    review.type = "button";
    review.className = "secondary";
    review.onclick = () => {
      const panel = byId("recommendBusiness");
      panel.open = true;
      referenceForm.elements.contractor.value = item.id;
      updateNewContractor();
      referenceForm.elements.rating[0].focus();
      panel.scrollIntoView({block:"start"});
    };
    tools.append(review);
    if (matches.length) {
      const group = node("details");
      group.className = "contractor-references";
      group.append(node("summary", "Homeowner reviews for " + item.name + " (" + matches.length + ")"));
      for (const record of matches) {
        const entry = node("article");
        entry.className = "homeowner-review";
        const [work, feedback] = record.work.split(/\nFeedback: (.*)/s);
        entry.append(node("p", (record.rating ? "★ " + record.rating + " / 5 · " : "") + record.neighborhood,"review-meta"));
        entry.append(node("p", work));
        if (feedback) {
          const comment = node("p");
          comment.append(node("strong","Feedback"),document.createTextNode(" " + feedback));
          entry.append(comment);
        }
        const reviewActions = node("div");
        reviewActions.className = "review-actions";
        if (record.phone) reviewActions.append(link("Text homeowner reference", "sms:" + record.phone));
        if (record.canRemove) {
          const remove = node("button","Remove my recommendation");
          remove.type = "button";
          remove.className = "secondary";
          remove.onclick = async () => {
            remove.disabled = true;
            try {
              const response = await fetch("/api/contractor-references?" + new URLSearchParams({id:record.id}),{method:"DELETE"});
              if (!response.ok) throw Error();
              references = references.filter(value => value.id !== record.id);
              if (item.homeownerListed && !references.some(value=>value.contractor===item.id)) {
                contractors = contractors.filter(value=>value.id!==item.id);
                updateReferenceOptions();
              } else if (!list) select(item,kind);
              renderContractors();
            } catch {
              remove.textContent = "Couldn’t remove. Try again.";
              remove.disabled = false;
            }
          };
          reviewActions.append(remove);
        }
        if (reviewActions.children.length) entry.append(reviewActions);
        group.append(entry);
      }
      reviews = group;
    }
  } else if (kind === "property") {
    box.append(node("p", item.category + " · " + item.address));
    actions.append(link("Official DLBA listing", item.website));
  } else {
    box.append(node("p", item.address));
  }
  if (list && map && item.coords) {
    const button = node("button", "Show on map");
    button.type = "button";
    button.className = "secondary";
    button.onclick = () => {
      if (kind === "property" && !showProperties.checked) {
        showProperties.checked = true;
        renderProperties();
      }
      map.setView(item.coords, 15);
      select(item, kind);
    };
    (kind === "business" ? tools : actions).append(button);
  }
  if (actions.children.length) box.append(actions);
  if (tools.children.length) box.append(tools);
  if (reviews) box.append(reviews);
  return box;
}

function select(item, kind) {
  mapSelection.hidden = false;
  mapSelection.replaceChildren(card(item, kind));
}

function marker(item, kind, layer) {
  if (!item.coords || !map) return;
  const icon = L.divIcon({
    className: "map-pin " + kind, html: {property:"🏠",business:"🔧",home:"📍"}[kind],
    iconSize: [32,32], iconAnchor: [16,16],
  });
  return L.marker(item.coords, {icon, title:item.name, alt:item.name})
    .addTo(layer).bindPopup(() => card(item, kind), {maxWidth:290});
}

function renderContractors() {
  businessLayer?.clearLayers();
  const visible = contractors.filter(item => !filter.value || item.trades.includes(filter.value));
  visible.sort((a,b) => a.name.localeCompare(b.name));
  contactList.replaceChildren();
  for (const item of visible) {
    const li = node("li");
    li.append(card(item, "business", true));
    contactList.append(li);
    marker(item, "business", businessLayer);
  }
  if (!visible.length) contactList.append(node("li", "No contractors match this trade."));
  byId("contractorHeading").textContent = "Contractors serving Detroit (" + visible.length + ")";
}
function renderProperties() {
  propertyLayer?.clearLayers();
  if (showProperties.checked) for (const item of properties) marker(item, "property", propertyLayer);
}
filter.onchange = () => {mapSelection.hidden = true;map?.closePopup();renderContractors();};
showProperties.onchange = () => {mapSelection.hidden = true;map?.closePopup();renderProperties();};

async function locate(address) {
  if (!locations.has(address)) {
    const params = new URLSearchParams({
      f:"json", SingleLine:address, outFields:"Addr_type", maxLocations:"1", sourceCountry:"USA",
      searchExtent:"-83.42,42.20,-82.78,42.60",
    });
    const request = fetch("https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?" + params, {signal:AbortSignal.timeout(9000)})
      .then(response => response.json()).then(data => {
        const result = data.candidates?.[0];
        if (!result || result.score < 95 || !["PointAddress","StreetAddress","Subaddress"].includes(result.attributes?.Addr_type)) return null;
        const {x,y} = result.location;
        if (x < -83.42 || x > -82.78 || y < 42.20 || y > 42.60) return null;
        return [y,x];
      }).catch(() => null);
    locations.set(address, request);
  }
  return locations.get(address);
}

const homeSearch = byId("homeSearch");
const homeStatus = byId("homeStatus");
homeSearch.onsubmit = async event => {
  event.preventDefault();
  if (!map) {homeStatus.textContent = "The map is unavailable right now.";return;}
  const input = homeSearch.elements.address;
  const address = input.value.trim();
  if (!address) return;
  const button = homeSearch.querySelector("button[type=submit]") ?? homeSearch.querySelector("button");
  button.disabled = true;
  homeStatus.textContent = "Looking for your address…";
  const coords = await locate(address + ", Detroit, MI");
  button.disabled = false;
  if (!coords) {homeStatus.textContent = "Couldn’t match that address. Try the street number, street name, and ZIP.";return;}
  homePin?.remove();
  const item = {name:"My house",address,coords};
  homePin = marker(item,"home",map);
  map.setView(coords, 15);
  select(item,"home");
  homeStatus.textContent = "Your pin is on the map.";
  byId("clearHome").hidden = false;
};
byId("clearHome").onclick = () => {
  homePin?.remove();
  homePin = null;
  homeSearch.reset();
  locations.clear();
  homeStatus.textContent = "Your pin was removed.";
  byId("clearHome").hidden = true;
  mapSelection.hidden = true;
};

// Preview a local example without geocoding or storing a visitor's address.
if(new URLSearchParams(location.search).get('tour')==='directory'){
 homeSearch.elements.address.readOnly=true;
 homeSearch.elements.address.placeholder='Preview a sample house in this demo';
 document.addEventListener('hub-demo-home-location',()=>{
  if(!map)return;
  homePin?.remove();
  const item={name:'Sample house (demo only)',address:'Example location, not your address',coords:[42.375,-83.095]};
  homePin=marker(item,'home',map);
  map.setView(item.coords,12);
  homeStatus.textContent='A sample house pin is shown for this demo. No address was looked up or saved.';
  homeSearch.elements.address.placeholder='Your street address goes here outside the demo';
  homeSearch.elements.address.readOnly=true;
 });
}

async function locateSubmitted(items) {
  if (!map) return;
  const pending = items.filter(item => item.address && !item.coords).slice(0,20);
  await Promise.all(Array.from({length:Math.min(4,pending.length)}, async () => {
    while (pending.length) {
      const item = pending.shift();
      item.coords = await locate(item.address);
    }
  }));
  renderContractors();
}

const form = byId("businessForm");
form.onsubmit = async event => {
  event.preventDefault();
  const status = byId("submissionStatus");
  const button = form.querySelector("button");
  button.disabled = true;
  status.textContent = "Adding your business…";
  try {
    const data = Object.fromEntries(new FormData(form));
    const response = await fetch("/api/contractors", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...data,consent:form.elements.consent.checked}),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error);
    contractors = [...contractors.filter(item => item.id !== result.listing.id), result.listing];
    updateReferenceOptions();
    filter.value = result.listing.trades[0];
    renderContractors();
    form.reset();
    status.textContent = "Your business is now in the directory.";
    await locateSubmitted([result.listing]);
  } catch (error) {
    status.textContent = error.message || "Couldn’t add this business. Try again.";
  } finally {
    button.disabled = false;
  }
};

const referenceForm = byId("referenceForm");
const sharePhone = referenceForm.elements.sharePhone;
function updateReferencePhone() {
  byId("referencePhone").hidden = !sharePhone.checked;
  referenceForm.elements.phone.disabled = !sharePhone.checked;
  referenceForm.elements.phone.required = sharePhone.checked;
}
sharePhone.onchange = updateReferencePhone;
function updateNewContractor() {
  const fields = byId("newContractor");
  fields.hidden = fields.disabled = referenceForm.elements.contractor.value !== "new";
}
referenceForm.elements.contractor.onchange = updateNewContractor;
function updateReferenceOptions() {
  const select = referenceForm.elements.contractor;
  const selected = select.value;
  select.replaceChildren(new Option("Choose a contractor",""),new Option("Add a contractor who isn’t listed","new"),...contractors.map(item => new Option(item.name + " · " + item.trades.join(", "),item.id)));
  if (selected === "new" || contractors.some(item => item.id === selected)) select.value = selected;
  updateNewContractor();
}
referenceForm.onsubmit = async event => {
  event.preventDefault();
  const status = byId("referenceStatus");
  const button = referenceForm.querySelector("button");
  button.disabled = true;
  status.textContent = "Sharing your recommendation…";
  try {
    const input = Object.fromEntries(new FormData(referenceForm));
    const response = await fetch("/api/contractor-references", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...input,rating:Number(input.rating),consent:referenceForm.elements.consent.checked,sharePhone:sharePhone.checked,publicContact:referenceForm.elements.publicContact.checked}),
    });
    const result = await response.json();
    byId("referenceSignIn").hidden = response.status !== 401;
    if (!response.ok) throw Error(result.error);
    references.unshift(result.reference);
    if (result.listing && !contractors.some(item=>item.id===result.listing.id)) contractors.unshift(result.listing);
    referenceForm.reset();
    updateReferencePhone();
    updateReferenceOptions();
    renderContractors();
    status.textContent = "Your review is now on the contractor’s listing.";
  } catch (error) {
    status.textContent = error.message || "Couldn’t share your recommendation. Try again.";
  } finally {
    button.disabled = false;
  }
};
function openRecommendationFromHash() {
  if (location.hash === "#recommendBusiness") byId("recommendBusiness").open = true;
}
window.addEventListener("hashchange", openRecommendationFromHash);
openRecommendationFromHash();

function initializeMap() {
  if (!window.L) {
    mapStatus.textContent = "The map couldn’t load. You can still use the address and contractor lists.";
    return;
  }
  map = L.map("map",{scrollWheelZoom:false}).setView([42.384,-83.094],11);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom:19,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  businessLayer = L.layerGroup().addTo(map);
  propertyLayer = L.layerGroup().addTo(map);
  document.body.dataset.directoryMapReady='true';
  document.dispatchEvent(new Event('directory-map-ready'));
}

async function start() {
  initializeMap();
  const [seed, shared, recommendations] = await Promise.allSettled([
    fetch("./places.json").then(response => {if (!response.ok) throw Error();return response.json();}),
    fetch("/api/contractors").then(response => {if (!response.ok) throw Error();return response.json();}),
    fetch("/api/contractor-references").then(response => {if (!response.ok) throw Error();return response.json();}),
  ]);
  if (seed.status === "fulfilled") {
    properties = seed.value.properties;
  } else {
    mapStatus.textContent = "The sample properties couldn’t load.";
  }
  const entries = shared.status === "fulfilled" ? shared.value.listings : [];
  contractors = [...entries,...(recommendations.status === "fulfilled" ? recommendations.value.listings || [] : [])];
  if (recommendations.status === "fulfilled") references = recommendations.value.references;
  updateReferenceOptions();
  if (shared.status === "rejected") directoryStatus.textContent = "Contractor listings are temporarily unavailable.";
  for (const item of properties) {
    const li = node("li");
    li.append(card(item,"property",true));
    placeList.append(li);
  }
  renderProperties();
  renderContractors();
  await locateSubmitted(entries.filter(item => item.submitted));
}

if (document.readyState === "complete") start();
else window.addEventListener("load", start, {once:true});
