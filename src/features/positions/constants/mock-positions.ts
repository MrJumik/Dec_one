import type {
  Department,
  HiringManager,
} from "@/features/positions/types/position.types";
import type { Recruiter } from "@/features/positions/types/entity.types";

export const CURRENCIES = ["UAH", "USD", "EUR"] as const;

export const INITIAL_DEPARTMENTS: Department[] = [
  {
    id: "dept-1",
    name: "Інженерія",
    description: "Розробка програмного забезпечення, інфраструктура та технічні операції.",
  },
  {
    id: "dept-2",
    name: "Продукт",
    description: "Продуктова стратегія, roadmap та кросфункціональна доставка.",
  },
  {
    id: "dept-3",
    name: "Дизайн",
    description: "UX/UI дизайн, дослідження користувачів та бренд-досвід.",
  },
  {
    id: "dept-4",
    name: "Маркетинг",
    description: "Бренд, контент та маркетингові кампанії залучення.",
  },
  {
    id: "dept-5",
    name: "Продажі",
    description: "Корпоративні продажі та залучення клієнтів.",
  },
  {
    id: "dept-6",
    name: "Операції",
    description: "Бізнес-операції, аналітика та оптимізація процесів.",
  },
  {
    id: "dept-7",
    name: "Кадровий відділ",
    description: "Підбір персоналу, HR-операції та корпоративна культура.",
  },
];

export const INITIAL_RECRUITERS: Recruiter[] = [
  {
    id: "rec-1",
    fullName: "Олена Кравченко",
    email: "olena.kravchenko@december-one.ua",
    phone: "+380 67 123 4501",
    department: "Продукт",
    role: "recruiter",
  },
  {
    id: "rec-2",
    fullName: "Андрій Мельник",
    email: "andrii.melnyk@december-one.ua",
    phone: "+380 67 234 5602",
    department: "Маркетинг",
    role: "team_lead",
  },
  {
    id: "rec-3",
    fullName: "Марія Шевченко",
    email: "maria.shevchenko@december-one.ua",
    phone: "+380 63 345 6703",
    department: "Інженерія",
    role: "recruiter",
  },
  {
    id: "rec-4",
    fullName: "Ірина Бондар",
    email: "iryna.bondar@december-one.ua",
    phone: "+380 50 456 7804",
    department: "Дизайн",
    role: "recruiter",
  },
  {
    id: "rec-5",
    fullName: "Віктор Лисенко",
    email: "viktor.lysenko@december-one.ua",
    phone: "+380 93 567 8905",
    department: "Кадровий відділ",
    role: "team_lead",
  },
];

export const INITIAL_HIRING_MANAGERS: HiringManager[] = [
  {
    id: "hm-1",
    fullName: "Дмитро Коваленко",
    email: "dmytro.kovalenko@december-one.ua",
    department: "Інженерія",
  },
  {
    id: "hm-2",
    fullName: "Анна Петренко",
    email: "anna.petrenko@december-one.ua",
    department: "Продукт",
  },
  {
    id: "hm-3",
    fullName: "Максим Стефанишин",
    email: "maksym.stefanyshyn@december-one.ua",
    department: "Операції",
  },
  {
    id: "hm-4",
    fullName: "Юлія Бондар",
    email: "yuliia.bondar@december-one.ua",
    department: "Дизайн",
  },
  {
    id: "hm-5",
    fullName: "Сергій Романенко",
    email: "serhii.romanenko@december-one.ua",
    department: "Продажі",
  },
];
