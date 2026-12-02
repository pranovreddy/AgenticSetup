# Dashboard Chart Toggle Design

## Goal

Show one LOB summary chart at a time in the migration approvals dashboard, with a toggle to switch between the cost breakdown and the consent-count breakdown.

## Design

Use a compact segmented control in the `LOB wise split` card header. The active option is visually highlighted, and switching options replaces the chart in place instead of stacking both charts in the dashboard summary grid.

The default chart is `Cost`, matching the existing chart behavior. The alternate chart is `Consents`, using the same LOB categories, status colors, legend, tooltip behavior, and stacked bar layout, but drawing values from consent counts instead of currency totals.

## Component Changes

Keep the change scoped to `src/routes/migration-approvals.tsx`. Extend the existing `LobSplitChart` component with local chart-mode state and derive the ECharts series, axis labels, tooltip values, subtitle, and toggle labels from the selected mode.

## Testing

Add a focused route-level test that renders the chart card, verifies only one chart container is present, and verifies the toggle changes the active chart label from cost to consents.
