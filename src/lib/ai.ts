import { InferenceClient } from "@huggingface/inference";
import fetch from "node-fetch";

const hfToken = process.env.HF_TOKEN || "";
const hf = new InferenceClient(hfToken, {
  fetch: fetch as unknown as typeof globalThis.fetch,
});

export { hf };