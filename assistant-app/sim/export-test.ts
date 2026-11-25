// Renders every item of a sample project in every format into the scratchpad, to look at.
import fs from "node:fs";
import path from "node:path";
import { items } from "../src/lib/export/content";
import { toCsv, toDocx, toPdf, toXlsx, docMarkdown } from "../src/lib/export/render";
const src = process.argv[2], out = process.argv[3];
const p = JSON.parse(fs.readFileSync(src, "utf8"));
p.assets.files = [
  { id: "a1", title: "Concept note for the District Collector", type: "doc", updated_at: 0, markdown: "# Concept note\n\nA **short** note with *emphasis* and a [link](https://example.org).\n\n## Ask\n\n1. Approve a pilot\n2. Name a nodal officer\n   - with a sub point\n\n> सहायता के लिए 112 पर कॉल करें। ₹500 ಕನ್ನಡ తెలుగు ଓଡ଼ିଆ অসমীয়া 🙂\n\n| Step | Who | When |\n|---|---|---|\n| Survey | NGO | Week 1 |\n| Launch | District | Week 4 |" },
  { id: "t1", title: "NGO list", type: "table", updated_at: 0, columns: ["Name", "Area", "Note"], rows: [["Asha Seva", "Ward 3", "=cmd"], ["Saathi, Trust", "मालवीय नगर", "says \"hi\""]] },
];
fs.mkdirSync(out, { recursive: true });
for (const i of items(p.assets)) {
  const n = path.join(out, i.id.replace(":", "-"));
  fs.writeFileSync(n + ".md", docMarkdown(i));
  fs.writeFileSync(n + ".docx", await toDocx(i));
  fs.writeFileSync(n + ".pdf", await toPdf(i));
  if (i.type === "table") { fs.writeFileSync(n + ".csv", toCsv(i)); fs.writeFileSync(n + ".xlsx", await toXlsx(i)); }
  console.log("ok", i.id);
}
