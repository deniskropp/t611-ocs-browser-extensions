import { MARKER } from "./canon.ts";

export type SiteId =
  | "grok"
  | "chatgpt"
  | "claude"
  | "gemini"
  | "deepseek"
  | "openwebui"
  | "librechat"
  | "perplexity"
  | "mistral"
  | "typingmind";

export type SiteAdapter = {
  id: SiteId;
  label: string;
  hosts: string[];
  selectors: string[];
  optional?: boolean;
  origins?: string[];
};

/** Innermost-match selectors. Order is the priority used when labelling a hit. */
export const ADAPTERS: readonly SiteAdapter[] = [
  {
    id: "grok",
    label: "Grok",
    hosts: ["grok.com", "grok.x.ai"],
    selectors: [
      '[data-testid="assistant-message"]',
      '[data-testid="user-message"]',
      '[data-testid="message"]',
      '[data-message-author-role="assistant"]',
      '[role="article"]',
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
  {
    id: "deepseek",
    label: "DeepSeek",
    optional: true,
    hosts: ["chat.deepseek.com"],
    origins: ["https://chat.deepseek.com/*"],
    selectors: [".ds-markdown", '[data-message-author-role="assistant"]', "article"],
  },
  {
    id: "openwebui",
    label: "Open WebUI",
    optional: true,
    hosts: ["localhost", "127.0.0.1"],
    origins: ["http://localhost/*", "http://127.0.0.1/*", "https://localhost/*"],
    selectors: ["[data-message-id]", ".chat-assistant", '[data-message-author-role="assistant"]', "article"],
  },
  {
    id: "librechat",
    label: "LibreChat",
    optional: true,
    hosts: ["localhost", "127.0.0.1"],
    origins: ["http://localhost/*", "http://127.0.0.1/*", "https://localhost/*"],
    selectors: ['[data-message-author-role="assistant"]', ".markdown", "article"],
  },
  {
    id: "perplexity",
    label: "Perplexity",
    optional: true,
    hosts: ["www.perplexity.ai", "perplexity.ai"],
    origins: ["https://www.perplexity.ai/*", "https://perplexity.ai/*"],
    selectors: [".prose", "article"],
  },
  {
    id: "mistral",
    label: "Mistral",
    optional: true,
    hosts: ["chat.mistral.ai"],
    origins: ["https://chat.mistral.ai/*"],
    selectors: ['[data-message-author-role="assistant"]', "article"],
  },
  {
    id: "typingmind",
    label: "TypingMind",
    optional: true,
    hosts: ["www.typingmind.com"],
    origins: ["https://www.typingmind.com/*"],
    selectors: ['[data-message-author-role="assistant"]', "article"],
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
      return { "data-testid": "assistant-message", role: "article" };
    case "chatgpt":
      return { "data-message-author-role": "assistant" };
    case "claude":
      return { "data-testid": "assistant-message" };
    case "gemini":
      return {};
    case "deepseek":
      return { class: "ds-markdown" };
    case "openwebui":
      return { "data-message-id": "preview" };
    case "librechat":
      return { "data-message-author-role": "assistant" };
    case "perplexity":
      return { class: "prose" };
    case "mistral":
    case "typingmind":
      return { "data-message-author-role": "assistant" };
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
  options?: { normalizeLegacy?: boolean },
): MessageHit[] {
  const selectorByElement = new Map<Element, string>();
  const normalizeLegacy = options?.normalizeLegacy === true;
  for (const selector of adapter.selectors) {
    let nodes: Element[] = [];
    try {
      nodes = [...root.querySelectorAll(selector)];
    } catch {
      continue;
    }
    for (const el of nodes) {
      if (selectorByElement.has(el)) continue;
      const text = el.textContent ?? "";
      const hasMarker = text.includes(marker);
      const hasLegacy = normalizeLegacy && /(^|\n)[\u00D7\u2A3B](?=[A-Za-z])/.test(text);
      if (!hasMarker && !hasLegacy) continue;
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
