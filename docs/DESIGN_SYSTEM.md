# December One Design System

The complete UI foundation for the December One Recruitment CRM. Every component is production-ready, TypeScript-typed, accessible, dark-theme-first, and built on shadcn/ui + Base UI patterns.

---

## Design Principles

December One follows a **premium enterprise SaaS** aesthetic inspired by Linear, Attio, Stripe Dashboard, Raycast, Notion, and Vercel.

| Principle | Meaning |
|-----------|---------|
| **Clean** | No visual noise. Every element earns its place. |
| **Minimal** | Reduce chrome. Content is the interface. |
| **Premium** | Precise spacing, subtle borders, confident typography. |
| **Modern** | 16px radius, fast transitions, dark-first palette. |
| **Enterprise** | Accessible, keyboard-navigable, consistent patterns. |
| **Readable** | High contrast text, clear hierarchy, generous whitespace. |

### Visual Language

| Attribute | Value |
|-----------|-------|
| Theme | Dark by default |
| Primary | `#FF5A1F` — brand orange |
| Background | `#111111` |
| Cards / Surfaces | `#1C1C1C` |
| Borders | `#2A2A2A` |
| Hover | `#252525` (surfaces), `#333333` (borders) |
| Radius | 16px (`1rem`) |
| Spacing | 8px grid |
| Motion | 150–200ms, ease-out, opacity + transform only |

Design reference images in `/design-reference` inform layout and density — they are **inspiration only**, not pixel-perfect targets.

---

## Architecture

```
src/
├── lib/design-tokens/     → Token definitions (TypeScript)
├── lib/motion/            → Framer Motion presets
├── app/globals.css        → CSS variable mirror of tokens
├── components/ui/         → Tier 1: shadcn primitives
└── components/shared/     → Tier 2: composed design system
```

**Import pattern:**

```typescript
import { Button, Input, Checkbox } from '@/components/ui';
import { CandidateCard, SearchBar, StatusBadge } from '@/components/shared';
import { colors, spacing, zIndex } from '@/lib/design-tokens';
```

---

## Design Tokens

Tokens live in `src/lib/design-tokens/` and are mirrored as CSS custom properties in `globals.css`.

### Colors (`colors.ts`)

| Token | Hex | Usage |
|-------|-----|-------|
| `brand.primary` | `#FF5A1F` | CTAs, active nav, focus rings |
| `surface.background` | `#111111` | Page background |
| `surface.card` | `#1C1C1C` | Cards, inputs, panels |
| `surface.elevated` | `#252525` | Hover, elevated surfaces |
| `border.default` | `#2A2A2A` | All borders |
| `border.hover` | `#333333` | Hover border state |
| `text.primary` | `#FAFAFA` | Headings, body |
| `text.secondary` | `#A3A3A3` | Labels, metadata |
| `text.muted` | `#737373` | Placeholders, disabled |

**Semantic:** `success`, `warning`, `error`, `info`  
**Pipeline:** new (blue), screening (orange), interview (purple), offer/hired (green), rejected (red)  
**Risk:** low → critical  
**Roles:** admin (orange), team_lead (purple), recruiter (blue)  
**Priority:** urgent, high, medium, low, none

### Typography (`typography.ts`)

| Style | Classes | Usage |
|-------|---------|-------|
| Display | `text-3xl font-semibold tracking-tight` | Rare hero text |
| H1 | `text-2xl font-semibold tracking-tight` | Page titles |
| H2 | `text-lg font-medium` | Section headings |
| H3 | `text-base font-medium` | Card titles |
| Body | `text-sm` | Default content |
| Small | `text-xs` | Timestamps, table headers |
| Label | `text-xs font-medium uppercase tracking-wide text-muted-foreground` | Form labels |

Fonts: **Geist Sans** (UI), **Geist Mono** (code/data).

### Spacing (`spacing.ts`)

8px base grid:

| Token | px | Tailwind | Usage |
|-------|-----|----------|-------|
| xs | 4 | `1` | Icon gaps |
| sm | 8 | `2` | Inline spacing |
| md | 12 | `3` | Compact padding |
| lg | 16 | `4` | Card padding |
| xl | 24 | `6` | Section gaps |
| 2xl | 32 | `8` | Large separation |

### Radius (`radius.ts`)

| Token | Value | Usage |
|-------|-------|-------|
| sm | 8px | Small badges |
| md | 12px | Compact inputs |
| **lg** | **16px** | Cards, buttons, inputs (default) |
| xl | 20px | Modals |
| 2xl | 24px | Large panels |
| full | 9999px | Pills, round avatars |

### Shadows (`shadows.ts`)

Flat design — depth via surface contrast, not heavy shadows.

| Token | Usage |
|-------|-------|
| `sm` | Subtle lift |
| `md` | Dropdowns, popovers |
| `lg` | Modals, drawers |
| `glow` | Primary focus ring glow |

### Animation (`animation.ts` + `motion/presets.ts`)

| Duration | Value | Usage |
|----------|-------|-------|
| instant | 100ms | Micro-feedback |
| fast | 150ms | Hover, color |
| normal | 200ms | Modals, page enter |
| slow | 300ms | Complex transitions |

Framer presets: `fadeIn`, `fadeInScale`, `slideUp`, `staggerContainer`, `staggerItem`.

### Transitions (`transitions.ts`)

Preset classes: `transitionPresets.default`, `.colors`, `.button`, `.card`.

### Grid (`grid.ts`)

| Class | Usage |
|-------|-------|
| `gridClasses.page` | Centered page container (max 1440px) |
| `gridClasses.twoCol` | 2-column responsive grid |
| `gridClasses.threeCol` | 3-column KPI/card grid |
| `gridClasses.fourCol` | 4-column stat grid |
| `gridClasses.sidebarLayout` | Sidebar + content (256px) |

### Containers (`containers.ts`)

| Token | Width | Usage |
|-------|-------|-------|
| sm | 384px | Narrow forms |
| md | 448px | Auth cards |
| lg | 512px | Standard forms |
| xl | 672px | Wide forms |
| page | 1440px | App content max |

### Z-Index (`z-index.ts`)

| Layer | Value | Usage |
|-------|-------|-------|
| dropdown | 50 | Select menus |
| sticky | 100 | Sticky table headers |
| header | 200 | Top bar |
| sidebar | 250 | Navigation |
| overlay | 300 | Backdrops |
| modal | 400 | Dialogs |
| popover | 500 | Popovers, multi-select |
| toast | 600 | Notifications |
| tooltip | 700 | Tooltips |

---

## Components

### Buttons

**Location:** `ui/button.tsx`, `ui/icon-button.tsx`

| Variant | When to Use |
|---------|-------------|
| `default` | **Primary** — main CTAs: Save, Add, Submit |
| `secondary` | **Secondary** — Cancel, Export, alternative actions |
| `ghost` | **Ghost** — nav items, table row actions, toolbars |
| `destructive` | **Danger (solid)** — irreversible delete |
| `danger` | **Danger (soft)** — reject, remove with muted bg |
| `outline` | Bordered transparent actions |
| `link` | Inline text actions |

```tsx
<Button variant="default">Add Candidate</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="ghost">Filter</Button>
<Button variant="destructive">Delete</Button>

<IconButton variant="ghost" size="sm" aria-label="More options">
  <MoreHorizontalIcon className="size-4" />
</IconButton>
```

**Rules:** One primary button per view. Icon buttons always need `aria-label`. Disable during loading.

---

### Inputs

| Component | File | When to Use |
|-----------|------|-------------|
| Input | `ui/input.tsx` | Single-line text, email, number |
| Textarea | `ui/textarea.tsx` | Notes, descriptions, long text |
| SearchInput | `shared/search-input.tsx` | Simple search field with icon |
| SearchBar | `shared/search-bar.tsx` | Full toolbar: search + filters + actions |
| PasswordInput | `shared/password-input.tsx` | Login, password change (show/hide toggle) |
| PhoneInput | `shared/phone-input.tsx` | Phone numbers with tel icon |
| Select | `ui/select.tsx` | Single-choice dropdown |
| MultiSelect | `shared/multi-select.tsx` | Multiple-choice filter (Popover + Checkbox) |
| Checkbox | `ui/checkbox.tsx` | Boolean toggles, bulk selection |
| RadioGroup | `ui/radio-group.tsx` | Mutually exclusive options (2–5 choices) |
| Switch | `ui/switch.tsx` | On/off settings, feature toggles |
| Label | `ui/label.tsx` | Form field labels (uppercase, muted) |

**Form pattern:**

```tsx
<div className="space-y-2">
  <Label htmlFor="email">Email</Label>
  <Input id="email" type="email" placeholder="you@company.com" />
</div>
```

**SearchBar** — use on list pages with filter slots:

```tsx
<SearchBar
  value={query}
  onChange={setQuery}
  onClear={() => setQuery('')}
  placeholder="Search candidates..."
  filters={<StageFilter />}
  actions={<Button>Add</Button>}
/>
```

---

### Badges

| Component | File | When to Use |
|-----------|------|-------------|
| Badge | `ui/badge.tsx` | Generic tags, counts |
| StatusBadge | `shared/status-badge.tsx` | Pipeline stages (dot + label) |
| RiskBadge | `shared/risk-badge.tsx` | Compliance / risk levels |
| RoleBadge | `shared/role-badge.tsx` | User roles (admin, team lead, recruiter) |
| PriorityBadge | `shared/priority-badge.tsx` | Task/vacancy urgency |
| ProgressBadge | `shared/progress-badge.tsx` | Completion percentage with bar |

```tsx
<StatusBadge status="screening" />
<RiskBadge level="high" />
<RoleBadge role="team_lead" />
<PriorityBadge priority="urgent" />
```

**Rule:** Never use color alone — always pair with text label.

---

### Cards

| Component | File | When to Use |
|-----------|------|-------------|
| Card | `ui/card.tsx` | Base container (16px radius, border) |
| CandidateCard | `shared/candidate-card.tsx` | Kanban pipeline cards |
| DashboardCard | `shared/dashboard-card.tsx` | Dashboard section panels |
| StatCard | `shared/stat-card.tsx` | KPI metrics with trend |
| EmptyCard | `shared/empty-card.tsx` | Dashed empty state in card boundary |
| NotificationCard | `shared/notification-card.tsx` | Activity feed items, alerts |

```tsx
<StatCard
  label="Active Candidates"
  value={42}
  trend={{ value: "+5 this week", direction: "up" }}
/>

<CandidateCard
  name="John Doe"
  status="screening"
  location="Kyiv"
  phone="+380..."
  onClick={() => navigate(id)}
/>
```

---

### Overlays

| Component | File | When to Use |
|-----------|------|-------------|
| Modal | `shared/modal.tsx` | Forms, create/edit dialogs (Dialog alias) |
| Dialog | `ui/dialog.tsx` | Same as Modal — low-level primitive |
| ConfirmationModal | `shared/confirmation-modal.tsx` | Destructive action confirmation |
| Drawer | `shared/drawer.tsx` | Side panels, mobile nav, filters (Sheet alias) |
| Popover | `ui/popover.tsx` | Contextual panels, date pickers, previews |
| Tooltip | `ui/tooltip.tsx` | Icon button labels, truncated text hints |
| DropdownMenu | `ui/dropdown-menu.tsx` | Row actions, user menu, context menus |

```tsx
<ConfirmationModal
  open={open}
  onOpenChange={setOpen}
  title="Delete candidate?"
  description="This cannot be undone."
  variant="destructive"
  onConfirm={handleDelete}
/>

<Drawer open={open} onOpenChange={setOpen}>
  <DrawerContent side="right">
    <DrawerHeader><DrawerTitle>Filters</DrawerTitle></DrawerHeader>
  </DrawerContent>
</Drawer>
```

**Rule:** Never stack modals. Use Drawer for secondary panels.

---

### Navigation & Layout

| Component | File | When to Use |
|-----------|------|-------------|
| Tabs | `ui/tabs.tsx` | Profile sections, settings, filter pills |
| Accordion | `ui/accordion.tsx` | Collapsible FAQ, filter groups, settings |
| Breadcrumb | `ui/breadcrumb.tsx` | Page hierarchy in top bar |
| Pagination | `ui/pagination.tsx` | List page navigation |
| PaginationBar | `ui/pagination.tsx` | High-level "Showing X–Y of Z" + controls |
| Separator | `ui/separator.tsx` | Visual dividers |
| ScrollArea | `ui/scroll-area.tsx` | Constrained scroll containers |

```tsx
<Breadcrumb>
  <BreadcrumbList>
    <BreadcrumbItem><BreadcrumbLink href="/candidates">Candidates</BreadcrumbLink></BreadcrumbItem>
    <BreadcrumbSeparator />
    <BreadcrumbItem><BreadcrumbPage>John Doe</BreadcrumbPage></BreadcrumbItem>
  </BreadcrumbList>
</Breadcrumb>
```

---

### Data Display

| Component | File | When to Use |
|-----------|------|-------------|
| Table | `ui/table.tsx` | Raw table primitives |
| DataTable | `shared/data-table.tsx` | Styled wrapper with loading/empty states |
| Avatar | `ui/avatar.tsx` | User/candidate photos, initials fallback |
| Progress | `ui/progress.tsx` | Linear progress bars |

```tsx
<DataTable isLoading={loading} empty={{ icon: Users, title: "No results" }}>
  <Table>
    <DataTableHeader>
      <TableRow>
        <DataTableHead>Name</DataTableHead>
        <DataTableHead>Status</DataTableHead>
      </TableRow>
    </DataTableHeader>
    <TableBody>
      <DataTableRow>
        <DataTableCell>John Doe</DataTableCell>
        <DataTableCell><StatusBadge status="new" /></DataTableCell>
      </DataTableRow>
    </TableBody>
  </Table>
</DataTable>
```

Pair with TanStack Table in feature modules for sorting/filtering logic.

---

### Feedback

| Component | File | When to Use |
|-----------|------|-------------|
| Toast | `ui/sonner.tsx` | Success/error after mutations |
| Spinner | `ui/spinner.tsx` | Button loading, inline wait |
| Skeleton | `ui/skeleton.tsx` | Content-shaped loading placeholders |
| EmptyState | `shared/empty-state.tsx` | Full-width empty list/page state |

```tsx
import { toast } from 'sonner';
toast.success('Candidate created');
toast.error('Failed to save');

<Skeleton className="h-10 w-full rounded-lg" />
```

**Rule:** Always show skeleton matching final layout — never blank pages.

---

## Accessibility

| Requirement | Implementation |
|-------------|----------------|
| Keyboard navigation | All interactive elements focusable via Tab |
| Focus rings | `ring-ring/40` — never removed |
| Icon buttons | Required `aria-label` |
| Form labels | `<Label htmlFor>` or `aria-label` on every input |
| Status | Text + color (badges always have labels) |
| Modals | Focus trap, Escape to close, restore focus |
| Tables | Semantic `<table>`, `<th scope="col">` |
| Loading | `role="status"` on Spinner |
| Reduced motion | Respect `prefers-reduced-motion` in Framer presets |

---

## Responsive Behavior

| Breakpoint | Adaptation |
|-----------|------------|
| `< md` (768px) | Stack layouts, Drawer for sidebar, full-width inputs |
| `md–lg` | 2-column grids, compact spacing |
| `≥ lg` (1024px) | Full desktop layout (primary target) |
| `≥ xl` (1280px) | Multi-column dashboards, full table columns |

Touch targets: minimum 44px on mobile.

---

## Theming

Dark theme is default via:
1. CSS variables in `:root` (globals.css)
2. `ThemeProvider` with `defaultTheme="dark"`
3. `class="dark"` on `<html>`

Optional light theme via `.light` class. All components use semantic tokens — **never hardcode hex in components**.

---

## Component Index

| Component | Path | Tier |
|-----------|------|------|
| Button | `ui/button.tsx` | Primitive |
| IconButton | `ui/icon-button.tsx` | Primitive |
| Input | `ui/input.tsx` | Primitive |
| Textarea | `ui/textarea.tsx` | Primitive |
| Label | `ui/label.tsx` | Primitive |
| Select | `ui/select.tsx` | Primitive |
| Checkbox | `ui/checkbox.tsx` | Primitive |
| RadioGroup | `ui/radio-group.tsx` | Primitive |
| Switch | `ui/switch.tsx` | Primitive |
| Badge | `ui/badge.tsx` | Primitive |
| Card | `ui/card.tsx` | Primitive |
| Dialog / Modal | `ui/dialog.tsx` / `shared/modal.tsx` | Primitive / Composed |
| AlertDialog | `ui/alert-dialog.tsx` | Primitive |
| Sheet / Drawer | `ui/sheet.tsx` / `shared/drawer.tsx` | Primitive / Composed |
| Popover | `ui/popover.tsx` | Primitive |
| Tooltip | `ui/tooltip.tsx` | Primitive |
| DropdownMenu | `ui/dropdown-menu.tsx` | Primitive |
| Table | `ui/table.tsx` | Primitive |
| DataTable | `shared/data-table.tsx` | Composed |
| Tabs | `ui/tabs.tsx` | Primitive |
| Accordion | `ui/accordion.tsx` | Primitive |
| Breadcrumb | `ui/breadcrumb.tsx` | Primitive |
| Pagination | `ui/pagination.tsx` | Primitive |
| Avatar | `ui/avatar.tsx` | Primitive |
| Skeleton | `ui/skeleton.tsx` | Primitive |
| Spinner | `ui/spinner.tsx` | Primitive |
| Progress | `ui/progress.tsx` | Primitive |
| Separator | `ui/separator.tsx` | Primitive |
| ScrollArea | `ui/scroll-area.tsx` | Primitive |
| Sonner (Toast) | `ui/sonner.tsx` | Primitive |
| SearchInput | `shared/search-input.tsx` | Composed |
| SearchBar | `shared/search-bar.tsx` | Composed |
| PasswordInput | `shared/password-input.tsx` | Composed |
| PhoneInput | `shared/phone-input.tsx` | Composed |
| MultiSelect | `shared/multi-select.tsx` | Composed |
| StatusBadge | `shared/status-badge.tsx` | Composed |
| RiskBadge | `shared/risk-badge.tsx` | Composed |
| RoleBadge | `shared/role-badge.tsx` | Composed |
| PriorityBadge | `shared/priority-badge.tsx` | Composed |
| ProgressBadge | `shared/progress-badge.tsx` | Composed |
| CandidateCard | `shared/candidate-card.tsx` | Composed |
| DashboardCard | `shared/dashboard-card.tsx` | Composed |
| StatCard | `shared/stat-card.tsx` | Composed |
| EmptyCard | `shared/empty-card.tsx` | Composed |
| NotificationCard | `shared/notification-card.tsx` | Composed |
| ConfirmationModal | `shared/confirmation-modal.tsx` | Composed |
| EmptyState | `shared/empty-state.tsx` | Composed |

---

## What NOT to Build Here

This design system provides **UI foundation only**. Do not add to this layer:

- Application pages (Dashboard, Candidates, etc.)
- Authentication flows
- API routes or database logic
- Business logic or data fetching
- Feature-specific components (those go in `src/features/`)

Feature modules compose from this foundation:

```tsx
// ✅ Feature layer composes design system
import { SearchBar, DataTable, StatusBadge } from '@/components/shared';
import { Button } from '@/components/ui';

// ❌ Never put business logic in shared components
```

---

## Related Documents

- [04_Design_System.md](./04_Design_System.md) — Original overview
- [06_Component_Architecture.md](./06_Component_Architecture.md) — Tier hierarchy
- [10_UI_UX_Guidelines.md](./10_UI_UX_Guidelines.md) — Layout patterns
- [../.cursor/rules/ui-rules.md](../.cursor/rules/ui-rules.md) — AI agent rules
- [../AGENTS.md](../AGENTS.md) — Project agent guide
