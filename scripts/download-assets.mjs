import { mkdir, access, writeFile } from "node:fs/promises";
import { join } from "node:path";

const files = [
  "dfea85e3-f51e-4696-9dea-bede7bf003c8.png",
  "14c6929e-918f-47e7-8b96-a86333066021.png",
  "d6c4a1e0-807b-4b5d-aaf0-480c747a67a0.png",
  "0c26faa9-d31e-4bf3-be33-9d0fb58c0a26.png",
  "2c57513d-04d9-4c8e-89ee-bc898abbb972.png",
  "292a9496-8a3d-4ec4-8f99-c555f80944c8.png",
  "5b683220-ee98-44b6-812d-7a514bfefff7.png",
  "26bc07c7-223b-4687-ad2e-36465f86beae.png",
  "9d17850e-1bf5-45b5-a450-439b149099bd.png",
  "4ea3d67d-b9ca-4b61-acb1-f607b735c131.png",
  "ac3a0c6e-909e-441e-9050-592d531498e3.png",
  "8c3df4b7-dc87-4f6a-a755-2d5d948ee330.png",
  "0ebf97a5-8421-427f-9fc6-2b8292f7a156.png",
  "4100025b-1e90-4856-a06c-746f790fcbb0.png",
  "3bf93828-9311-4ded-ad0a-74db5788c1ca.png",
  "56237e32-e51c-4afd-9748-38767dfcaa0f.png",
  "0d400282-c9fb-44c8-9b88-e4f52541fd56.png",
  "9d18e9f3-63f1-4275-9377-789ed9dc6a0b.png",
  "4d68e345-82fa-493d-949d-32e718ae1ee0.png",
  "aa9accde-5c2e-44ae-b645-9ce05ebb0d52.png",
  "7ecca402-b678-4d2c-95b1-a7e5f6ac2d13.png",
  "0614f64e-61b1-4e00-93a6-5146298d938a.png",
  "0fee7b0a-50fe-4849-8156-a6aa586d117b.png",
  "61a0859f-3a94-4200-a240-808b0f1228ad.png"
];
const output = join(process.cwd(), "public", "assets");
const origin = "https://meubemestar.floot.app/_cdn/static";

await mkdir(output, { recursive: true });
for (const file of files) {
  const destination = join(output, file);
  try {
    await access(destination);
    continue;
  } catch {}
  const response = await fetch(`${origin}/${file}`);
  if (!response.ok) throw new Error(`Could not download ${file}: HTTP ${response.status}`);
  await writeFile(destination, Buffer.from(await response.arrayBuffer()));
  console.log(`Downloaded ${file}`);
}
console.log(`Visual assets ready: ${files.length}`);
