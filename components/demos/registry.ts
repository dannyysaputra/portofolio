import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Project } from "@/data/projects";
import KasepDemo from "./kasep/KasepDemo";

/*
 * The demo behind each project tab, by slug. Kasep is the tab the page opens
 * on, so it ships with the page; the others load when their tab is opened.
 *
 * TEMPORARY: the payments slug still points at StubDemo. Task 17 replaces it;
 * StubDemo.tsx and e2e/demo-stub.spec.ts go with it.
 */
const stub = () => dynamic<{ project: Project }>(() => import("./StubDemo"));
const ArabicaraDemo = dynamic<{ project: Project }>(() => import("./arabicara/ArabicaraDemo"));
const ScreeningDemo = dynamic<{ project: Project }>(() => import("./screening/ScreeningDemo"));
const LeadsDemo = dynamic<{ project: Project }>(() => import("./leads/LeadsDemo"));

export const demos: Record<string, ComponentType<{ project: Project }>> = {
  kasep: KasepDemo,
  arabicara: ArabicaraDemo,
  "ai-screening-service": ScreeningDemo,
  "lead-discovery-automation": LeadsDemo,
  "subscription-payments-payouts": stub(),
};
