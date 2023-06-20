import { Message } from "ai";
import {
  ChatCompletionRequestMessageRoleEnum,
  Configuration,
  OpenAIApi,
} from "openai-edge";
import { RoleType } from "prisma/generated/zod";

// Create an OpenAI API client (that's edge friendly!)
const config = new Configuration({
  apiKey: process.env.OPENAI_API_KEY,
});
export const openai = new OpenAIApi(config);

export const systemPrompt = {
  BRIEF: "Respond briefly (up to 2 sentences).",
  DYSLEXIA: "I am a person with dyslexia.",
  DISTRACTIBILITY: "I am a person with clinical distractibility.",
};

export function PrismaRoleSchema(
  role: ChatCompletionRequestMessageRoleEnum
): RoleType {
  const roleString = role.toUpperCase();
  return roleString as RoleType;
}

export function MessageRole(role: RoleType): Message["role"] {
  return role.toLowerCase() as Message["role"];
}
