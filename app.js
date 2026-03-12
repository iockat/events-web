const config = window.__CONFIG__ || {};
const EVENTS_ENDPOINT = config.eventsEndpoint;
const STREAM_ENDPOINT = config.streamEndpoint;

const pageTitle = config.pageTitle;
const pageSubtitle = config.pageSubtitle;

const listEl = document.getElementById("events-list");
const titleEl = document.getElementById("page-title");
const subtitleEl = document.getElementById("page-subtitle");
const statusRow = document.querySelector(".status-row");
const statusText = document.getElementById("status-text");
const statusCount = document.getElementById("status-count");

const eventsById = new Map();

const toTimestamp = (value) => {
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : time;
};

const formatTimestamp = (value) => {
  const time = toTimestamp(value);
  if (!time) {
    return "Unknown time";
  }
  return new Date(time).toLocaleString();
};

const normalizePayload = (payload) => {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.events)) return payload.events;
  return [payload];
};

const setStatus = (text, connected = false) => {
  statusText.textContent = text;
  statusRow.classList.toggle("connected", connected);
};

const updateCount = () => {
  const count = eventsById.size;
  statusCount.textContent = `${count} event${count === 1 ? "" : "s"}`;
};

const renderEvents = () => {
  const events = Array.from(eventsById.values()).sort((a, b) => {
    const aTime = toTimestamp(a.createdAt);
    const bTime = toTimestamp(b.createdAt);
    if (aTime === null && bTime === null) return a.id.localeCompare(b.id);
    if (aTime === null) return 1;
    if (bTime === null) return -1;
    if (aTime === bTime) return a.id.localeCompare(b.id);
    return bTime - aTime;
  });

  listEl.innerHTML = "";

  if (events.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No events yet. Waiting for the stream to deliver.";
    listEl.appendChild(empty);
    updateCount();
    return;
  }

  for (const evt of events) {
    const item = document.createElement("li");
    item.className = "event";
    item.dataset.eventId = evt.id;

    const header = document.createElement("div");
    header.className = "event-header";

    const service = document.createElement("span");
    service.className = "event-service";
    service.textContent = evt.service || "Unknown service";

    const name = document.createElement("span");
    name.className = "event-name";
    name.textContent = evt.name || "Event";

    const time = document.createElement("time");
    time.className = "event-time";
    time.dateTime = evt.createdAt || "";
    time.textContent = formatTimestamp(evt.createdAt);

    header.append(service, name, time);

    const body = document.createElement("div");
    body.className = "event-body";
    body.textContent = evt.event || "No details provided.";

    item.append(header, body);
    listEl.appendChild(item);
  }

  updateCount();
};

const upsertEvent = (evt) => {
  if (!evt || !evt.id) return;
  eventsById.set(evt.id, evt);
  renderEvents();
};

const loadInitialEvents = async () => {
  setStatus("Loading initial events…");
  try {
    const response = await fetch(EVENTS_ENDPOINT, {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Request failed with ${response.status}`);
    }
    const payload = await response.json();
    for (const evt of normalizePayload(payload)) {
      upsertEvent(evt);
    }
    setStatus("Connected", true);
  } catch (error) {
    setStatus("Unable to load events");
    console.error(error);
  }
};

const connectStream = () => {
  const source = new EventSource(STREAM_ENDPOINT);

  source.onopen = () => {
    setStatus("Connected", true);
  };

  source.onmessage = (message) => {
    try {
      const payload = JSON.parse(message.data);
      for (const evt of normalizePayload(payload)) {
        upsertEvent(evt);
      }
    } catch (error) {
      console.warn("Unable to parse event stream payload", error);
    }
  };

  source.onerror = () => {
    setStatus("Reconnecting to stream…");
  };
};

if (titleEl) titleEl.textContent = pageTitle;
if (subtitleEl) subtitleEl.textContent = pageSubtitle;
document.title = pageTitle;

loadInitialEvents();
connectStream();
