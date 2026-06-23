// Embeddings vía Hugging Face Inference API.
// MISMO modelo que el seed (Fase 2.5): 384 dim, multilingüe (ES/CA).
const HF_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2";
const HF_URL = `https://api-inference.huggingface.co/pipeline/feature-extraction/${HF_MODEL}`;

/** Devuelve el embedding (384 floats) de un texto. Lanza si falla (el llamador hace fallback). */
export async function embedText(text: string): Promise<number[]> {
  const token = Deno.env.get("HF_TOKEN");
  if (!token) throw new Error("HF_TOKEN no configurada");

  const res = await fetch(HF_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ inputs: text, options: { wait_for_model: true } }),
  });

  if (!res.ok) throw new Error(`HF error ${res.status}: ${await res.text()}`);

  const out = await res.json();
  // Para sentence-transformers la respuesta es number[] (vector ya agrupado);
  // por si algún caso devuelve number[][], tomamos la primera fila.
  const vec = Array.isArray(out?.[0]) ? out[0] : out;
  if (!Array.isArray(vec) || typeof vec[0] !== "number") {
    throw new Error("Respuesta de embedding inesperada");
  }
  return vec as number[];
}
