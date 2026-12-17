import { assertEquals } from "@std/assert";
import {
  buildHistoryEvents,
  computeHistoryStats,
  filterHistoryEvents,
  parseHistoryFilter,
} from "./history_utils.ts";

Deno.test("parseHistoryFilter accepts tag values and slugs", () => {
  assertEquals(parseHistoryFilter(null), "all");
  assertEquals(parseHistoryFilter(""), "all");
  assertEquals(parseHistoryFilter("milestone"), "milestone");
  assertEquals(parseHistoryFilter("event"), "event");
  assertEquals(parseHistoryFilter("events"), "event");
  assertEquals(parseHistoryFilter("devMilestones"), "milestone");
  assertEquals(parseHistoryFilter("nope"), null);
});

Deno.test("buildHistoryEvents sorts newest first and tags correctly", () => {
  const events = buildHistoryEvents();
  assertEquals(events.length > 0, true);
  for (let i = 1; i < events.length; i++) {
    assertEquals(
      new Date(events[i - 1].date).getTime() >=
        new Date(events[i].date).getTime(),
      true,
    );
  }
  assertEquals(
    events.every((e) => e.tag === "milestone" || e.tag === "event"),
    true,
  );
  // Year-only entry gets dateLabel + groupLabel like the web page.
  const idea = events.find((e) => e.title.includes("1dea"));
  assertEquals(idea?.dateLabel, "2025");
  assertEquals(idea?.groupLabel, "2025年");
  assertEquals(idea?.tag, "milestone");
});

Deno.test("filterHistoryEvents and stats match timeline aggregates", () => {
  const all = buildHistoryEvents();
  const milestones = filterHistoryEvents(all, "milestone");
  const activities = filterHistoryEvents(all, "event");
  assertEquals(milestones.every((e) => e.tag === "milestone"), true);
  assertEquals(activities.every((e) => e.tag === "event"), true);
  assertEquals(milestones.length + activities.length, all.length);

  const stats = computeHistoryStats(all);
  assertEquals(stats.milestones, milestones.length);
  assertEquals(stats.events, activities.length);
  assertEquals(typeof stats.since === "number", true);
});
