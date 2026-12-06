import test from "node:test";
import assert from "node:assert/strict";
import { CalendarSession, calendarMarker, milestones } from "../src/googleCalendar.ts";

test("Calendarul folosește un alias și actualizează doar reperele proprii", async () => {
  const pregnancy = { id: "g1", due: "2027-03-24", notes: "confidențial" };
  const marker = await calendarMarker("cont", pregnancy.id);
  assert.notEqual(marker, await calendarMarker("alt cont", pregnancy.id));
  const events = new Map<string, any>();
  const writes: string[] = [];
  class MockCalendar extends CalendarSession {
    async request(path: string, method = "GET", data?: object) {
      assert.ok(!JSON.stringify(data ?? {}).includes("confidențial"));
      if (method === "GET") return { items: [...events.values()] };
      writes.push(method + " " + path);
      if (path === "calendars") return { id: "cal" };
      if (path.startsWith("calendars/cal/events")) {
        const id = method === "POST" ? String(events.size) : path.split("/").at(-1)!;
        if (method === "DELETE") events.delete(id);
        else events.set(id, { ...data, id });
      }
      return {};
    }
  }
  const client = new MockCalendar("test");
  await client.sync(marker, pregnancy, "A17", "#777777");
  assert.equal(events.size, 41);
  writes.length = 0;
  await client.sync(marker, pregnancy, "A17", "#777777");
  assert.equal(writes.length, 0);
  const closed = { ...pregnancy, end: "2027-02-01" };
  await client.sync(marker, closed, "A18", "#004488");
  assert.equal(events.size, milestones(closed, "A18").length);
  assert.ok([...events.values()].every(e => e.start.date <= closed.end && e.summary.startsWith("A18")));
  assert.ok(writes.includes("PATCH users/me/calendarList/cal?colorRgbFormat=true"));
});
