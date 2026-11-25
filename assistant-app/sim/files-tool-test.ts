import { runTool } from "../src/lib/tools";
const p: any = { id: "t", workspace: "w", assets: {}, ui: [], transcript: [] };
const ev: string[] = []; const emit = (e: any) => ev.push(e.type + ":" + e.kind);
const show = (r: any) => console.log(r.ok, "|", r.summary, "|", r.result.slice(0, 110));
show(await runTool("write_document", { id: "note-dc", title: "Concept note", markdown: "# Note\n\nFirst version of the note." }, p, emit));
show(await runTool("write_document", { id: "note-dc", title: "Concept note v2", markdown: "# Note\n\nSecond version, corrected." }, p, emit));
show(await runTool("write_document", { id: "bad-one", title: "Has phone", markdown: "# X\n\nCall Meena on 98765 43210 today, or 112." }, p, emit));
show(await runTool("make_table", { id: "list", title: "Survey list", columns: ["A", "B"], rows: [["1"], ["2", "3", "4"]] }, p, emit));
console.log(p.assets.files.length, p.assets.files.map((f: any) => f.title), JSON.stringify(p.assets.files[1].rows), ev.join(" "));
