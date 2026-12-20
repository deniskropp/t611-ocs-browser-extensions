import { MARKER } from "./canon.ts";

export type SiteId = "grok" | "chatgpt" | "claude" | "gemini";

export type SiteAdapter = {
  id: SiteId;
  label: string;
  hosts: string[];
  selectors: string[];
};

/** Innermost-match selectors. Order is the priority used when labelling a hit. */
export const ADAPTERS: readonly SiteAdapter[] = [
  {
    id: "grok",
    label: "Grok",
    hosts: ["grok.com", "grok.x.ai"],
    selectors: [
      '[data-testid="message"]',
      '[data-message-author-role="assistant"]',
      "article",
    ],
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    hosts: ["chatgpt.com"],
    selectors: [
      '[data-message-author-role="assistant"]',
      '[data-testid^="conversation-turn"]',
      "article",
    ],
  },
  {
    id: "claude",
    label: "Claude",
    hosts: ["claude.ai"],
    selectors: [
      '[data-testid="assistant-message"]',
      ".font-claude-response",
      "div.standard-markdown",
      "article",
    ],
  },
  {
    id: "gemini",
    label: "Gemini",
    hosts: ["gemini.google.com"],
    selectors: [
      "message-content",
      ".model-response-text",
      '[data-message-author-role="model"]',
      "article",
    ],
  },
];

export function adapterById(id: SiteId): SiteAdapter {
  const found = ADAPTERS.find((adapter) => adapter.id === id);
  if (!found) throw new Error(`Unknown site ${id}`);
  return found;
}

export function siteIdFromHost(hostname: string): SiteId | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  for (const adapter of ADAPTERS) {
    if (adapter.hosts.some((item) => host === item || host.endsWith(`.${item}`))) {
      return adapter.id;
    }
  }
  return null;
}

/** Attributes the workbench stamps on the mock message so the real selectors match. */
export function probeAttributes(id: SiteId): Record<string, string> {
  switch (id) {
    case "grok":
      return { "data-testid": "message", "data-message-author-role": "assistant" };
    case "chatgpt":
      return { "data-message-author-role": "assistant" };
    case "claude":
      return { "data-testid": "assistant-message" };
    case "gemini":
      return { "data-message-author-role": "model" };
  }
}

export function isEditableElement(el: Element | null): boolean {
  if (!el || !el.hasAttribute("contenteditable")) return false;
  return el.getAttribute("contenteditable") !== "false";
}

export function closestEditable(el: Element | null): Element | null {
  let node: Element | null = el;
  while (node) {
    if (isEditableElement(node)) return node;
    node = node.parentElement;
  }
  return null;
}

export type MessageHit = { selector: string };

/**
 * Message roots for one adapter. Keeps the innermost element when a wrapper
 * and its descendant both match, and never treats the composer as a message.
 */
export function findMessageRoots(
  root: ParentNode,
  adapter: SiteAdapter,
  marker: string = MARKER,
): MessageHit[] {
  const selectorByElement = new Map<Element, string>();
  for (const selector of adapter.selectors) {
    let nodes: Element[] = [];
    try {
      nodes = [...root.querySelectorAll(selector)];
    } catch {
      continue;
    }
    for (const el of nodes) {
      if (selectorByElement.has(el)) continue;
      if (!el.textContent?.includes(marker)) continue;
      if (el.closest("#ocs-outline-panel, #ocs-outline-reopen, #ocs-overlay, #ocs-toast")) continue;
      if (el.closest("textarea, input, select, form")) continue;
      const editable = closestEditable(el);
      if (editable && editable !== el) continue;
      selectorByElement.set(el, selector);
    }
  }
  const all = [...selectorByElement.keys()];
  const inner = all.filter((el) => !all.some((other) => other !== el && el.contains(other)));
  return inner.map((el) => ({ selector: selectorByElement.get(el) ?? adapter.selectors[0] }));
}
