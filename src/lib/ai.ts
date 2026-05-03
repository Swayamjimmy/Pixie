import { InferenceClient } from "@huggingface/inference";

// Initialize the Hugging Face client with your API token
const hfToken = process.env.HF_TOKEN || "";
const hf = new InferenceClient(hfToken);

export { hf };