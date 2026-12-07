export interface XRaySkillLexicon {
  matching: string[];
  discovery: string[];
}

const SKILL_ALIASES: Record<string, XRaySkillLexicon> = {
  smd: {
    matching: [
      "smd",
      "smt",
      "smd soldering",
      "smd rework",
      "smd repair",
      "smd пайка",
      "пайка smd",
      "монтаж smd",
      "ремонт smd",
      "поверхневий монтаж",
      "поверхневого монтажу",
      "surface mount",
      "surface-mount",
    ],
    discovery: [
      "SMD",
      "SMT",
      "SMD soldering",
      "surface mount",
      "пайка SMD",
    ],
  },
  pcb: {
    matching: [
      "pcb",
      "printed circuit board",
      "pcb repair",
      "pcb rework",
      "друкована плата",
      "друковані плати",
      "плата",
      "плати",
    ],
    discovery: ["PCB", "printed circuit board", "друкована плата"],
  },
  oscilloscope: {
    matching: ["oscilloscope", "осцилограф", "осцилографа"],
    discovery: ["oscilloscope", "осцилограф"],
  },
  schematic: {
    matching: [
      "schematic",
      "schematics",
      "circuit schematic",
      "electrical schematic",
      "принципова схема",
      "електрична схема",
      "схеми",
      "схема",
    ],
    discovery: ["schematic", "принципова схема"],
  },
  пайка: {
    matching: ["пайка", "паянн", "soldering", "solder", "smd", "smt"],
    discovery: ["пайка", "SMD", "SMT", "soldering"],
  },
  multimeter: {
    matching: ["multimeter", "мультиметр"],
    discovery: ["multimeter", "мультиметр"],
  },
};

const GENERIC_DISCOVERY = new Set([
  "електроніка",
  "электроника",
  "радіоелектроніка",
  "радиоэлектроника",
  "плата",
  "плати",
  "схема",
  "схеми",
  "пайка",
  "rework",
]);

function normalizeKey(value: string): string {
  return value.trim().toLocaleLowerCase("uk").replaceAll("-", " ");
}

function isGenericDiscovery(term: string): boolean {
  return GENERIC_DISCOVERY.has(normalizeKey(term));
}

export function getXRaySkillLexicon(skill: string): XRaySkillLexicon {
  const key = normalizeKey(skill);
  const preset = SKILL_ALIASES[key];
  const matching = new Set<string>([skill, ...(preset?.matching ?? [])]);
  const discovery = new Set<string>([skill, ...(preset?.discovery ?? [])]);
  return {
    matching: [...matching],
    discovery: [...discovery],
  };
}

export function getXRayDiscoveryTerms(skills: string[]): string[] {
  const terms: string[] = [];
  const seen = new Set<string>();

  for (const skill of skills) {
    for (const term of getXRaySkillLexicon(skill).discovery) {
      const key = normalizeKey(term);
      if (!key || seen.has(key) || isGenericDiscovery(term)) {
        continue;
      }
      seen.add(key);
      terms.push(term);
    }
  }

  return terms.slice(0, 8);
}
