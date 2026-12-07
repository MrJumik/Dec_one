import { XRAY_MODE_COPY } from "@/features/xray/utils/modes";
import {
  XRAY_SOURCE_LABELS,
  type XRaySourceId,
} from "@/features/xray/utils/sources";
import type { XRaySearchMode } from "@/features/xray/utils/modes";

export function formatXRayDuration(durationMs: number): string {
  if (durationMs < 1000) {
    return `${durationMs} мс`;
  }
  return `${(durationMs / 1000).toFixed(1)} с`;
}

export function formatXRayHistoryTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const dayAndMonth = date.toLocaleDateString("uk-UA", {
    day: "numeric",
    month: "long",
  });
  const time = date.toLocaleTimeString("uk-UA", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return `${dayAndMonth}, ${time}`;
}

function pluralizeSkills(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return "навичка";
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return "навички";
  }
  return "навичок";
}

export function formatXRayLocationsLine(
  locations: string[],
  skillCount: number
): string {
  const locationText = locations.length > 0 ? locations.join(", ") : "Без міста";
  return `${locationText} · ${skillCount} ${pluralizeSkills(skillCount)}`;
}

export function formatXRaySourceLine(sources: XRaySourceId[]): string {
  return sources.map((id) => XRAY_SOURCE_LABELS[id] ?? id).join(" · ");
}

export function formatXRayModeLabel(mode: XRaySearchMode): string {
  return XRAY_MODE_COPY[mode].historyLabel;
}
