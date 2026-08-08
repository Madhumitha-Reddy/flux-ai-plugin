import { definePlugin } from "@flux/plugin-sdk";

export default definePlugin({
  async activate(context) {
    const commandId = context.manifest.id + ".refresh";

    console.info(
      "[" + context.manifest.id + "] activated — AI features coming soon"
    );

    context.on("command:" + commandId, () => {
      console.info(
        "[" + context.manifest.id + "] refresh command invoked (placeholder)"
      );
    });

    // Message bridge for iframe
    const messageListener = async (e: MessageEvent) => {
      if (e.data?.type === "fetch_chat") {
        console.log("[FluxAI main] Received fetch_chat IPC message, messageId:", e.data.messageId);
        try {
          console.log("[FluxAI main] Invoking network.fetch to http://localhost:3000/chat");
          const response = await context.capabilities.invoke("network.fetch", {
            url: "http://localhost:3000/chat",
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(e.data.payload)
          });

          console.log("[FluxAI main] network.fetch response received");
          const data = JSON.parse(response.body);
          
          if (e.source && e.source.postMessage) {
             (e.source as Window).postMessage({
               type: "fetch_chat_response",
               messageId: e.data.messageId,
               payload: data
             }, "*");
             console.log("[FluxAI main] Sent fetch_chat_response back to view");
          }
        } catch (err: any) {
          console.error("[FluxAI main] network.fetch failed:", err.message);
          if (e.source && e.source.postMessage) {
             (e.source as Window).postMessage({
               type: "fetch_chat_response",
               messageId: e.data.messageId,
               payload: { error: err.message || "Network fetch failed" }
             }, "*");
          }
        }
      }
    };

    window.addEventListener("message", messageListener);
  },
});
