read `AGENT.md` before starting.

we're adding the design system to the project. use the `ui-context.md` file to understand the design system.

install and configure `shadcn/ui`

add these shadcn components:

- card
- badge
- progress
- button
- alert-dialog
- switch
- sonner
- alert
- dropdown-menu
- form
- input
- label
- table

---

do not modify the generated `components/ui/* ` files after installation.

also install `lucide-react` for icons.

craete `lib/utils.ts` with reusable `cn()` helper for merging Tailwind classes.

ensure all the components match the existing theme in `globals.css`.

### check when done

- all ocmponents import without errors
- `cn()` works properly
- no default light styling appears
