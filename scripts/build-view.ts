import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const temporaryDirectory = join(root, ".plugin-build");
const scriptPath = join(temporaryDirectory, "view.js");
const cssPath = join(temporaryDirectory, "view.css");

mkdirSync(join(root, "dist"), { recursive: true });
mkdirSync(temporaryDirectory, { recursive: true });

const result = await Bun.build({
  entrypoints: [join(root, "src/view.tsx")],
  target: "browser",
  format: "iife",
  minify: true,
  define: { "process.env.NODE_ENV": "\"production\"" },
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
const javascript = await result.outputs[0]?.text();
if (!javascript) throw new Error("plugin view bundle is empty");
writeFileSync(scriptPath, javascript);

const tailwind = Bun.spawnSync([
  process.execPath, "x", "@tailwindcss/cli", "-i", join(root, "src/styles.css"),
  "-o", cssPath, "--minify",
]);
if (tailwind.exitCode !== 0) {
  process.stderr.write(tailwind.stderr);
  process.exit(tailwind.exitCode);
}

const shell = readFileSync(join(root, "src/view-shell.html"), "utf8");
const css = readFileSync(cssPath, "utf8").replaceAll("</style", "<\\/style");
const script = readFileSync(scriptPath, "utf8").replaceAll("</script", "<\\/script");
const html = shell
  .replace("/*__FLUX_PLUGIN_CSS__*/", () => css)
  .replace("/*__FLUX_PLUGIN_JS__*/", () => script);
writeFileSync(join(root, "dist/view.html"), html);
console.log(`Built self-contained plugin view (${Buffer.byteLength(html)} bytes)`);
