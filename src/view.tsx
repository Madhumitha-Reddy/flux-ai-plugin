import * as React from "react";
import { createRoot } from "react-dom/client";
import { 
  Plus, ChevronDown, Settings, MoreHorizontal, Maximize, X, PanelRight,
  RefreshCw, Search, Filter, MessageSquare, Mic, CornerDownLeft, 
  Monitor, ShieldCheck, RadioTower, Sparkles, Code, ArrowUp, Check
} from "lucide-react";

export type Message = {
  role: "user" | "assistant" | "system";
  content: string;
};

function FluxAIPanel() {
  const [activeTab, setActiveTab] = React.useState("CHAT");
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isNewChat, setIsNewChat] = React.useState(false);

  const handleClose = () => {
    if (window !== window.parent) {
      window.parent.postMessage({ type: 'close_plugin_view' }, '*');
    }
  };

  const handleSendMessage = async (msg: string) => {
    const newUserMessage: Message = { role: "user", content: msg };
    const newMessages = [...messages, newUserMessage];
    setMessages(newMessages);
    setIsLoading(true);
    setIsNewChat(false);

    const payload = { message: msg, history: messages };

    try {
      console.log("[FluxAI] sendMessage called with:", msg);
      let data: any = null;

      // Strategy 1: Try direct fetch first
      try {
        console.log("[FluxAI] Trying direct fetch to http://localhost:3000/chat");
        const response = await fetch("http://localhost:3000/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        data = await response.json();
        console.log("[FluxAI] Direct fetch succeeded:", data);
      } catch (fetchErr: any) {
        console.warn("[FluxAI] Direct fetch failed, falling back to IPC bridge:", fetchErr.message);

        // Strategy 2: Fall back to IPC bridge via main.ts postMessage
        const messageId = Math.random().toString(36).substring(7);
        const IPC_TIMEOUT_MS = 30000;

        data = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            window.removeEventListener("message", handler);
            reject(new Error("IPC bridge timeout — no response from plugin host after 30s"));
          }, IPC_TIMEOUT_MS);

          const handler = (e: MessageEvent) => {
            if (e.data?.type === "fetch_chat_response" && e.data?.messageId === messageId) {
              clearTimeout(timer);
              window.removeEventListener("message", handler);
              resolve(e.data.payload);
            }
          };
          window.addEventListener("message", handler);

          window.parent.postMessage({
            type: "fetch_chat",
            messageId,
            payload,
          }, "*");
          console.log("[FluxAI] IPC bridge message sent, waiting for response...");
        });
        console.log("[FluxAI] IPC bridge response received:", data);
      }

      // Process the response (from either path)
      if (data && data.reply) {
        setMessages([...newMessages, { role: "assistant", content: data.reply }]);
      } else if (data && data.error) {
        console.error("[FluxAI] Backend error:", data.error);
        setMessages([...newMessages, { role: "assistant", content: `Error: ${data.error}` }]);
      } else {
        setMessages([...newMessages, { role: "assistant", content: "Error: Received empty response from backend." }]);
      }
    } catch (error: any) {
      console.error("[FluxAI] Request failed:", error);
      setMessages([...newMessages, { role: "assistant", content: `Error: ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-background text-foreground font-sans text-sm">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-border flex-shrink-0">
        <div className="flex items-center gap-6">
          <button 
            className={`text-[10px] font-semibold tracking-wider pb-1 border-b-2 ${activeTab === "CHAT" ? "text-foreground border-foreground" : "text-muted-foreground border-transparent hover:text-foreground"}`}
            onClick={() => setActiveTab("CHAT")}
          >
            CHAT
          </button>
          <button className="flex items-center gap-1.5 px-2 h-7 rounded-md hover:bg-white/5 transition-all text-foreground text-xs font-medium mb-1">
            <Sparkles className="size-3.5 text-orange-400" />
            Auto
            <ChevronDown className="size-3 text-muted-foreground" />
          </button>
        </div>
        <div className="flex items-center gap-3 text-muted-foreground">
          <div 
            className="flex items-center gap-1 cursor-pointer hover:text-foreground" 
            onClick={() => {
              setMessages([]);
              setIsNewChat(true);
            }}
            title="New Chat"
          >
            <Plus className="size-4" />
          </div>
          <Settings className="size-4 cursor-pointer hover:text-foreground" />
          <MoreHorizontal className="size-4 cursor-pointer hover:text-foreground" />
          <X className="size-4 cursor-pointer hover:text-foreground" onClick={handleClose} />
        </div>
      </header>

      {/* Main Content Area (Single Column) */}
      <main className="flex-1 flex flex-col relative min-w-0 overflow-hidden bg-background">
        {messages.length === 0 && isNewChat ? (
          <div className="flex-1 flex flex-col justify-center w-full pb-12">
            <div className="w-full max-w-4xl mx-auto px-4 pb-3">
              <h2 className="text-[20px] font-semibold text-foreground tracking-tight">flux-ai-plugin</h2>
            </div>
            <ChatComposer onSend={handleSendMessage} disabled={isLoading} />
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
              {messages.length === 0 ? (
                <>
                  {/* Sessions Header */}
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-[11px] font-bold tracking-widest text-foreground">SESSIONS</h2>
                    <div className="flex items-center gap-3 text-muted-foreground"></div>
                  </div>
                  
                  {/* Sessions List */}
                  <div className="space-y-1">
                    <div className="group flex flex-col py-1.5 cursor-pointer">
                      <div className="flex items-start gap-2">
                        <div className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground group-hover:bg-foreground flex-shrink-0"></div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm text-foreground font-medium">About section for OSS</span>
                          <span className="text-xs text-muted-foreground">1 wk ago</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="group flex flex-col py-1.5 cursor-pointer">
                      <div className="flex items-start gap-2">
                        <div className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground group-hover:bg-foreground flex-shrink-0"></div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm text-foreground font-medium">Opentype.js export issue</span>
                          <span className="text-xs text-muted-foreground">2 wks ago</span>
                        </div>
                      </div>
                    </div>

                    <div className="group flex flex-col py-1.5 cursor-pointer">
                      <div className="flex items-start gap-2">
                        <div className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground group-hover:bg-foreground flex-shrink-0"></div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm text-foreground font-medium">Port old Next.js app to new</span>
                          <span className="text-xs text-muted-foreground">1 mo ago</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-6 pb-6">
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl ${
                        msg.role === "user" 
                          ? "bg-foreground text-background rounded-br-sm" 
                          : "bg-muted/30 text-foreground border border-border/50 rounded-bl-sm"
                      }`}>
                        <p className="text-[14px] leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="max-w-[85%] px-4 py-3 rounded-2xl bg-muted/30 text-muted-foreground border border-border/50 rounded-bl-sm flex items-center gap-1.5">
                        <div className="size-1.5 rounded-full bg-muted-foreground/50 animate-pulse"></div>
                        <div className="size-1.5 rounded-full bg-muted-foreground/50 animate-pulse delay-75"></div>
                        <div className="size-1.5 rounded-full bg-muted-foreground/50 animate-pulse delay-150"></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Bottom Composer */}
            <ChatComposer onSend={handleSendMessage} disabled={isLoading} />
          </>
        )}
      </main>

    </div>
  );
}

function ChatComposer({ onSend, disabled }: { onSend: (msg: string) => void; disabled?: boolean }) {
  const [value, setValue] = React.useState("");
  const [composerMode, setComposerMode] = React.useState("Ask");
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${e.target.scrollHeight}px`;
  };

  const handleSend = () => {
    if (value.trim() && !disabled) {
      onSend(value);
      setValue("");
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="px-4 pb-4 flex-shrink-0 w-full max-w-4xl mx-auto">
      <div 
        className="flex flex-col bg-muted/20 rounded-[28px] border border-border/60 focus-within:border-border focus-within:ring-1 focus-within:ring-border/50 transition-all duration-[180ms] shadow-sm min-h-[90px]"
      >
        <div className="flex-1 px-5 pt-5 pb-1">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Plan, Ask, Automate / @ for context"
            className="w-full bg-transparent resize-none outline-none text-[15px] text-foreground placeholder:text-muted-foreground/60 min-h-[28px] max-h-[400px] overflow-y-auto"
            rows={1}
          />
        </div>
        
        <div className="flex items-center justify-between px-3 pb-3 pt-1">
          <div className="flex items-center gap-2">
            <button className="group flex items-center h-8 rounded-full px-2 border border-white/10 bg-white/5 backdrop-blur-sm shadow-sm hover:bg-white/10 active:scale-95 transition-all duration-300 ease-out text-foreground">
              <Plus className="size-4 flex-shrink-0" />
              <div className="grid transition-all duration-300 grid-cols-[0fr] group-hover:grid-cols-[1fr]">
                <div className="overflow-hidden min-w-0 flex items-center">
                  <span className="whitespace-nowrap pl-1.5 text-xs font-medium text-foreground">Add files</span>
                </div>
              </div>
            </button>
            <div className="relative group/dropdown">
              <button className="flex items-center gap-1.5 px-3 h-8 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm shadow-sm hover:bg-white/10 transition-all duration-[180ms] text-foreground text-xs font-medium">
                {composerMode}
                <ChevronDown className="size-3 text-muted-foreground" />
              </button>
              
              <div className="absolute bottom-full left-0 mb-2 w-28 py-1.5 rounded-2xl border border-white/10 bg-[#2D2D31]/80 backdrop-blur-xl shadow-xl opacity-0 invisible group-hover/dropdown:opacity-100 group-hover/dropdown:visible transition-all duration-200 origin-bottom-left flex flex-col z-50">
                {["Plan", "Ask", "Agent"].map((opt) => (
                  <button 
                    key={opt}
                    onClick={() => setComposerMode(opt)}
                    className="w-full flex items-center justify-between px-3 py-1.5 text-[13px] text-foreground hover:bg-white/10 transition-colors"
                  >
                    {opt}
                    {composerMode === opt && <Check className="size-3.5" />}
                  </button>
                ))}
              </div>
            </div>

          </div>
          
          <div className="flex items-center gap-2">
            <button className="flex items-center justify-center size-8 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm shadow-sm hover:bg-white/10 active:scale-95 transition-all duration-[180ms] text-muted-foreground hover:text-foreground">
              <Mic className="size-4" />
            </button>
            <button 
              onClick={handleSend}
              disabled={!value.trim() || disabled}
              className={`flex items-center justify-center size-8 rounded-full transition-all duration-[180ms] active:scale-95 ${
                value.trim() && !disabled
                  ? 'bg-foreground text-background hover:scale-105 shadow-sm' 
                  : 'border border-white/10 bg-white/5 backdrop-blur-sm shadow-sm text-muted-foreground cursor-not-allowed opacity-50'
              }`}
            >
              <ArrowUp className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("plugin view root is missing");
createRoot(root).render(<React.StrictMode><FluxAIPanel /></React.StrictMode>);
