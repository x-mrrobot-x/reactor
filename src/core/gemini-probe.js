import GeminiKeys from "./gemini-keys.js";
import Utils from "../lib/utils.js";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const REQUEST_TIMEOUT_MS = 30000;
const PROBE_PROMPT = "ping";
const PROBE_MAX_OUTPUT_TOKENS = 8;
const ERROR_DETAIL_MAX_LENGTH = 200;

function truncate(text) {
  const value = String(text || "").trim();
  return value.length > ERROR_DETAIL_MAX_LENGTH
    ? `${value.slice(0, ERROR_DETAIL_MAX_LENGTH)}…`
    : value;
}

async function probe(secret, model) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": secret },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: PROBE_PROMPT }] }],
        generationConfig: { maxOutputTokens: PROBE_MAX_OUTPUT_TOKENS }
      }),
      signal: controller.signal
    });
    if (response.ok) return { ok: true };

    const text = await response.text();
    const body = Utils.safeParseJSON(text);
    return {
      ok: false,
      decision: GeminiKeys.classifyFailure({
        status: response.status,
        body,
        message: body ? "" : truncate(text)
      })
    };
  } catch (error) {
    return {
      ok: false,
      decision: GeminiKeys.classifyFailure({
        failure: timedOut ? "timeout" : "network",
        message: truncate(error && error.message)
      })
    };
  } finally {
    clearTimeout(timer);
  }
}

export default { probe };
