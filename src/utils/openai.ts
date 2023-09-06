import OpenAI from "openai";

export const openai = new OpenAI();

export const systemPrompt = {
  BRIEF: "Respond briefly (up to 2 sentences).",
  DYSLEXIA: "I am a person with dyslexia.",
  DISTRACTIBILITY: "I am a person with clinical distractibility.",
};