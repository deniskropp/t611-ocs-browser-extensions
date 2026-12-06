import { useEffect, useMemo, useRef, useState } from "react";
import * as Switch from "@radix-ui/react-switch";
import { ChevronDown, ChevronRight } from "lucide-react";
import { ADAPTERS, adapterById, findMessageRoots, probeAttributes, type SiteId } from "@/lib/ocs/adapters";
import { CANON_VERSION } from "@/lib/ocs/canon";
import { fixtureById, FIXTURES } from "@/lib/ocs/fixtures";
import { parseOcsMessage, sectionLabel, type OcsSection } from "@/lib/ocs/parser";
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type DisplaySettings } from "@/lib/ocs/settings";

function nextVisible(sections: OcsSection[], from: number, dir: 1 | -1, showUnknown: boolean): number {
  for (let i = from + dir; i >= 0 && i < sections.length; i += dir) {
    if (sections[i].known || showUnknown) return i;
  }
  return from;
}

export function Workbench() {
  const [settings, setSettings] = useState<DisplaySettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [site, setSite] = useState<SiteId>("grok");
  const [fixtureId, setFixtureId] = useState("sample");
  const [draft, setDraft] = useState(() => fixtureById("paste").text);
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [active, setActive] = useState(0);
  const [matchLabel, setMatchLabel] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  activeRef.current = active;

  const fixture = fixtureById(fixtureId);
  const text = fixtureId === "paste" ? draft : fixture.text;
  const parsed = useMemo(
    () => parseOcsMessage(text, { normalizeLegacy: settings.normalizeLegacy }),
    [text, settings.normalizeLegacy],
  );
  const siteOn = settings.enabled && settings.sites[site];
  const visibleCount = parsed.sections.filter((section) => section.known || settings.showUnknown).length;

  useEffect(() => {
    setSettings(loadSettings());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSettings(settings);
  }, [settings, hydrated]);

  useEffect(() => {
    setCollapsed(
      settings.collapseByDefault ? new Set(parsed.sections.map((_, index) => index)) : new Set(),
    );
    setActive((current) => {
      const first = parsed.sections.findIndex((section) => section.known || settings.showUnknown);
      if (first < 0) return 0;
      if (current >= parsed.sections.length) return first;
      return current;
    });
  }, [parsed, settings.collapseByDefault, settings.showUnknown]);

  useEffect(() => {
    const root = stageRef.current;
    if (!root) return;
    const adapter = adapterById(site);
    const hits = findMessageRoots(root, adapter);
    if (!settings.sites[site]) {
      setMatchLabel(`${adapter.label} · adapter idle · site off`);
      return;
    }
    if (!settings.enabled) {
      setMatchLabel(`${adapter.label} · display off`);
      return;
    }
    if (hits.length === 0) {
      setMatchLabel(`${adapter.label} · no Space marker in view`);
      return;
    }
    setMatchLabel(`${adapter.label} · ${hits.length} message${hits.length === 1 ? "" : "s"} · ${hits[0].selector}`);
  }, [site, text, settings.enabled, settings.sites, settings.normalizeLegacy, fixtureId, siteOn]);

  useEffect(() => {
    const node = document.getElementById(`ocs-sec-${active}`);
    node?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("textarea, input, select, [contenteditable='true']")) {
        return;
      }
      if (event.metaKey || event.ctrlKey) return;
      const sections = parsed.sections;
      if ((event.code === "KeyJ" || event.code === "KeyK") && !event.shiftKey) {
        event.preventDefault();
        const dir = event.code === "KeyJ" ? 1 : -1;
        setActive((current) => nextVisible(sections, current, dir, settings.showUnknown));
        return;
      }
      if (event.code === "KeyO" && event.altKey) {
        event.preventDefault();
        setSettings((current) => ({ ...current, outlineOpen: !current.outlineOpen }));
        return;
      }
      if (event.altKey && (event.code === "BracketLeft" || event.code === "BracketRight")) {
        event.preventDefault();
        const index = activeRef.current;
        setCollapsed((current) => {
          const next = new Set(current);
          if (event.code === "BracketLeft") next.add(index);
          else next.delete(index);
          return next;
        });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [parsed.sections, settings.showUnknown]);

  function patch(partial: Partial<DisplaySettings>) {
    setSettings((current) => ({ ...current, ...partial }));
  }

  function toggleSite(id: SiteId) {
    setSettings((current) => ({
      ...current,
      sites: { ...current.sites, [id]: !current.sites[id] },
    }));
  }

  function toggleSection(index: number) {
    setActive(index);
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  const status = [
    `Canon ${CANON_VERSION}`,
    `${parsed.sections.filter((section) => section.known).length} known`,
    parsed.sections.some((section) => !section.known) ? `${parsed.sections.filter((section) => !section.known).length} unknown` : "",
    parsed.legacyIgnored ? `${parsed.legacyIgnored} legacy ignored` : "",
    parsed.legacyNormalized ? `${parsed.legacyNormalized} legacy rewritten` : "",
    parsed.malformed ? `${parsed.malformed} malformed` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="ocs-app mx-auto min-h-screen max-w-6xl px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-lg border border-border bg-surface font-mono text-xl text-accent">
            ⫻
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">OCS Display</h1>
            <p className="text-sm text-muted">Space-format sections, readable.</p>
          </div>
        </div>
        <p className="font-mono text-xs text-muted">0.2.0 · phase 2</p>
      </header>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {ADAPTERS.map((adapter) => {
          const on = site === adapter.id;
          return (
            <button
              key={adapter.id}
              type="button"
              aria-pressed={on}
              onClick={() => setSite(adapter.id)}
              className={
                "min-h-11 shrink-0 rounded-lg border px-3 text-sm " +
                (on ? "border-accent bg-surface text-fg" : "border-border bg-bg text-muted")
              }
            >
              {adapter.label}
              {!settings.sites[adapter.id] ? <span className="ml-2 text-xs">off</span> : null}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0 rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
            {FIXTURES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={fixtureId === item.id}
                onClick={() => setFixtureId(item.id)}
                className={
                  "min-h-11 rounded-md px-3 text-sm " +
                  (fixtureId === item.id ? "bg-surface-2 text-fg" : "text-muted")
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          {fixtureId === "paste" ? (
            <label className="block border-b border-border px-3 py-3">
              <span className="mb-2 block text-xs uppercase tracking-wide text-muted">Message</span>
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                spellCheck={false}
                className="min-h-36 w-full resize-y rounded-lg border border-border bg-bg p-3 font-mono text-sm leading-relaxed text-fg outline-none"
              />
            </label>
          ) : null}

          <div ref={stageRef} className="flex flex-col gap-3 px-3 py-4 sm:px-4">
            <div className="flex justify-end">
              <p className="max-w-[85%] rounded-lg bg-surface-2 px-3 py-2 text-sm leading-relaxed">{fixture.prompt}</p>
            </div>
            <div
              {...probeAttributes(site)}
              className="min-w-0 rounded-lg border border-border bg-bg px-3 py-3 sm:px-4"
            >
              <p className="mb-3 font-mono text-xs text-muted">{matchLabel}</p>
              {siteOn ? (
                <Reader
                  preamble={parsed.preamble}
                  sections={parsed.sections}
                  collapsed={collapsed}
                  active={active}
                  onToggle={toggleSection}
                  onActivate={setActive}
                />
              ) : (
                <>
                  <p className="mb-3 text-sm text-muted">
                    Display is off{settings.sites[site] ? "" : ` for ${adapterById(site).label}`}. The message stays plain text.
                  </p>
                  <pre className="font-mono text-sm leading-relaxed whitespace-pre-wrap">{text}</pre>
                </>
              )}
            </div>
          </div>
          <p className="border-t border-border px-4 py-3 font-mono text-xs text-muted">{status}</p>
        </section>

        <aside className="grid gap-4">
          {settings.outlineOpen ? (
            <section className="rounded-xl border border-border bg-surface p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">Outline</h2>
                <span className="font-mono text-xs text-muted">{visibleCount}</span>
              </div>
              {siteOn && visibleCount > 0 ? (
                <ul className="grid gap-1">
                  {parsed.sections.map((section, index) => {
                    if (!section.known && !settings.showUnknown) return null;
                    const label = sectionLabel(section);
                    return (
                      <li key={`${section.lineStart}-${label}`}>
                        <button
                          type="button"
                          data-ocs-type={section.type}
                          data-known={section.known ? "true" : "false"}
                          data-active={index === active ? "true" : "false"}
                          onClick={() => {
                            setActive(index);
                            document.getElementById(`ocs-sec-${index}`)?.scrollIntoView({
                              block: "nearest",
                              behavior: "smooth",
                            });
                          }}
                          className="ocs-outline-item flex min-h-11 w-full items-center rounded-md px-2 text-left font-mono text-xs data-[active=true]:bg-surface-2"
                        >
                          <span className="truncate">{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted">{siteOn ? "No known sections in this message." : "Outline is idle while display is off."}</p>
              )}
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  className="min-h-11 flex-1 rounded-md border border-border text-xs text-muted"
                  onClick={() => setCollapsed(new Set(parsed.sections.map((_, index) => index)))}
                >
                  Fold all
                </button>
                <button
                  type="button"
                  className="min-h-11 flex-1 rounded-md border border-border text-xs text-muted"
                  onClick={() => setCollapsed(new Set())}
                >
                  Open all
                </button>
              </div>
            </section>
          ) : (
            <button
              type="button"
              className="min-h-11 rounded-xl border border-border bg-surface text-sm"
              onClick={() => patch({ outlineOpen: true })}
            >
              Show outline
            </button>
          )}

          <section className="rounded-xl border border-border bg-surface px-3 py-1">
            <h2 className="pt-3 text-sm font-semibold">Settings</h2>
            <Toggle
              label="Highlight"
              hint="Master switch, same as the extension popup."
              checked={settings.enabled}
              onChange={(value) => patch({ enabled: value })}
            />
            <Toggle
              label="Outline"
              hint="Alt+O"
              checked={settings.outlineOpen}
              onChange={(value) => patch({ outlineOpen: value })}
            />
            <Toggle
              label="Fold by default"
              hint="New messages start collapsed."
              checked={settings.collapseByDefault}
              onChange={(value) => patch({ collapseByDefault: value })}
            />
            <Toggle
              label="Normalise legacy sigils"
              hint="Rewrite a line-start × or ⨻ into ⫻."
              checked={settings.normalizeLegacy}
              onChange={(value) => patch({ normalizeLegacy: value })}
            />
            <Toggle
              label="Unknown types in outline"
              hint="Still dimmed in the message."
              checked={settings.showUnknown}
              onChange={(value) => patch({ showUnknown: value })}
            />
            <div className="py-3">
              <p className="mb-2 text-sm">Sites</p>
              <div className="flex flex-wrap gap-2">
                {ADAPTERS.map((adapter) => {
                  const on = settings.sites[adapter.id];
                  return (
                    <button
                      key={adapter.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleSite(adapter.id)}
                      className={
                        "min-h-11 rounded-md border px-3 text-sm " +
                        (on ? "border-accent text-fg" : "border-border text-muted")
                      }
                    >
                      {adapter.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </aside>
      </div>

      <p className="mt-4 text-sm text-muted">
        Alt+J / Alt+K move · Alt+[ folds · Alt+] opens · Alt+O outline. Reload the OCS/Display extension, then refresh the chat.
      </p>
    </main>
  );
}

function Reader({
  preamble,
  sections,
  collapsed,
  active,
  onToggle,
  onActivate,
}: {
  preamble: string;
  sections: OcsSection[];
  collapsed: Set<number>;
  active: number;
  onToggle: (index: number) => void;
  onActivate: (index: number) => void;
}) {
  return (
    <div className="grid gap-2">
      {preamble ? (
        <p className="font-mono text-sm leading-relaxed whitespace-pre-wrap text-muted">{preamble}</p>
      ) : null}
      {sections.length === 0 ? <p className="text-sm text-muted">No sections. A header has to start the line with ⫻.</p> : null}
      {sections.map((section, index) => {
        const folded = collapsed.has(index);
        const label = sectionLabel(section);
        return (
          <div
            key={`${section.lineStart}-${label}`}
            id={`ocs-sec-${index}`}
            data-ocs-type={section.type}
            data-known={section.known ? "true" : "false"}
            data-active={index === active ? "true" : "false"}
            className="ocs-sec"
          >
            <button
              type="button"
              aria-expanded={!folded}
              onClick={() => {
                onActivate(index);
                onToggle(index);
              }}
              className="flex min-h-11 w-full items-center gap-2 px-3 text-left font-mono text-sm"
            >
              {folded ? (
                <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
              )}
              <span className="text-accent" aria-hidden="true">
                ⫻
              </span>
              <span className="min-w-0 truncate">
                <span className="font-semibold">{section.type}</span>
                {section.scope ? <span className="text-muted">/{section.scope}</span> : null}
                {section.value ? <span>:{section.value}</span> : null}
              </span>
              {!section.known ? <span className="ml-auto shrink-0 text-xs text-muted">unknown</span> : null}
            </button>
            {folded ? null : section.body ? (
              <div className="px-3 pb-3 font-mono text-sm leading-relaxed whitespace-pre-wrap">{section.body}</div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3 border-b border-border py-2 last:border-b-0">
      <span>
        <span className="block text-sm">{label}</span>
        {hint ? <span className="block text-xs text-muted">{hint}</span> : null}
      </span>
      <Switch.Root
        checked={checked}
        onCheckedChange={onChange}
        className="relative h-6 w-11 shrink-0 rounded-full border border-border bg-surface-2 data-[state=checked]:border-accent data-[state=checked]:bg-accent"
      >
        <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-5 data-[state=checked]:bg-accent-fg" />
      </Switch.Root>
    </label>
  );
}
