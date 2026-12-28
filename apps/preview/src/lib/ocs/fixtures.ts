import { MARKER } from "./canon.ts";

export type Fixture = {
  id: string;
  label: string;
  prompt: string;
  text: string;
};

const M = MARKER;
const TIMES = "\u00D7";
const LEGACY_TRIPLE = "\u2A3B";

export const FIXTURES: readonly Fixture[] = [
  {
    id: "sample",
    label: "Phase 2 sample",
    prompt: "Walk the reader through a Space-format message.",
    text: [
      "Phase 2 reader. A header is a whole line: marker, type, optional scope, optional value. Nothing before the marker.",
      "",
      `${M}display/header:reader`,
      "Type-coloured header, collapsible body, outline jump.",
      "",
      `${M}context/klmx:t333`,
      "Canon 2.4.0-draft. Only U+2AFB opens a section.",
      "",
      `${M}cmd/mode:Strict`,
      "Known types: data, cmd, logic, flow, plan, display, context, protocol, query, end, kicklang, team, layer, rule, spec, tas.",
      "",
      `${M}x-t484/display:panel`,
      "Extension namespaces (x-t plus digits) are known types.",
      "",
      `${M}data/spec:adapters`,
      "Grok, ChatGPT, Claude, and Gemini each have their own container selectors. The innermost match wins.",
      "",
      `${M}logic/validate:false-positive`,
      `A prose cross such as 5 ${TIMES} 3 is not a header. A space after the marker is not a header either.`,
      "",
      `${M}flow/swarm:keys`,
      "Alt+J and Alt+K move. Alt+[ folds the active section. Alt+O hides the outline.",
      "",
      `${M}protocol/ocs:settings`,
      "Highlight, legacy normalisation, fold-by-default, and per-site switches stay on this device.",
      "",
      `${M}end/flow:phase-2`,
      "Phase 3 is theming depth, nested scopes, export, and an optional overlay.",
    ].join("\n"),
  },
  {
    id: "nested",
    label: "Nested scopes",
    prompt: "Show multi-level sections and keep the marker as U+2AFB.",
    text: [
      "Nested scopes stay flat in the parse model. Depth comes from the scope path.",
      "",
      `${M}plan/release:phase-3`,
      "Top-level plan.",
      "",
      `${M}data/obj:bundle`,
      "A payload with nested fields.",
      "",
      `${M}data/obj/item:alpha`,
      "Child of data/obj.",
      "",
      `${M}data/obj/item/field:name`,
      "Grandchild. Folding data/obj hides this line too.",
      "",
      `${M}data/other:sibling`,
      "Same type, different path. Not a child of data/obj.",
      "",
      `${M}cmd/exec:Aurora`,
      "A different type starts a new branch.",
      "",
      `${M}data/obj/x`,
      "This used to be malformed. It is now a nested header.",
    ].join("\n"),
  },
  {
    id: "legacy",
    label: "Legacy sigils",
    prompt: "What happens to × and ⨻ when they pretend to be markers?",
    text: [
      `Unit cost is 5 ${TIMES} 3. That cross is prose.`,
      "",
      `${TIMES}display/header:legacy`,
      "This line leads with U+00D7. Canon ignores it unless normalisation is on.",
      "",
      `${LEGACY_TRIPLE}cmd/mode:also-legacy`,
      "U+2A3B is the other rejected sigil.",
      "",
      `${TIMES} not a header`,
      "A space after a legacy sigil does not count.",
      "",
      `${M}data/obj:kept`,
      "This header is valid.",
      "",
      `${M} wrong`,
      "A real marker followed by a space stays prose.",
    ].join("\n"),
  },
  {
    id: "fence",
    label: "Code fence",
    prompt: "Quoted OCS inside a fence stays prose.",
    text: [
      "A fenced example must not open a section.",
      "",
      "```",
      `${M}data:in-fence`,
      "```",
      "",
      `${M}cmd/mode:shown`,
      "This header is outside the fence.",
    ].join("\n"),
  },
  {
    id: "split",
    label: "Split header",
    prompt: "A header split across inline markup still opens a section.",
    text: [
      "Hosts often wrap part of a header.",
      "",
      `${M}data/obj:split`,
      "The preview stores the logical line. The extension reconstructs inline splits in the DOM.",
    ].join("\n"),
  },
  {
    id: "stream",
    label: "Streaming",
    prompt: "Replay this message in chunks and check the final parse.",
    text: [
      "Streaming should converge on the final text.",
      "",
      `${M}flow/stream:chunks`,
      "First chunk.",
      "",
      `${M}data/obj:final`,
      "Last chunk after the host stops mutating.",
    ].join("\n"),
  },
  {
    id: "paste",
    label: "Paste",
    prompt: "Parse whatever is in the box.",
    text: [
      `${M}kicklang:header`,
      "Replace this with a message from a chat.",
      "",
      `${M}data/obj:note`,
      "Scope and value come through as written.",
    ].join("\n"),
  },
  {
    id: "directives",
    label: "Display directives",
    prompt: "Apply x-t611 fold and version hints on this message.",
    text: [
      `${M}x-t611/fold:data`,
      "Fold data sections in this message.",
      "",
      `${M}x-t611/version:1.1.0`,
      "Producer targets the current display spec MAJOR.",
      "",
      `${M}data/obj:folded`,
      "This data body starts folded.",
      "",
      `${M}cmd/exec:open`,
      "This cmd body stays open.",
    ].join("\n"),
  },
];

export function fixtureById(id: string): Fixture {
  return FIXTURES.find((fixture) => fixture.id === id) ?? FIXTURES[0];
}
