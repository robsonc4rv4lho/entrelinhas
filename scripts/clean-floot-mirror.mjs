import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

async function normalize(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      await normalize(path);
      continue;
    }
    if (!/\.(?:tsx?|css|json|md|xml|plist)$/.test(entry.name)) continue;
    const before = await readFile(path, "utf8");
    // Floot's read_files export prefixes lines 10+ with a source line number.
    const after = before.replace(/^[ \t]*\d+\t/gm, "");
    if (after !== before) await writeFile(path, after);
  }
}

await normalize("floot-source");
console.log("Normalized numbered Floot source export lines.");
