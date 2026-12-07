export const XRAY_SEARCH_MODES = ["candidates", "companies", "social"] as const;

export type XRaySearchMode = (typeof XRAY_SEARCH_MODES)[number];

/** Hidden modes remain supported by the server contract but are not in the UI. */
export const XRAY_VISIBLE_SEARCH_MODES: XRaySearchMode[] = ["candidates"];

export interface XRayModeCopy {
  id: XRaySearchMode;
  tabLabel: string;
  subtitle: string;
  nameLabel: string;
  namePlaceholder: string;
  skillsLabel: string;
  skillsPlaceholder: string;
  locationsLabel: string;
  locationsPlaceholder: string;
  sourcesLabel: string;
  idleHint: string;
  historyLabel: string;
}

export const XRAY_MODE_COPY: Record<XRaySearchMode, XRayModeCopy> = {
  candidates: {
    id: "candidates",
    tabLabel: "Пошук кандидатів",
    subtitle: "Пошук кандидатів через відкриті джерела",
    nameLabel: "Кого шукаємо?",
    namePlaceholder: "Test Technician",
    skillsLabel: "Критичні навички",
    skillsPlaceholder: "Введіть навичку...",
    locationsLabel: "Місто пошуку",
    locationsPlaceholder: "Введіть місто...",
    sourcesLabel: "Де шукати?",
    idleHint:
      "Вкажіть обов'язкові та додаткові навички, місто і ресурси, потім натисніть «Пошук».",
    historyLabel: "Кандидати",
  },
  companies: {
    id: "companies",
    tabLabel: "Пошук компаній",
    subtitle: "Пошук компаній та організацій через відкриті джерела",
    nameLabel: "Які компанії шукаємо?",
    namePlaceholder: "виробники електроніки",
    skillsLabel: "Ключові слова",
    skillsPlaceholder: "PCB, embedded, military tech...",
    locationsLabel: "Місто пошуку",
    locationsPlaceholder: "Введіть місто...",
    sourcesLabel: "Де шукати?",
    idleHint:
      "Опишіть компанії, додайте ключові слова або місто, оберіть джерела і натисніть «Пошук».",
    historyLabel: "Компанії",
  },
  social: {
    id: "social",
    tabLabel: "Пошук соцмереж",
    subtitle: "Пошук профілів, дописів і обговорень у відкритих соцмережах",
    nameLabel: "Що шукаємо?",
    namePlaceholder: "SMD soldering",
    skillsLabel: "Ключові слова",
    skillsPlaceholder: "Введіть ключове слово...",
    locationsLabel: "Локація",
    locationsPlaceholder: "Введіть місто...",
    sourcesLabel: "Соціальні мережі",
    idleHint:
      "Опишіть, що шукаєте, додайте ключові слова або локацію, оберіть мережі і натисніть «Пошук».",
    historyLabel: "Соцмережі",
  },
};

export function isXRaySearchMode(value: unknown): value is XRaySearchMode {
  return (
    typeof value === "string" &&
    (XRAY_SEARCH_MODES as readonly string[]).includes(value)
  );
}
