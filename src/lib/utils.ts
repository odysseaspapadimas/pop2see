import { ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import type { NextApiRequest } from "next";
import { acceptLanguage } from "next/dist/server/accept-header";
import nextI18nConfig from "../../next-i18next.config.mjs";
import { NextRequest } from "next/server";
import { getBaseUrl } from "src/utils/api";

export function currentLocale(req: NextRequest): string {
  const ref = req.headers.get("referer") as string;
  const pathMatch = ref.match(`^${getBaseUrl()}\/([^/]+)\/`);
  const locale = pathMatch && pathMatch[1];
  return locale && locale.length === 2 ? locale : "en";
}
