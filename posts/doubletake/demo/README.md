# The tea shop

The demo from [The test passed. Nobody could pay.](https://blog.cashil.dev/posts/doubletake/). `new/` is `old/` with a glow at the bottom, which covers the Pay button.

- **The test:** `pnpm install --ignore-workspace && pnpm test`. It passes on both versions.
- **By hand:** open `old/index.html` and `new/index.html` and press Pay.
- **In a real browser:** [Doubletake](https://github.com/CasHil/doubletake) 0.1.1 plays `criteria.md` on both. It holds on `old/`. On `new/` the click on "Pay €17" times out after five seconds.
