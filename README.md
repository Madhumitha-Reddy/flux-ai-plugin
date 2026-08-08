# flux-ai-plugin

- `bun run dev` watches `src/` and `flux.plugin.json`, rebuilds, and reloads into running Flux desktop.
- `bun run validate` checks manifest permissions.
- `bun run pack` creates production `.flux-plugin`.

Install package in Flux, activate plugin, then click Sparkles icon in left ribbon. `Flux AI` renders inside left sidebar.

## UI

React 19, Tailwind CSS v4, and source-owned shadcn-style components live under `src/components/ui`. Add more components with:

```bash
bunx shadcn@latest add button
```

Build produces one self-contained `dist/view.html`: CSS and JavaScript are inlined for Flux `srcDoc` sandbox/CSP. No CDN or Flux-internal component import. Theme tokens cover light/dark mode.

Manifest view fields choose host placement:

```json
{
  "location": "left-sidebar",
  "icon": "sparkles"
}
```

Use supported locations only. Plugin content remains sandboxed; manifest controls host icon and placement.
