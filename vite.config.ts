// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { fileURLToPath } from "node:url";

const userlandPunycode = fileURLToPath(new URL("./node_modules/punycode/punycode.js", import.meta.url));

export default defineConfig({
  vite: {
    plugins: [
      {
        // The MongoDB driver asks for the npm "punycode/" package (trailing slash). The hosted
        // server build rewrites that request to a built-in stand-in path ending in "/", which
        // doesn't exist, so both spellings are pointed at the real package.
        name: "connect-userland-punycode",
        enforce: "pre",
        resolveId: (source: string) => (source === "punycode/" || /unenv[\\/].*punycode\.mjs[\\/]$/.test(source) ? userlandPunycode : null),
      },
    ],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
