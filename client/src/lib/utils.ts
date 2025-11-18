import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getDayName(dayOfWeek: number | null | undefined): string {
  if (!dayOfWeek) return "";
  
  const dayNames: Record<number, string> = {
    1: "Måndag",
    2: "Tisdag",
    3: "Onsdag",
    4: "Torsdag",
    5: "Fredag",
    6: "Lördag",
    7: "Söndag"
  };
  
  return dayNames[dayOfWeek] || "";
}

export function getShortDayName(dayOfWeek: number | null | undefined): string {
  if (!dayOfWeek) return "";
  
  const shortDayNames: Record<number, string> = {
    1: "Mån",
    2: "Tis",
    3: "Ons",
    4: "Tor",
    5: "Fre",
    6: "Lör",
    7: "Sön"
  };
  
  return shortDayNames[dayOfWeek] || "";
}

export function normalizeTestId(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
