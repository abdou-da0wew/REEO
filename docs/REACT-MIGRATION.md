# React + Vite UI migration (beta)

> **Status: Beta development.** This branch is experimental. The `master` branch remains the reference for the currently stable interface.

## Objective

Replace REEO's DOM-driven vanilla TypeScript UI and HTML partial composition with a React component architecture using TypeScript (TSX) and Vite. The migration should remove the legacy UI's direct DOM ownership, scattered global handlers, and hand-managed dialog/menu lifecycle rather than wrapping those patterns in React components.

Vite is already the project's build tool. This work changes the UI runtime and component architecture; it is not a migration away from Vite.

## Preserve

The UI migration is not a rewrite of the circuit engine. Keep these systems independent and behavior-compatible:

- Circuit model, component definitions, wire model, and `.board` serialization.
- Canvas rendering, coordinate transforms, hit testing, and pointer/touch gesture engine.
- Simulation scheduling, signal propagation, and audio behavior.
- Board-code compiler, expression handling, diagnostics, and validation.
- Persistence adapters, import/export, collaboration protocol, and Electron/Capacitor integration.
- Existing brand assets, typography, visual language, and English/Arabic/Egyptian Arabic translations.

React must not render every gate, wire, pin, or simulation frame. The canvas remains the high-frequency rendering surface.

## Target architecture

```text
app/
  react/                   # React application entry and UI composition
    main.tsx
    App.tsx
    components/
      EditorHeader.tsx
  partials/                # Legacy markup, retired feature by feature
  css/                     # Existing visual system, retained during migration
src/
  runtime.ts               # Typed engine-facing runtime boundary
  app/                     # Existing circuit/editor modules during migration
  types.ts                 # Shared model and platform contracts
```

The exact directory layout may evolve as the migration proceeds, but ownership boundaries should remain clear:

1. React owns application UI, component lifecycle, UI state, and accessible interaction semantics.
2. The engine owns circuits, canvas rendering, input gestures, simulation, and persistence behavior.
3. A typed bridge is the only integration point between UI and engine. React components should not read or mutate legacy globals directly.
4. Vite owns development, module resolution, and production bundling. No second bundler or parallel UI build system should be introduced.

## Migration rules

- Migrate incrementally by complete user-facing feature, not by wrapping old DOM nodes in React.
- Do not keep two competing implementations of the same dialog, menu, settings panel, or toolbar after its React replacement is verified.
- Avoid `innerHTML`, inline event handlers, global mutable UI objects, and direct document-wide querying in React features.
- Prefer native buttons, inputs, labels, dialogs or equivalent accessible primitives, with explicit keyboard behavior and focus management.
- Preserve all existing localized copy and RTL behavior. Direction-sensitive layout must use logical CSS properties where practical.
- Preserve the current visual identity. This is an architecture migration, not an unsolicited redesign.
- Keep Electron and Capacitor renderer behavior working; browser-only assumptions must not leak into shared UI code.
- Avoid state libraries until concrete cross-feature requirements justify one. Start with local React state and narrow providers or external stores where needed.
- Do not turn the canvas into a React-rendered scene graph.

## Suggested phases

1. **Foundation:** React, React DOM, Vite React integration, TSX compiler settings, root entry, test setup, and a smoke-tested application shell. The React root is mounted and the editor header is the first migrated feature. Keep the legacy engine entry available while the replacement UI grows feature by feature.
2. **Engine bridge:** Define typed editor commands, subscriptions, lifecycle ownership, and cleanup. Remove UI dependence on implicit globals feature by feature.
3. **Application chrome:** Migrate navigation, toolbar, language control, and responsive touch controls.
4. **Overlays:** Migrate dialogs, component editors, confirmation flows, context menus, and waypoint menus with correct focus trapping and restoration.
5. **Supporting surfaces:** Migrate settings, console, notifications, collaboration/user indicators, and custom-component controls.
6. **Learning:** Migrate tutorial, searchable guide, course flows, examples, and contextual guidance.
7. **Retirement:** Remove HTML partial injection, legacy UI modules, inline handlers, and obsolete UI CSS only after their React replacements have equivalent behavior and regression coverage.

## Beta acceptance criteria

A migration phase is not complete merely because the page renders. It must retain or improve:

- Existing browser, Electron, and supported Capacitor builds.
- Circuit placement, wiring, editing, simulation, undo/redo, import/export, and persistence.
- Mouse, keyboard, pen where supported, touch, pinch, and trackpad interactions.
- Phone, landscape, tablet, laptop, and desktop layouts.
- English, Arabic, and Egyptian Arabic, including RTL alignment and mixed-direction values.
- Accessible names, visible focus, logical tab order, modal focus containment/restoration, and announced status/error messages.
- Current automated unit, browser, logic, security, and responsive regression suites.
- No duplicate engine state, double-mounted listeners, leaked subscriptions, or React re-render loops caused by high-frequency simulation events.

## Current status

> **Beta · foundation started**

### Completed

- Added React and React DOM with the Vite React plugin; TypeScript now checks TSX using the automatic JSX runtime.
- Added the React entry point and application root under `app/react/`.
- Migrated the editor header: language selection, import/export, help, touch interaction modes, fit, and zoom controls are React-owned components.
- Kept the canvas and legacy engine in place. React does not render circuit components or simulation frames.
- Added typed engine commands for `fitCircuit()`, `setTouchTool()`, `openComponentPicker()`, and `zoomBy()`, plus a locale-change event so React can subscribe to language changes without querying legacy DOM state.
- Added browser regression tests for header ownership, touch-tool state, locale switching, and fit/zoom integration.

### Still legacy

The home screen, navigation menu, component toolbar/picker, dialogs, settings, console, notifications, learning surfaces, and most supporting UI still use the existing HTML/vanilla TypeScript implementation. They have not been migrated yet.

The first engine bridge is intentionally small and still shares a few existing runtime APIs. Future migration phases should expand that bridge into explicit typed commands and subscriptions, then remove direct UI dependencies on global objects as each feature is replaced.

`master` remains unchanged and continues to be the stable UI branch.
