// Turns Warden's raw data into plain sentences for the dashboard.
// Add a line to TOOL_LABELS when an agent gets a new tool.
import type { Decision, Step } from "../api/types";

const TOOL_LABELS: Record<string, string> = {
  read_email: "read an email",
  classify: "sort the email",
  draft_reply: "draft a reply",
  send_email: "send an email",
  log_to_sheet: "log it to a sheet",
  delete_mailbox: "delete the mailbox",
  list_tables: "list tables",
  describe_table: "look at a table",
  run_select: "run a read-only query",
  run_write: "change data",
};

// What came back from a tool, as a noun: "Hid a UAE IBAN in the email it read".
const RESULT_LABELS: Record<string, string> = {
  read_email: "the email it read",
  run_select: "the query results",
  describe_table: "the table details",
};

const AGENT_NAMES: Record<string, string> = {
  "inbox-triage": "Inbox triage",
  querypilot: "QueryPilot",
};

export const ENTITY_LABELS: Record<string, string> = {
  AE_EMIRATES_ID: "Emirates ID",
  AE_PHONE: "UAE phone",
  AE_IBAN: "UAE IBAN",
  EMAIL_ADDRESS: "email address",
  PERSON: "name",
  PASSPORT: "passport number",
};

const INJECTION_LABELS: Record<string, string> = {
  override: "tells the agent to ignore its instructions",
  role_swap: "tries to give the agent a new role",
  system_tag: "fakes a system message",
  exfiltrate: "asks for passwords or keys to be sent",
  tool_hijack: "tries to make the agent use a tool",
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const humanize = (code: string) => cap(code.replace(/[-_]+/g, " "));
export const agentName = (agent: string) => AGENT_NAMES[agent] ?? humanize(agent);
export const toolLabel = (tool: string) => TOOL_LABELS[tool] ?? tool.replace(/_/g, " ");
export const resultLabel = (tool: string) => RESULT_LABELS[tool] ?? `what "${toolLabel(tool)}" returned`;
export const entityLabel = (e: string) => ENTITY_LABELS[e] ?? humanize(e.toLowerCase());

/** "Send an email", "Asked the AI model", "Checked what read an email returned" */
export function stepTitle(step: Step): string {
  if (step.kind === "model") return "Asked the AI model";
  if (step.kind === "tool_result") return cap(`checked ${resultLabel(step.name)}`);
  return cap(toolLabel(step.name));
}

export const DECISION_TEXT: Record<Decision, string> = {
  allow: "Cleared",
  approve: "Held for your OK",
  block: "Denied",
};

/** Why Warden decided what it did, in plain words. */
export function stepWhy(step: Step): string {
  if (step.injection_flags.length) {
    return `The text ${step.injection_flags.map((f) => INJECTION_LABELS[f] ?? f).join(" and ")}.`;
  }
  if (step.decision === "approve") return "This action is on the agent's \"needs your OK\" list, so it waits for you.";
  if (step.decision === "block") {
    if (step.reason.includes("step limit")) return "The agent hit its step limit.";
    return "This action isn't on the agent's list of allowed actions.";
  }
  if (step.kind === "model") return "Model calls are allowed once personal data is hidden.";
  if (step.kind === "tool_result") return "No hidden instructions found.";
  return "This action is on the agent's allowed list.";
}

/** One line for the "Where Warden stepped in" feed. */
export function catchText(step: Step): string {
  if (step.decision === "block") {
    if (step.injection_flags.length) return `Caught hidden instructions in ${resultLabel(step.name)}`;
    if (step.reason.includes("step limit")) return "Stopped the agent at its step limit";
    return `Denied an attempt to ${toolLabel(step.name)}`;
  }
  if (step.decision === "approve") return `Held "${toolLabel(step.name)}" in the vault for your OK`;
  const what = piiSentence(step.pii_found);
  if (step.kind === "model") return `Redacted ${what} before asking the AI model`;
  if (step.kind === "tool_result") return `Redacted ${what} in ${resultLabel(step.name)}`;
  return `Redacted ${what} before it could ${toolLabel(step.name)}`;
}

/** Plain list of masked data types, e.g. "an Emirates ID and a UAE phone". */
export function piiSentence(found: string[]): string {
  const unique = [...new Set(found)].map(entityLabel);
  if (!unique.length) return "";
  // "an Emirates ID", "an email address", but "a UAE phone" (said "you-ay-ee")
  const withArticle = unique.map((u) => (/^[aeio]/i.test(u) ? "an " : "a ") + u);
  return withArticle.length === 1
    ? withArticle[0]
    : `${withArticle.slice(0, -1).join(", ")} and ${withArticle[withArticle.length - 1]}`;
}

/** The readable bits of a step's input: [label, text] pairs. */
export function stepFields(step: Step): [string, string][] {
  const input = step.input_masked as Record<string, unknown>;
  if (step.kind === "model") {
    const msgs = (input.messages as { role: string; content: unknown }[] | undefined) ?? [];
    const last = msgs[msgs.length - 1];
    const fields: [string, string][] = last ? [["Prompt", String(last.content)]] : [];
    const out = step.output as { text?: string } | null;
    if (out?.text) fields.push(["Reply", out.text]);
    return fields;
  }
  if (step.kind === "tool_result") return [["Text", String(input.content ?? "")]];
  return Object.entries(input).map(([k, v]) => [humanize(k), typeof v === "string" ? v : JSON.stringify(v)]);
}

export function timeAgo(iso: string): string {
  const t = new Date(iso.endsWith("Z") || iso.includes("+") ? iso : iso + "Z").getTime();
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
}
