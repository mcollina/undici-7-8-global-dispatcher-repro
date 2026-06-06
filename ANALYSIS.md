# Dependency analysis

The reproduction intentionally installs two undici major versions in one process:

- `undici@7.27.1`, imported as `undici7`
- `undici@8.3.0`, imported as `undici8`

The important behavior is that the undici global dispatcher is process-global. If one undici major installs the global dispatcher and a different undici major's `fetch` uses it, the two internal request handler shapes can be incompatible.

The clean reproduction reduces the failure to:

```js
import * as undici7 from 'undici7'
import * as undici8 from 'undici8'

undici8.setGlobalDispatcher(new undici8.Agent())
await undici7.fetch(url)
```

Result:

```txt
TypeError: fetch failed
[cause]: InvalidArgumentError: invalid onRequestStart method
```

`undici@8.3.0` requires handler methods such as `onRequestStart`, while the handler provided by `undici@7.27.1`'s fetch does not satisfy that contract. Keeping fetch and dispatcher from the same undici major avoids the failure.
