
## Nova Browser (expo/)
- Browser state lives in one store, `expo/lib/browser/store.ts`, saved with AsyncStorage; private tabs are never written. Why: one place decides what is kept on the phone.
- Pages render through `components/browser/PageView` (native WebView, guarded for a missing native module) with a `.web` iframe twin for Quick view. Why: blocking and page history only exist on the phone.
- Blocking rules and add-ons are pure modules under `expo/lib/browser/` with `bun test` coverage. Why: they decide what a page may load.
