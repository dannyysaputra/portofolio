import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Project } from "@/data/projects";
import KasepDemo from "./kasep/KasepDemo";

/*
 * The demo behind each project tab, by slug. Kasep is the tab the page opens
 * on, so it ships with the page; the others load when their tab is opened.
 *
 * TEMPORARY: the two slugs after AI Screening still point at StubDemo. Tasks
 * 16 and 17 replace them one by one; when the last one goes, StubDemo.tsx and
 * e2e/demo-stub.spec.ts go with it.
 */
const stub = () => dynamic<{ project: Project }>(() => import("./StubDemo"));
const ArabicaraDemo = dynamic<{ project: Project }>(() => import("./arabicara/ArabicaraDemo"));
const ScreeningDemo = dynamic<{ project: Project }>(() => import("./screening/ScreeningDemo"));

export const demos: Record<string, ComponentType<{ project: Project }>> = {
  kasep: KasepDemo,
  arabicara: ArabicaraDemo,
  "ai-screening-service": ScreeningDemo,
  "lead-discovery-automation": stub(),
  "subscription-payments-payouts": stub(),
};
