import { Message } from "ai";
import { ChatCompletionRequestMessageRoleEnum } from "openai-edge";
import { RoleType } from "prisma/generated/zod";

export function PrismaRoleSchema(
  role: ChatCompletionRequestMessageRoleEnum
): RoleType {
  const roleString = role.toUpperCase();
  return roleString as RoleType;
}

export function MessageRole(role: RoleType): Message["role"] {
  return role.toLowerCase() as Message["role"];
}