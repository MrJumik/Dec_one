# 04 — Design System

## Overview

December One uses the **shadcn/ui** component library with the **base-nova** style variant, built on TailwindCSS 4 with CSS custom properties for theming. The design system prioritizes clarity, professional aesthetics, and consistency across all recruiting workflows.

## Design Principles

1. **Clarity over decoration** — every element serves a functional purpose
2. **Consistent density** — uniform spacing and sizing across all views
3. **Professional tone** — neutral palette with purposeful color accents
4. **Accessible by default** — WCAG 2.1 AA compliance via shadcn/Radix primitives
5. **Desktop-first** — optimized for recruiter desktop workflows, responsive for mobile

## Color System

Colors are defined as CSS custom properties using the OKLCH color space in `src/app/globals.css`. Always reference colors through Tailwind semantic tokens.

### Light Theme (Default)

| Token | Value | Usage |
|-------|-------|-------|
| `--background` | `oklch(1 0 0)` | Page background (white) |
| `--foreground` | `oklch(0.145 0 0)` | Primary text (near-black) |
| `--card` | `oklch(1 0 0)` | Card surfaces |
| `--card-foreground` | `oklch(0.145 0 0)` | Card text |
| `--primary` | `oklch(0.205 0 0)` | Primary actions, active states |
| `--primary-foreground` | `oklch(0.985 0 0)` | Text on primary backgrounds |
| `--secondary` | `oklch(0.97 0 0)` | Secondary surfaces |
| `--secondary-foreground` | `oklch(0.205 0 0)` | Text on secondary |
| `--muted` | `oklch(0.97 0 0)` | Subtle backgrounds |
| `--muted-foreground` | `oklch(0.556 0 0)` | Secondary/helper text |
| `--accent` | `oklch(0.97 0 0)` | Hover states, highlights |
| `--accent-foreground` | `oklch(0.205 0 0)` | Text on accent |
| `--destructive` | `oklch(0.577 0.245 27.325)` | Errors, delete actions |
| `--border` | `oklch(0.922 0 0)` | Borders, dividers |
| `--input` | `oklch(0.922 0 0)` | Input borders |
| `--ring` | `oklch(0.708 0 0)` | Focus rings |

### Dark Theme

Activated via `.dark` class on `<html>`. All tokens have dark variants defined in `globals.css`. Key differences:
- Background becomes near-black (`oklch(0.145 0 0)`)
- Primary inverts to light (`oklch(0.922 0 0)`)
- Sidebar primary uses blue accent (`oklch(0.488 0.243 264.376)`)
- Borders use transparency (`oklch(1 0 0 / 10%)`)

### Sidebar Tokens

| Token | Light | Usage |
|-------|-------|-------|
| `--sidebar` | Light gray | Sidebar background |
| `--sidebar-foreground` | Near-black | Nav item text |
| `--sidebar-primary` | Near-black | Active nav item |
| `--sidebar-accent` | Light gray | Hover state |
| `--sidebar-border` | Light border | Sidebar divider |

### Chart Colors

Five chart tokens (`--chart-1` through `--chart-5`) for data visualization. Grayscale progression in light mode for professional charts.

### Pipeline Status Colors

Custom badge variants for candidate pipeline stages:

| Stage | Background | Text | Tailwind Classes |
|-------|-----------|------|-----------------|
| New | Secondary | Secondary foreground | `variant="secondary"` |
| Screening | Outline | Foreground | `variant="outline"` |
| Phone Screen | Blue tint | Blue dark | Custom variant |
| Technical | Purple tint | Purple dark | Custom variant |
| Onsite | Amber tint | Amber dark | Custom variant |
| Offer | Green tint | Green dark | Custom variant |
| Hired | Green solid | White | Custom variant |
| Rejected | Destructive | White | `variant="destructive"` |
| On Hold | Muted | Muted foreground | Custom variant |

Define these as Badge component variants in a shared `status-badge.tsx`.

## Typography

### Font Families

| Role | Font | CSS Variable | Tailwind Class |
|------|------|-------------|----------------|
| Body | Geist Sans | `--font-geist-sans` | `font-sans` |
| Headings | Geist Sans | `--font-sans` | `font-sans` |
| Monospace | Geist Mono | `--font-geist-mono` | `font-mono` |

Loaded via `next/font/google` in root layout.

### Type Scale

| Name | Size | Weight | Line Height | Tailwind | Usage |
|------|------|--------|-------------|----------|-------|
| Display | 30px | 600 | 1.2 | `text-3xl font-semibold` | Marketing (unused in app) |
| H1 | 24px | 600 | 1.3 | `text-2xl font-semibold tracking-tight` | Page titles |
| H2 | 18px | 500 | 1.4 | `text-lg font-medium` | Section headings |
| H3 | 16px | 500 | 1.4 | `text-base font-medium` | Card titles |
| Body | 14px | 400 | 1.5 | `text-sm` | Default body text |
| Small | 12px | 400 | 1.5 | `text-xs` | Table headers, timestamps |
| Label | 14px | 500 | 1.4 | `text-sm font-medium` | Form labels |

## Spacing

Follow Tailwind's default 4px base spacing scale:

| Token | Value | Common Usage |
|-------|-------|-------------|
| `1` | 4px | Icon gaps |
| `2` | 8px | Inline spacing, button padding |
| `3` | 12px | Compact padding |
| `4` | 16px | Card padding, form field gaps |
| `6` | 24px | Section gaps, page padding |
| `8` | 32px | Large section separation |

### Layout Spacing Rules

- Page content padding: `p-6`
- Card internal padding: `p-4` (compact) or `p-6` (standard)
- Gap between sections: `space-y-6`
- Gap between form fields: `space-y-4`
- Gap between inline elements: `gap-2`
- Sidebar width: `w-64` (256px)
- Sidebar collapsed: `w-16` (64px)

## Border Radius

Base radius: `--radius: 0.625rem` (10px)

| Token | Calculation | Value | Usage |
|-------|------------|-------|-------|
| `--radius-sm` | `radius * 0.6` | 6px | Small elements, badges |
| `--radius-md` | `radius * 0.8` | 8px | Inputs, buttons |
| `--radius-lg` | `radius` | 10px | Cards, dialogs |
| `--radius-xl` | `radius * 1.4` | 14px | Large cards |
| `--radius-2xl` | `radius * 1.8` | 18px | Modals |

Use Tailwind classes: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl`.

## Shadows

Use Tailwind defaults sparingly:
- Cards: no shadow (border-only design), or `shadow-sm` for elevated panels
- Dropdowns/popovers: `shadow-md` (built into shadcn components)
- Dialogs: `shadow-lg` (built into shadcn components)
- No heavy shadows — the design is flat with border-defined surfaces

## Component Catalog

### Installed shadcn/ui Components

| Component | File | Primary Usage |
|-----------|------|--------------|
| Avatar | `ui/avatar.tsx` | User profiles, recruiter assignment |
| Badge | `ui/badge.tsx` | Pipeline status, tags, counts |
| Button | `ui/button.tsx` | All actions |
| Card | `ui/card.tsx` | Content containers, KPI cards |
| Dialog | `ui/dialog.tsx` | Confirmations, create/edit forms |
| DropdownMenu | `ui/dropdown-menu.tsx` | Row actions, user menu |
| Input | `ui/input.tsx` | Text fields, search |
| Select | `ui/select.tsx` | Filters, stage selection |
| Sheet | `ui/sheet.tsx` | Mobile sidebar, detail panels |
| Sonner | `ui/sonner.tsx` | Toast notifications |
| Table | `ui/table.tsx` | All data tables |
| Tabs | `ui/tabs.tsx` | Profile sections, settings |
| Tooltip | `ui/tooltip.tsx` | Icon button labels, truncated text |

### Components to Add (as needed)

| Component | Usage |
|-----------|-------|
| `checkbox` | Bulk selection, filters |
| `popover` | Date pickers, quick previews |
| `calendar` | Date range selection |
| `command` | Command palette (future) |
| `scroll-area` | Long lists in panels |
| `separator` | Visual dividers |
| `skeleton` | Loading states |
| `textarea` | Notes, descriptions |
| `label` | Form labels |
| `form` | React Hook Form integration |
| `alert-dialog` | Destructive confirmations |
| `breadcrumb` | Page navigation |
| `progress` | Upload progress, pipeline completion |

Install via: `npx shadcn@latest add <component-name>`

## Button Variants

| Variant | Usage | Example |
|---------|-------|---------|
| `default` | Primary actions | "Add Candidate", "Save" |
| `destructive` | Delete, reject | "Delete Candidate" |
| `outline` | Secondary actions | "Cancel", "Export" |
| `secondary` | Tertiary actions | "Filter" |
| `ghost` | Nav items, icon buttons | Sidebar links, row actions |
| `link` | Inline text actions | "View all", "Learn more" |

### Button Sizes

| Size | Height | Usage |
|------|--------|-------|
| `default` | 36px | Standard buttons |
| `sm` | 32px | Table actions, compact UI |
| `lg` | 40px | Hero CTAs (rare in app) |
| `icon` | 36×36px | Icon-only buttons |

## Icon Usage

- **Library**: Lucide React exclusively
- **Default size**: `h-4 w-4` (16px) inline, `h-5 w-5` (20px) standalone
- **Color**: inherit from parent text color; use `text-muted-foreground` for decorative icons
- **Stroke width**: default (2px)

Common icons:

| Icon | Lucide Name | Usage |
|------|------------|-------|
| Dashboard | `LayoutDashboard` | Nav item |
| Candidates | `Users` | Nav item |
| Vacancies | `Briefcase` | Nav item |
| Statistics | `BarChart3` | Nav item |
| Integrations | `Plug` | Nav item |
| Settings | `Settings` | Nav item |
| Add | `Plus` | Create actions |
| Search | `Search` | Search inputs |
| Filter | `Filter` | Filter controls |
| Edit | `Pencil` | Edit actions |
| Delete | `Trash2` | Delete actions |
| More | `MoreHorizontal` | Row action menus |
| Chevron | `ChevronRight` | Breadcrumbs, navigation |

## Theme Switching

Dark mode via `next-themes`:

```tsx
// providers/theme-provider.tsx
<ThemeProvider attribute="class" defaultTheme="light" enableSystem>
  {children}
</ThemeProvider>
```

Toggle available in user menu settings. System preference respected by default.

## Responsive Design Tokens

| Breakpoint | Tailwind | Target |
|-----------|----------|--------|
| Default | — | Mobile (< 768px) |
| `md` | 768px | Tablet |
| `lg` | 1024px | Desktop (primary) |
| `xl` | 1280px | Wide desktop |
| `2xl` | 1536px | Ultra-wide |

## Related Documents

- UI/UX Guidelines: [10_UI_UX_Guidelines.md](./10_UI_UX_Guidelines.md)
- Component Architecture: [06_Component_Architecture.md](./06_Component_Architecture.md)
- UI Rules: [.cursor/rules/ui-rules.md](../.cursor/rules/ui-rules.md)
