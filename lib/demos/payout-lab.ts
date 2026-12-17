import { labMessage } from "@/data/payout-lab";

/** Fictitious lesson pack orders. The provider's ledger is separate from what the caller knows. */
export type Scenario = "success" | "lost-response" | "lost-request";
export type Action = { type: "send"; scenario: Scenario } | { type: "replay" | "check" | "retry" | "reset" | "new-order" };

export type LabState = {
  status: "ready" | "unknown" | "absent" | "paid";
  orderNumber: number;
  eventNumber: number;
  deliveries: number;
  requests: number;
  providerTransfers: number;
  message: string;
};

export const initialLab: LabState = {
  status: "ready",
  orderNumber: 42,
  eventNumber: 817,
  deliveries: 0,
  requests: 0,
  providerTransfers: 0,
  message: labMessage.initial,
};

export function payoutLab(state: LabState, action: Action): LabState {
  switch (action.type) {
    case "reset":
      return initialLab;
    case "send": {
      if (state.status !== "ready") return state;
      const timedOut = action.scenario !== "success";
      return {
        ...state,
        status: timedOut ? "unknown" : "paid",
        deliveries: 1,
        requests: 1,
        providerTransfers: action.scenario === "lost-request" ? 0 : 1,
        message: timedOut
          ? labMessage.timeout
          : labMessage.success,
      };
    }
    case "new-order":
      if (state.status !== "paid") return state;
      return {
        ...state,
        orderNumber: state.orderNumber + 1,
        eventNumber: state.eventNumber + 1,
        deliveries: state.deliveries + 1,
        requests: state.requests + 1,
        providerTransfers: state.providerTransfers + 1,
        message: labMessage.newOrder,
      };
    case "replay":
      if (state.status === "ready") return state;
      return {
        ...state,
        deliveries: state.deliveries + 1,
        message: labMessage.duplicate,
      };
    case "check":
      if (state.status !== "unknown") return state;
      return state.providerTransfers > 0
        ? { ...state, status: "paid", message: labMessage.confirmed }
        : { ...state, status: "absent", message: labMessage.missing };
    case "retry":
      if (state.status !== "absent") return state;
      return {
        ...state,
        status: "paid",
        requests: state.requests + 1,
        providerTransfers: state.providerTransfers + 1,
        message: labMessage.retried,
      };
  }
}
