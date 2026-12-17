import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Project } from "@/data/projects";
import PaymentsDemo from "./payments/PaymentsDemo";

/*
 * The demo behind each project tab, by slug. Payments is the tab the page opens
 * on, so it ships with the page; the others load when their tab is opened.
 */
const ArabicaraDemo = dynamic<{ project: Project }>(() => import("./arabicara/ArabicaraDemo"));
const ScreeningDemo = dynamic<{ project: Project }>(() => import("./screening/ScreeningDemo"));
const LeadsDemo = dynamic<{ project: Project }>(() => import("./leads/LeadsDemo"));
const KasepDemo = dynamic<{ project: Project }>(() => import("./kasep/KasepDemo"));

export const demos: Record<string, ComponentType<{ project: Project }>> = {
  kasep: KasepDemo,
  arabicara: ArabicaraDemo,
  "ai-screening-service": ScreeningDemo,
  "lead-discovery-automation": LeadsDemo,
  "subscription-payments-payouts": PaymentsDemo,
};
