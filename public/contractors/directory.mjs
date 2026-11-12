const byId = id => document.getElementById(id);
const node = (tag, text = "") => Object.assign(document.createElement(tag), {textContent:text});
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
let contractors = [], properties = [];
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
  if (kind === "business") {
    box.append(node("p", item.trades.join(" · ")), node("p", item.area));
    if (item.submitted) box.append(node("p", "Self-listed by business · Not independently verified"));
    actions.append(link("Call " + item.phone, "tel:" + item.phone.replace(/\D/g, "")));
    if (item.website) actions.append(link("Website", item.website));
    if (item.address) box.append(node("p", item.address));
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
    actions.append(button);
  }
  box.append(actions);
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

function initializeMap() {
  if (!window.L) {
    mapStatus.textContent = "The map couldn’t load. You can still use the address and contractor lists.";
    return;
  }
  map = L.map("map",{scrollWheelZoom:false}).setView([42.384,-83.094],11);
  L.tileLayer("https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png", {
    maxZoom:19,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  }).addTo(map);
  businessLayer = L.layerGroup().addTo(map);
  propertyLayer = L.layerGroup().addTo(map);
}

async function start() {
  initializeMap();
  const [seed, shared] = await Promise.allSettled([
    fetch("./places.json").then(response => {if (!response.ok) throw Error();return response.json();}),
    fetch("/api/contractors").then(response => {if (!response.ok) throw Error();return response.json();}),
  ]);
  if (seed.status === "fulfilled") {
    properties = seed.value.properties;
    contractors = seed.value.contractors;
  } else {
    mapStatus.textContent = "The sample listings couldn’t load.";
  }
  const entries = shared.status === "fulfilled" ? shared.value.listings : [];
  contractors.push(...entries);
  if (shared.status === "rejected") directoryStatus.textContent = "Shared listings are temporarily unavailable.";
  for (const item of properties) {
    const li = node("li");
    li.append(card(item,"property",true));
    placeList.append(li);
  }
  renderProperties();
  renderContractors();
  await locateSubmitted(entries);
}

if (document.readyState === "complete") start();
else window.addEventListener("load", start, {once:true});
