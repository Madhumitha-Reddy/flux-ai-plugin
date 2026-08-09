import * as React from "react";
import { createRoot } from "react-dom/client";
import { ArrowUp, ChevronDown, Plus, Sparkles, X } from "lucide-react";
import type { CapabilityDefinitions } from "@flux/plugin-sdk";
import { invoke } from "./bridge";

type Message = { role: "user" | "assistant" | "system"; content: string };
type Provider = CapabilityDefinitions["ai.providers"]["output"][number];
const modes = ["Ask", "Plan", "Agent", "Auto"] as const;

function Chat() {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [providerId, setProviderId] = React.useState("");
  const [model, setModel] = React.useState("");
  const [mode, setMode] = React.useState<(typeof modes)[number]>("Ask");
  const [value, setValue] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    void invoke("ai.providers", {}).then((items) => {
      setProviders(items);
      const first = items.find((item) => item.available && item.models?.length) ?? items.find((item) => item.available);
      if (first) {
        setProviderId(first.id);
        setModel(first.models?.[0] ?? "");
      }
    }, (reason) => setError(reason instanceof Error ? reason.message : String(reason)));
  }, []);

  const selected = providers.find((provider) => provider.id === providerId);
  const chooseProvider = (id: string) => {
    const next = providers.find((provider) => provider.id === id);
    setProviderId(id);
    setModel(next?.models?.[0] ?? "");
  };

  const send = async () => {
    const text = value.trim();
    if (!text || busy || !providerId) return;
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setValue("");
    setBusy(true);
    setError("");
    setMessages([...next, { role: "assistant", content: "" }]);
    try {
      const started = await invoke("ai.chat", {
        provider: providerId,
        model: model || undefined,
        messages: [{ role: "system", content: `Chat mode: ${mode}` }, ...next],
        stream: true,
      });
      if (!started.streamId) throw new Error("Backend did not start chat stream");
      while (true) {
        await new Promise((resolve) => window.setTimeout(resolve, 120));
        const stream = await invoke("ai.chat", { streamId: started.streamId });
        setMessages([...next, { role: "assistant", content: stream.reply }]);
        if (stream.error) throw new Error(stream.error);
        if (stream.done) break;
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-screen min-w-0 flex-col bg-background text-foreground">
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-border px-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">Chat</span>
        <div className="flex items-center gap-0.5">
          <button aria-label="New chat" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => { setMessages([]); setError(""); }}><Plus className="size-3.5" /></button>
          <button aria-label="Close Flux AI" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => window.parent.postMessage({ type: "close_plugin_view" }, "*")}><X className="size-3.5" /></button>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {messages.length ? (
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            {messages.map((message, index) => (
              <div className={message.role === "user" ? "ml-auto max-w-[88%] rounded-xl bg-muted px-3 py-2" : "max-w-full px-1"} key={index}>
                <p className="whitespace-pre-wrap text-[13px] leading-5">{message.content}</p>
              </div>
            ))}
            {busy ? <p className="px-1 text-xs text-muted-foreground">Thinking…</p> : null}
          </div>
        ) : (
          <div className="grid h-full place-items-center text-center">
            <div><Sparkles className="mx-auto mb-2 size-5 text-muted-foreground" /><p className="text-sm font-medium">Start a conversation</p><p className="mt-1 text-xs text-muted-foreground">Uses providers available on this machine.</p></div>
          </div>
        )}
      </main>

      <div className="shrink-0 p-2">
        {error ? <p role="alert" className="mb-2 rounded-md bg-muted px-2 py-1.5 text-xs text-foreground">{error}</p> : null}
        <div className="rounded-xl border border-border bg-muted/20 p-2 focus-within:border-foreground/30">
          <textarea aria-label="Message" className="max-h-40 min-h-16 w-full resize-none bg-transparent px-1 py-1 text-[13px] leading-5 outline-none placeholder:text-muted-foreground" onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} placeholder="Ask anything…" value={value} />
          {selected?.models?.length ? <label className="relative mb-1 block min-w-0"><span className="sr-only">Model</span><select className="h-7 w-full appearance-none truncate rounded-md bg-transparent py-0 pl-2 pr-6 text-xs outline-none hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring" onChange={(event) => setModel(event.target.value)} value={model}>{selected.models.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown className="pointer-events-none absolute right-1.5 top-2 size-3 text-muted-foreground" /></label> : null}
          <div className="flex min-w-0 items-center gap-1">
            <label className="relative min-w-0">
              <span className="sr-only">Chat mode</span>
              <select className="h-7 max-w-20 appearance-none rounded-md bg-transparent py-0 pl-2 pr-6 text-xs outline-none hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring" onChange={(event) => setMode(event.target.value as typeof mode)} value={mode}>{modes.map((item) => <option key={item}>{item}</option>)}</select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-2 size-3 text-muted-foreground" />
            </label>
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Provider</span>
              <select className="h-7 w-full appearance-none truncate rounded-md bg-transparent py-0 pl-2 pr-6 text-xs outline-none hover:bg-muted focus-visible:ring-1 focus-visible:ring-ring" onChange={(event) => chooseProvider(event.target.value)} value={providerId}>
                {!providerId ? <option value="">No provider found</option> : null}
                {providers.filter((item) => item.available).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-1.5 top-2 size-3 text-muted-foreground" />
            </label>
            <button aria-label="Send message" className="ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-foreground text-background disabled:opacity-35 active:scale-[0.96]" disabled={!value.trim() || busy || !providerId} onClick={() => void send()}><ArrowUp className="size-3.5" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("plugin view root is missing");
createRoot(root).render(<Chat />);
