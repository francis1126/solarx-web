# UI Context: SolarX (Terra Design)

## Theme

The design language is a "Dark Technical" dashboard inspired by Terra/Tarsi field apps. It is built strictly for dark mode to reduce eye strain during prolonged monitoring and provide high contrast for outdoor field visibility. The palette relies on deep, earthy charcoal/olive backgrounds, layered semi-transparent surfaces, and vivid electric green accents for live telemetry and interactive elements.

## Colors

All components must use these CSS custom property tokens. No hardcoded hex values are permitted in the component code.

| Role            | CSS Variable         | Value     |
| --------------- | -------------------- | --------- |
| Page background | `--bg-base`          | `#0B110D` |
| Surface         | `--bg-surface`       | `#161F18` |
| Primary text    | `--text-primary`     | `#E8F0EA` |
| Muted text      | `--text-muted`       | `#8A998F` |
| Primary accent  | `--accent-primary`   | `#00E676` |
| Border          | `--border-default`   | `#26332A` |
| Error (Stow)    | `--state-error`      | `#FF3B30` |
| Success (Normal)| `--state-success`    | `#34C759` |
| Warning (Alert) | `--state-warning`    | `#FF9F0A` |

## Typography

| Role      | Font         | Variable      |
| --------- | ------------ | ------------- |
| UI text   | Inter        | `--font-sans` |
| Code/mono | JetBrains Mono | `--font-mono` |

## Border Radius

The styling uses slightly rounded, utilitarian corners to reflect the hardware/industrial nature of the project.

| Context           | Class        |
| ----------------- | ------------ |
| Inline / small UI | `rounded-md` |
| Cards / panels    | `rounded-xl` |
| Modals / overlays | `rounded-2xl`|

## Component Library

shadcn/ui installed on top of Tailwind CSS. Components live in `components/ui/`. Use the shadcn CLI (`npx shadcn@latest add [component]`) to add new components rather than writing them from scratch. **Do NOT hand-edit files in `components/ui/` — they are managed by the CLI.** All shadcn components must be styled to map to the CSS variables defined above.

## Layout Patterns

- **Telemetry Dashboard:** Bento-box grid layout. A responsive CSS grid where telemetry cards (Wattage, Angle, Wind) take up variable span widths depending on viewport size.
- **Sidebars:** Fixed-width left sidebar (`w-64`) with a right border separator (`border-border-default`) for navigation between "Live Telemetry", "AI Analysis", and "System Settings".
- **Top Status Bar:** Fixed top navbar containing the real-time MQTT connection status indicator and the authenticated user profile dropdown (custom `<UserMenu />` — initials-based avatar with sign-out action, no third-party auth UI).
- **Hardware Controls:** Sticky or prominently anchored control panel at the bottom or top right of the dashboard for the "Emergency Stow" action, ensuring it is always clickable regardless of scroll depth.
- **Time-Range Toggle Group:** Three mutually-exclusive `<Button variant="outline">` pills (`24h` / `7d` / `30d`) aligned to the right of a card header. The **active** selection uses `bg-accent-primary text-black`; inactive buttons use the default outline style. All buttons are `disabled` during data-loading transitions.
- **Stat Chips:** Small metric summary blocks displayed in a `flex gap-4` row above a chart. Each chip contains: a `text-xs text-text-muted font-medium` label, a `font-mono text-lg font-bold text-text-primary` value, and a `text-xs text-text-muted` unit suffix. Show `"—"` as the value while data is loading. No hardcoded hex values — must use Terra CSS token classes only.
- **Destructive Action Confirmation:** Any action that immediately affects hardware (Emergency Stow) must be guarded by a shadcn `<AlertDialog>`. The trigger button is styled `bg-state-error text-white`. The confirm button inside the dialog is the same destructive style. Never fire hardware commands on a single click.
- **Disabled-with-Tooltip:** When a control is contextually unavailable (e.g. manual angle slider in AUTO mode), wrap it in a shadcn `<TooltipProvider>` + `<Tooltip>` and set `disabled={true}` on the inner element. The tooltip text explains the prerequisite (e.g. "Switch to MANUAL mode to control the panel angle directly."). Do NOT hide the control — keeping it visible teaches the user the system's state machine.

## Icons

Lucide React. Stroke-based icons only to maintain a clean, technical aesthetic. 
- Sizes: `h-4 w-4` for inline text/badges, `h-5 w-5` for buttons, and `h-8 w-8` for primary telemetry card headers (e.g., Sun, Wind, Battery icons).