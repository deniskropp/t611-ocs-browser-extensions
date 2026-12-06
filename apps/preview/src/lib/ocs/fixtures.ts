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
      "Phase 3 is theming depth, export, and an optional overlay.",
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
];

export function fixtureById(id: string): Fixture {
  return FIXTURES.find((fixture) => fixture.id === id) ?? FIXTURES[0];
}
