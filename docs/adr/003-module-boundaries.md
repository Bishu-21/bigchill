# Keep production modules focused

**Status** Accepted

The planner, request coordination and presentation change for different reasons. Keep the deterministic planner under src/domain, provider I/O under src/server, and browser rendering and interaction under src/components. The route joins those layers. The browser controller manages request cancellation and result state, while the form and results components render that state.

Enforce 250 lines per production TypeScript module through ESLint, excluding blank lines and comments. Scenario tests can stay together even when they exceed the limit. Extract a cohesive responsibility when a module grows. CI runs lint, typechecking, tests and the production build so structural changes are checked alongside user behavior.
