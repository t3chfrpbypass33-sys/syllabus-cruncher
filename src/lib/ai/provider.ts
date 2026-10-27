import { groq } from "@ai-sdk/groq";
import { mistral } from "@ai-sdk/mistral";
import { generateText, Output, type LanguageModel } from "ai";
import { z } from "zod";

export function getAiModels(): {
  primary: LanguageModel;
  fallbacks: LanguageModel[];
  hasAnyKey: boolean;
} {
  const hasGroq = Boolean(process.env.GROQ_API_KEY);
  const hasMistral = Boolean(process.env.MISTRAL_API_KEY);

  const models: LanguageModel[] = [];

  if (hasGroq) {
    const groqModel = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
    models.push(groq(groqModel));
    if (groqModel !== "llama-3.1-8b-instant") {
      models.push(groq("llama-3.1-8b-instant"));
    }
    models.push(groq("openai/gpt-oss-120b"));
  }

  if (hasMistral) {
    models.push(mistral("mistral-small-latest"));
  }

  // Si aucune clé spécifiée, on prépare les modèles par défaut
  if (models.length === 0) {
    models.push(groq("llama-3.3-70b-versatile"));
    models.push(mistral("mistral-small-latest"));
  }

  return {
    primary: models[0],
    fallbacks: models.slice(1),
    hasAnyKey: hasGroq || hasMistral,
  };
}

export async function executeAiStructured<T>(params: {
  systemPrompt: string;
  prompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
}): Promise<T> {
  const { systemPrompt, prompt, schema, temperature = 0 } = params;
  const { primary, fallbacks, hasAnyKey } = getAiModels();
  const allModels = [primary, ...fallbacks];

  let lastError: unknown;
  for (const model of allModels) {
    try {
      const { output } = await generateText({
        model,
        output: Output.object({ schema }),
        temperature,
        system: systemPrompt,
        prompt,
      });

      if (output) {
        return output as T;
      }
    } catch (err) {
      lastError = err;
      const modelId = typeof model === "object" && model && "modelId" in model ? String(model.modelId) : "modèle";
      console.warn(`[AI Engine] Échec modèle ${modelId}:`, err instanceof Error ? err.message : err);
    }
  }

  if (!hasAnyKey) {
    throw new Error("Clé API IA non configurée sur Vercel (ajoute GROQ_API_KEY ou MISTRAL_API_KEY).");
  }

  throw lastError instanceof Error ? lastError : new Error("La génération IA a échoué.");
}
