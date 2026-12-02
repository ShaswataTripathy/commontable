// Extra AI providers for the settings panel. Runs before the assistant boots, so the
// runtime's own provider list (same module instance) includes them. The runtime is not edited.
import { API_KEY_PROVIDERS } from "../runtime/ui.js";

// Make Gemini easy to find: the runtime calls it "Google AI Studio".
const google = API_KEY_PROVIDERS.find((p) => p.name === "Google AI Studio");
if (google) google.name = "Google Gemini (AI Studio)";

// xAI Grok: OpenAI-compatible API that allows browser calls (CORS checked 2 Dec 2026).
if (!API_KEY_PROVIDERS.some((p) => p.router === "https://api.x.ai/v1")) {
  API_KEY_PROVIDERS.push({
    name: "xAI Grok",
    keyUrl: "https://console.x.ai/",
    router: "https://api.x.ai/v1",
    model: "grok-4.7",
    keyPrefixes: ["xai-"],
    accessNote: "Billing may be required",
  });
}
