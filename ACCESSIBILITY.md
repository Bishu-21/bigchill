# Accessibility

The planner is operable without a pointer and the results are available as text.

- **Skip link.** The first control is “Skip to main content”, and it points at `#main-content`.
- **Name and role.** City, audience, forecast source, locks, and the generate button have visible labels. The nav has `aria-label="Planner sections"`.
- **Status.** Forecast errors and plan errors use `role="alert"`. Plan updates go through an `aria-live="polite"` region. The copy confirmation is a separate `role="status"` next to the button, not nested inside it.
- **Text with the number.** The outlook prints PM2.5 in µg/m³ and the US AQI category in words beside the figure.
- **Focus.** Buttons, links, inputs, and selects show a 3 px focus outline.
- **Reflow.** Playwright sets a 320 px width for the school print view and checks keyboard use at a larger root size (`tests/ui/bigchill.spec.ts`).
- **Print.** The school advisory is a separate view for a coordinator to print.
- **Automated check.** The results view is scanned with axe-core. The test expects an empty violations list.

Journeys covered: choose a city, change a fixed constraint, generate a plan, retry after a failure, and open the school print view.

Manual screen-reader testing and a full WCAG conformance assessment remain pending.
