# 10 — UI/UX Guidelines

## Design Philosophy

December One is a professional tool used daily by recruiters for hours at a time. The UI must be:

- **Efficient** — minimize clicks to complete common tasks
- **Scannable** — dense information presented clearly
- **Consistent** — identical patterns across all modules
- **Calm** — neutral palette, no visual noise, purposeful color
- **Forgiving** — confirm destructive actions, support undo where possible

## Layout System

### App Shell

The dashboard layout is consistent across all protected pages:

```
┌──────────────────────────────────────────────────────────┐
│ ┌─────────┐ ┌──────────────────────────────────────────┐ │
│ │         │ │  Top Bar                                  │ │
│ │         │ │  [Breadcrumb]              [Search] [User]│ │
│ │ Sidebar │ ├──────────────────────────────────────────┤ │
│ │         │ │                                           │ │
│ │  Logo   │ │  Page Content (scrollable)                │ │
│ │         │ │                                           │ │
│ │  Nav    │ │  ┌─ Page Header ──────────────────────┐  │ │
│ │  Items  │ │  │ Title + Description    [Actions]  │  │ │
│ │         │ │  └────────────────────────────────────┘  │ │
│ │         │ │                                           │ │
│ │  User   │ │  ┌─ Main Content ─────────────────────┐ │ │
│ │         │ │  │                                     │ │ │
│ └─────────┘ │  └─────────────────────────────────────┘ │ │
│             └──────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

- Sidebar: 256px fixed width, full viewport height
- Top bar: 56px height, border-bottom
- Content: fills remaining space, scrolls independently
- Minimum supported width: 1024px (desktop-primary)

### Page Structure

Every page follows this vertical structure:

1. **Page Header** — title, optional description, primary actions (right-aligned)
2. **Toolbar** (list pages) — search, filters, view toggles
3. **Content Area** — tables, cards, forms, charts
4. **Footer** (list pages) — pagination controls

Vertical spacing between sections: 24px (`space-y-6`).

## Navigation Patterns

### Sidebar

- Logo/app name at top
- Navigation items with icon + label
- Active item: `bg-sidebar-accent` background, `text-sidebar-primary-foreground` text
- Hover: `bg-sidebar-accent/50`
- Role-filtered: only show items the current user can access
- Bottom section: user avatar + name + role badge

### Breadcrumbs

Present in the top bar for all pages beyond dashboard:

```
Dashboard                          (no breadcrumb, IS the root)
Candidates                         Candidates
Candidates → John Doe              Candidates > John Doe
Settings → Team                    Settings > Team
```

- Separator: chevron icon or `/`
- Current page: non-clickable, `text-foreground`
- Parent pages: clickable links, `text-muted-foreground`

### Back Navigation

Detail pages include a back link above the page header:

```
← Back to Candidates
John Doe                    [Edit] [Change Stage ▾]
Senior Developer · Screening
```

## List View Patterns

Used for: Candidates, Vacancies, Team members.

### Filter Bar

```
┌─────────────────────────────────────────────────────────┐
│ [🔍 Search...          ] [Stage ▾] [Vacancy ▾] [Clear] │
└─────────────────────────────────────────────────────────┘
```

- Search: debounced (300ms), searches name/email
- Filters: Select dropdowns, multi-select where appropriate
- Clear: resets all filters, only visible when filters are active
- Filters persist in URL search params

### Data Table

- Full-width within content area
- Sticky header row on scroll
- Sortable columns: click header to toggle asc/desc
- Row hover: subtle background change
- Row click: navigate to detail page
- Actions column: right-aligned, `MoreHorizontal` dropdown menu
- Checkbox column: leftmost, for bulk actions (when applicable)

### Pagination

Bottom of table, right-aligned:

```
Showing 1–20 of 156 candidates          [< Prev] [1] [2] [3] ... [8] [Next >]
```

- Page size selector: 20 (default), 50, 100
- Current page highlighted

### Bulk Actions

When rows are selected, a floating bar appears above the table:

```
┌──────────────────────────────────────────────────────┐
│  ☑ 3 selected    [Change Stage ▾] [Assign ▾] [✕]  │
└──────────────────────────────────────────────────────┘
```

## Detail View Patterns

Used for: Candidate Profile, Vacancy Detail.

### Header

```
← Back to Candidates

┌─────────────────────────────────────────────────────────┐
│ [Avatar]  John Doe                    [Screening]       │
│           john.doe@email.com          [Edit] [Stage ▾]  │
│           Senior Developer · Assigned to Sam            │
└─────────────────────────────────────────────────────────┘
```

- Entity name as H1
- Status badge prominently displayed
- Primary actions right-aligned
- Key metadata below name in muted text

### Tabs

Used to organize detail content without separate pages:

```
[Overview] [Timeline] [Documents] [Notes]
─────────────────────────────────────────
  Tab content here
```

- Default tab: Overview
- Tab count badges where relevant (e.g., Notes (5))
- Tab content wrapped in Card components

## Form Patterns

### Create/Edit Forms

- Rendered in Dialog for create actions
- Inline or Dialog for edit actions
- Single column layout, max-width 512px (`max-w-lg`)
- Field order: most important first
- Required fields marked with red asterisk
- Validation on blur (field-level) and submit (form-level)
- Submit button: primary, right-aligned
- Cancel button: outline variant, left of submit

### Form Field Layout

```
First Name *          Last Name *
[________________]    [________________]

Email *
[________________________________]

Phone
[________________________________]

Vacancy *
[Select vacancy            ▾]

                          [Cancel]  [Save Candidate]
```

- Related short fields side-by-side (First + Last name)
- Full-width for text inputs, selects
- Textarea for long text (notes, descriptions)

### Destructive Actions

Always require confirmation via AlertDialog:

```
┌─ Delete Candidate ──────────────────┐
│                                      │
│  Are you sure you want to delete     │
│  John Doe? This action cannot be     │
│  undone.                             │
│                                      │
│              [Cancel]  [Delete]        │
└──────────────────────────────────────┘
```

- Delete button: `destructive` variant
- Clear description of consequences
- Loading state on confirm button during operation

## Feedback Patterns

### Toast Notifications (Sonner)

| Action | Toast |
|--------|-------|
| Create success | ✅ "Candidate created" |
| Update success | ✅ "Changes saved" |
| Delete success | ✅ "Candidate deleted" |
| Error | ❌ "Failed to save changes" (with error message) |
| Integration connected | ✅ "Google connected successfully" |

- Position: bottom-right
- Duration: 4 seconds (auto-dismiss)
- Errors: persist until dismissed

### Loading States

| Context | Pattern |
|---------|---------|
| Page load | Full-page skeleton matching layout |
| Table load | Skeleton rows (10 rows default) |
| Button action | Spinner inside button, button disabled |
| Background refresh | Subtle opacity change, no blocking |

Never show a blank page while loading. Always show skeleton placeholders.

### Empty States

Centered within the content area:

```
        [Icon - muted, 48px]

        No candidates found
        Try adjusting your filters or
        add a new candidate to get started.

        [Add Candidate]
```

- Icon: relevant Lucide icon, `text-muted-foreground`
- Title: `text-lg font-medium`
- Description: `text-sm text-muted-foreground`, max 2 lines
- Action: primary button when user can resolve the empty state

## Dashboard Patterns

### KPI Cards

Row of 3–4 metric cards at the top:

```
┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ Active        │ │ In Interview │ │ Offers       │ │ Hired        │
│ Candidates    │ │              │ │ Extended     │ │ This Month   │
│               │ │              │ │              │ │              │
│     42        │ │     12       │ │      3       │ │      7       │
│   +5 this wk  │ │   +2 this wk │ │              │ │   +3 vs last │
└──────────────┘ └──────────────┘ └──────────────┘ └──────────────┘
```

- Large number: `text-3xl font-bold`
- Label: `text-sm text-muted-foreground`
- Trend: small text with color (green up, red down)

### Charts

- Use Recharts with design system chart colors
- Always include axis labels and tooltips
- Responsive container (`ResponsiveContainer`)
- Legend below chart
- Empty chart state: "No data for selected period"

## Motion & Animation

### Principles

- **Purposeful**: animation communicates state change, not decoration
- **Fast**: 150–250ms for UI transitions
- **Subtle**: opacity and small Y-translate only
- **Accessible**: respect `prefers-reduced-motion`

### When to Animate

| Element | Animation |
|---------|-----------|
| Page content enter | Fade in + slide up (8px), 200ms |
| Dialog/Sheet open | Scale + fade (built into shadcn) |
| List items | Stagger fade-in, 50ms delay between items |
| Toast enter/exit | Slide from bottom (built into Sonner) |
| Stage change badge | Color transition, 150ms |
| Sidebar collapse | Width transition, 200ms |

### When NOT to Animate

- Table row rendering
- Data updates/refreshes
- Form validation errors
- Loading skeleton appearance

## Accessibility

### Requirements (WCAG 2.1 AA)

- **Color contrast**: minimum 4.5:1 for text, 3:1 for large text
- **Keyboard navigation**: all interactive elements reachable via Tab
- **Focus indicators**: visible focus ring on all focusable elements (shadcn default)
- **Screen readers**: semantic HTML, ARIA labels on icon buttons
- **Form labels**: every input has an associated label
- **Error identification**: errors linked to fields via `aria-describedby`

### Keyboard Shortcuts (Future)

| Shortcut | Action |
|----------|--------|
| `G then D` | Go to Dashboard |
| `G then C` | Go to Candidates |
| `G then V` | Go to Vacancies |
| `/` | Focus search |
| `N` | New candidate (on candidates page) |
| `Esc` | Close dialog/sheet |

## Responsive Behavior

### Desktop (≥ 1024px) — Primary

Full layout with sidebar, all columns visible in tables, multi-column grids.

### Tablet (768–1023px)

- Sidebar collapses to icon-only (64px)
- Table columns reduce (hide less important columns)
- KPI cards: 2-column grid

### Mobile (< 768px)

- Sidebar becomes Sheet (hamburger menu trigger)
- Tables become card lists (one card per row)
- Single column layout everywhere
- Sticky bottom action bar for primary actions

## Dark Mode

- Toggle in user menu
- System preference detection via `next-themes`
- All components use CSS variables — no hardcoded colors
- Charts adapt colors for dark backgrounds
- Reduced contrast on muted elements for comfort

## Related Documents

- Design system: [04_Design_System.md](./04_Design_System.md)
- Component architecture: [06_Component_Architecture.md](./06_Component_Architecture.md)
- UI rules: [.cursor/rules/ui-rules.md](../.cursor/rules/ui-rules.md)
