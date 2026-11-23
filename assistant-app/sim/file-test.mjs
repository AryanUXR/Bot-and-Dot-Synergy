// Reads sample files with the upload reader (no model calls): node sim/file-test.mjs <file> [file...]
import { createJiti } from "jiti";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
const jiti = createJiti(import.meta.url, { alias: { "server-only": fileURLToPath(new URL("./empty.cjs", import.meta.url)) } });
const { readFile } = await jiti.import("../src/lib/files.ts");
for (const f of process.argv.slice(2)) {
  try {
    const r = await readFile(basename(f), readFileSync(f));
    console.log(`${basename(f)}: ${r.kind}${r.pages ? `, ${r.pages} pages` : ""}${r.truncated ? ", cut" : ""}, ${r.text ? r.text.length + " chars" : (r.image.data.length / 1024 | 0) + " KB image"}\n  ${JSON.stringify((r.text ?? "").slice(0, 160))}`);
  } catch (e) { console.log(`${basename(f)}: ERROR ${e.message}`); }
}
