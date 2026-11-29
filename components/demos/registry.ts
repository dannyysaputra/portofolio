import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Project } from "@/data/projects";
import KasepDemo from "./kasep/KasepDemo";

/*
 * The demo behind each project tab, by slug. Kasep is the tab the page opens
 * on, so it ships with the page; the others load when their tab is opened.
 */
const ArabicaraDemo = dynamic<{ project: Project }>(() => import("./arabicara/ArabicaraDemo"));
const ScreeningDemo = dynamic<{ project: Project }>(() => import("./screening/ScreeningDemo"));
const LeadsDemo = dynamic<{ project: Project }>(() => import("./leads/LeadsDemo"));
const PaymentsDemo = dynamic<{ project: Project }>(() => import("./payments/PaymentsDemo"));

export const demos: Record<string, ComponentType<{ project: Project }>> = {
  kasep: KasepDemo,
  arabicara: ArabicaraDemo,
  "ai-screening-service": ScreeningDemo,
  "lead-discovery-automation": LeadsDemo,
  "subscription-payments-payouts": PaymentsDemo,
};
