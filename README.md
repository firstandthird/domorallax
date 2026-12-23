# Domorallax

Uncomplicated parallax with Domodule. See [example](example/index.html) for more information.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="./docs/parallax.png">
  <img src="./docs/parallax.gif" width="640" height="320" alt="The Alpine trails heading scrolls twice as fast as the mountains behind it.">
</picture>

[Replay the demo](./docs/parallax.gif) · The background moves at the default speed of `0.5`.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npx playwright install --only-shell chromium`
(add `--with-deps` on Linux if browser libraries are missing).

- `npm start` builds and serves the example at `/example/`.
- `npm run dev` watches the source and rebuilds the standalone script.
- `npm run lint` checks the source, tests and configuration.
- `npm test` builds and runs the Chromium tests.

## Browser usage

`npm run build` produces `dist/domorallax.js` for classic script tags.
It discovers elements marked with `data-module="Domorallax"` automatically.
Call `window.Domorallax()` after adding more elements. Each wrapper needs a
child element for the moving layer.

With a browser bundler, use `import discover from 'domorallax'` and call
`discover()` after adding elements. The module entry uses the application's
installed Domodule and Domassist packages. Both entry points require a DOM.

## Motion and layout

Domorallax leaves the layer in its original layout when the user prefers
reduced motion, even if a `data-module-on` media query matches. Changing the
preference takes effect without a reload. Style the layer for this static
state first (for example, give a decorative background `height: 100%` inside
a wrapper with a defined height).

Domorallax uses `IntersectionObserver` to skip offscreen scroll updates,
`ResizeObserver` to track wrapper size changes, and `clip-path: inset(0)`
to contain fixed layers. Without these APIs it falls back to viewport
checks, window resize events, and rectangular clipping.
