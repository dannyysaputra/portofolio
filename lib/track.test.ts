import { it, expect } from "vitest";
import { parseTrackPayload, TRACK_EVENTS } from "./track";
it("accepts the two new events and still rejects junk", () => {
  expect(parseTrackPayload({ event: "demo_run", location: "kasep", path: "/" })).toEqual({ event: "demo_run", location: "kasep", path: "/" });
  expect(parseTrackPayload({ event: "story_open", location: "arabicara", path: "/" })).not.toBeNull();
  expect(parseTrackPayload({ event: "nope", location: "kasep", path: "/" })).toBeNull();
});

// Beyond the plan's test.

it("knows exactly five events, the three old ones included", () => {
  expect([...TRACK_EVENTS]).toEqual(["whatsapp_click", "email_click", "email_copy", "demo_run", "story_open"]);
  for (const event of ["whatsapp_click", "email_click", "email_copy"]) {
    expect(parseTrackPayload({ event, location: "contact", path: "/" })).toEqual({ event, location: "contact", path: "/" });
  }
});

it("accepts every project slug as a location", async () => {
  const { projects } = await import("@/data/projects");
  for (const project of projects) {
    expect(parseTrackPayload({ event: "demo_run", location: project.slug, path: "/" })?.location).toBe(project.slug);
  }
});

it("rejects a payload with a bad location or path, or no payload at all", () => {
  expect(parseTrackPayload({ event: "demo_run", location: "Kasep!", path: "/" })).toBeNull();
  expect(parseTrackPayload({ event: "demo_run", location: "", path: "/" })).toBeNull();
  expect(parseTrackPayload({ event: "demo_run", location: "a".repeat(41), path: "/" })).toBeNull();
  expect(parseTrackPayload({ event: "demo_run", location: "kasep", path: "projects" })).toBeNull();
  expect(parseTrackPayload({ event: "demo_run", location: "kasep", path: `/${"a".repeat(200)}` })).toBeNull();
  expect(parseTrackPayload({ event: "demo_run", location: "kasep" })).toBeNull();
  expect(parseTrackPayload(null)).toBeNull();
  expect(parseTrackPayload("demo_run")).toBeNull();
});

it("drops fields it does not know", () => {
  expect(parseTrackPayload({ event: "story_open", location: "kasep", path: "/", extra: "x" })).toEqual({
    event: "story_open",
    location: "kasep",
    path: "/",
  });
});
