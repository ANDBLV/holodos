import type {
  CompressedImage,
  ConfirmedIngredient,
  RecognitionResult,
  RecipeGenerationResult,
  UserRestrictions,
} from "../schemas";

export type AIProviderId = "openai" | "google" | "anthropic" | "mock";

export interface RecognizeOptions {
  locale?: "ru";
  modelOverride?: string;
  timeoutMs?: number;
}

export interface GenerateRecipesOptions {
  mode: "ru_structured" | "baseline_llm";
  count?: 5;
  modelOverride?: string;
  timeoutMs?: number;
  repairHint?: string;
}

export interface AIProviderAdapter {
  readonly id: AIProviderId;
  isConfigured(): boolean;
  recognizeProducts(
    images: CompressedImage[],
    options?: RecognizeOptions
  ): Promise<RecognitionResult>;
  generateRecipes(
    ingredients: ConfirmedIngredient[],
    restrictions: UserRestrictions,
    options: GenerateRecipesOptions
  ): Promise<RecipeGenerationResult>;
}
