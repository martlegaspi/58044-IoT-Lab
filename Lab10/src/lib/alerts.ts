import type { AlertDef } from "@/config";

export interface AlertRule {
  direction: "above" | "below";
  trigger: number;
  release: number;
}

export interface AlertState {
  active: boolean;
  /** When the current activation began (Unix s). */
  since: number | null;
}

export interface AlertTransition {
  type: "fired" | "released";
  at: number;
  value: number;
}

export const INITIAL_ALERT_STATE: AlertState = { active: false, since: null };

function crossesTrigger(rule: AlertRule, v: number): boolean {
  return rule.direction === "above" ? v >= rule.trigger : v <= rule.trigger;
}

function crossesRelease(rule: AlertRule, v: number): boolean {
  return rule.direction === "above" ? v < rule.release : v > rule.release;
}

/**
 * Hysteresis state machine. An inactive alert fires once when the value
 * reaches the trigger; it stays active (and silent) until the value passes
 * the release threshold. A null value (no data) never changes state.
 */
export function stepAlert(
  state: AlertState,
  value: number | null,
  rule: AlertRule,
  at: number,
): { state: AlertState; transition: AlertTransition | null } {
  if (value === null || !Number.isFinite(value)) return { state, transition: null };
  if (!state.active && crossesTrigger(rule, value)) {
    return { state: { active: true, since: at }, transition: { type: "fired", at, value } };
  }
  if (state.active && crossesRelease(rule, value)) {
    return { state: { active: false, since: null }, transition: { type: "released", at, value } };
  }
  return { state, transition: null };
}

/** The rule actually evaluated. With `noSeparation`, release = trigger (the lab's control test). */
export function effectiveRule(def: Pick<AlertDef, "direction" | "trigger" | "release">, noSeparation: boolean): AlertRule {
  return { direction: def.direction, trigger: def.trigger, release: noSeparation ? def.trigger : def.release };
}

/** Explains a misconfigured rule, or returns null when it is valid. */
export function ruleProblem(rule: AlertRule): string | null {
  if (!Number.isFinite(rule.trigger) || !Number.isFinite(rule.release)) return "Thresholds must be numbers.";
  if (rule.direction === "above" && rule.release > rule.trigger) return "Release must be at or below the trigger.";
  if (rule.direction === "below" && rule.release < rule.trigger) return "Release must be at or above the trigger.";
  return null;
}

/** Runs a whole series through the machine — used by the replay test and unit tests. */
export function runSequence(
  samples: ReadonlyArray<{ at: number; value: number | null }>,
  rule: AlertRule,
): { fired: number; released: number; transitions: AlertTransition[]; final: AlertState } {
  let state = INITIAL_ALERT_STATE;
  const transitions: AlertTransition[] = [];
  for (const s of samples) {
    const step = stepAlert(state, s.value, rule, s.at);
    state = step.state;
    if (step.transition) transitions.push(step.transition);
  }
  return {
    fired: transitions.filter((t) => t.type === "fired").length,
    released: transitions.filter((t) => t.type === "released").length,
    transitions,
    final: state,
  };
}
