import { formatDistanceToNow } from "date-fns";
import { enUS, uk } from "date-fns/locale";

function formatNotificationTime(timestamp: number, locale = "uk"): string {
  return formatDistanceToNow(timestamp, {
    addSuffix: true,
    locale: locale === "uk" ? uk : enUS,
  });
}

export { formatNotificationTime };
