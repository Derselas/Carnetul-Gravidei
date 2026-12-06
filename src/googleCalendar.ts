import { dating, shift, type Row } from "./model.ts";

export function milestones(g: Row, alias: string) {
  const due = dating(g);
  if (!due) return [];
  const start = shift(due, -280);
  const items = [];
  for (let week = 0; week < 40; week++) {
    const date = shift(start, week * 7);
    if (g.end && date > g.end) break;
    items.push({ key: "week" + week, date, summary: alias + " · " + week + " săpt." });
  }
  items.push({ key: "term", date: g.end || due, summary: alias + (g.end ? " · Încheiere" : " · Termen estimat") });
  return items;
}

export async function calendarMarker(uid: string, pregnancy: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([uid, pregnancy])));
  return "Carnetul Gravidei · " + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

type Entry = { id: string; summary: string; description?: string; backgroundColor?: string };
type Event = { id: string; summary: string; start: {date?: string}; end: {date?: string}; extendedProperties?: {private?: {milestone?: string}} };

export class CalendarSession {
  readonly calendars = new Map<string, Entry>();
  readonly controller = new AbortController();
  private token: string;
  constructor(token: string) { this.token = token; }

  async request(path: string, method = "GET", body?: object) {
    const response = await fetch("https://www.googleapis.com/calendar/v3/" + path, {
      method, signal: this.controller.signal,
      headers: { Authorization: "Bearer " + this.token, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) {
      if (response.status === 401) throw Error("Sesiunea Google a expirat. Reconectează Google Calendar.");
      if (response.status === 403) throw Error("Google a refuzat cererea. Verifică permisiunile Calendar, activarea API și limita de utilizare.");
      throw Error("Sincronizare întreruptă (" + response.status + "). Poți reîncerca.");
    }
    return response.status === 204 ? {} : response.json();
  }

  async list<T>(path: string): Promise<T[]> {
    const items: T[] = [];
    let page = "";
    do {
      const result = await this.request(path + (page ? "&pageToken=" + encodeURIComponent(page) : ""));
      items.push(...result.items || []);
      page = result.nextPageToken || "";
    } while (page);
    return items;
  }

  async discover() {
    for (const entry of await this.list<Entry>("users/me/calendarList?minAccessRole=owner&fields=nextPageToken,items(id,description,summary,backgroundColor)")) {
      if (entry.description?.startsWith("Carnetul Gravidei · ")) this.calendars.set(entry.description, entry);
    }
  }

  async sync(marker: string, g: Row, alias: string, color: string) {
    let calendar = this.calendars.get(marker);
    if (!calendar) {
      const created = await this.request("calendars", "POST", { summary: alias, description: marker, timeZone: "Europe/Bucharest" });
      calendar = { id: created.id, summary: alias };
      this.calendars.set(marker, calendar);
    }
    const id = encodeURIComponent(calendar.id);
    if (calendar.summary !== alias) {
      await this.request("calendars/" + id, "PATCH", { summary: alias });
      calendar.summary = alias;
    }
    if (calendar.backgroundColor?.toLowerCase() !== color.toLowerCase()) {
      await this.request("users/me/calendarList/" + id + "?colorRgbFormat=true", "PATCH", { backgroundColor: color, foregroundColor: "#000000" });
      calendar.backgroundColor = color;
    }
    const path = "calendars/" + id + "/events";
    const events = await this.list<Event>(path + "?privateExtendedProperty=source%3Dcarnet&maxResults=250");
    const previous = new Map(events.map(event => [event.extendedProperties?.private?.milestone, event]));
    for (const item of milestones(g, alias)) {
      const old = previous.get(item.key);
      previous.delete(item.key);
      const end = shift(item.date, 1);
      if (old?.summary === item.summary && old.start.date === item.date && old.end.date === end) continue;
      const body = { summary: item.summary, start: { date: item.date }, end: { date: end },
        transparency: "transparent", reminders: { useDefault: false },
        extendedProperties: { private: { source: "carnet", milestone: item.key } } };
      await this.request(old ? path + "/" + encodeURIComponent(old.id) : path, old ? "PATCH" : "POST", body);
    }
    for (const old of previous.values()) await this.request(path + "/" + encodeURIComponent(old.id), "DELETE");
  }
}
