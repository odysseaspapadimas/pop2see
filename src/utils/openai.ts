import {
  ChatCompletionRequestMessageRoleEnum,
  Configuration,
  OpenAIApi,
} from "openai";
import { RoleType } from "prisma/generated/zod";
const configuration = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
export const openai = new OpenAIApi(configuration);

export const systemPrompt = {
  BRIEF: "Respond briefly (up to 2 sentences).",
  DYSLEXIA: "I am a person with dyslexia.",
  DISTRACTIBILITY: "I am a person with clinical distractibility.",
}

export function PrismaRoleSchema(role: ChatCompletionRequestMessageRoleEnum): RoleType {
  const roleString = role.toUpperCase();
  return roleString as RoleType;
}

export enum ChatGPTMessageRole {
  USER = "user",
  SYSTEM = "system",
  ASSISTANT = "assistant",
}

export interface ChatGPTMessage {
  role: ChatGPTMessageRole;
  content: string;
}

export interface OpenAIStreamPayload {
  model: string;
  messages: ChatGPTMessage[];
  temperature: number;
  top_p: number;
  frequency_penalty: number;
  presence_penalty: number;
  max_tokens: number;
  stream: boolean;
  n: number;
}
