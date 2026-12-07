---
name: blue-dots-knowledge-base
description: The Blue Dots document library, kept locally, and the way to answer from it. Finds which of the comms team's documents covers a question (Key Details, Key Insights, the Wadhwani Update, the Leading Indicators note, Use Cases, the Ghaziabad and EkStep decks, the Brand Guidelines), reads the right section, and answers with the document and section, page or slide as its source, using the newest figure when documents disagree. Also adds new or changed documents from the comms team's Drive folder so the library keeps growing. Use it whenever anyone asks what Blue Dots is, how it works, what has been seen in Ghaziabad or Dharwad, live profile or job counts, any dot colour, partners, scale, projections, the voice agents, the brand, or "where does it say", "which document", "what's the latest number", "cite this", even if they don't mention documents, and whenever someone says the comms team added, changed or shared a document. Prefer it over memory or older notes for any Blue Dots fact or figure.
---

# Blue Dots knowledge base

The comms team keeps a library of Blue Dots documents and a Reference Index that says which document to trust for what. This skill holds a local copy of both, so answers never wait on Google Drive, and a way to add documents as the library grows.

Most questions come through the **Blue Dots Assistant**, from officials, partners, funders, founders and the team. They want an answer they can rely on and repeat, with a source they could open. They don't need to see how the answer was found.

## What's here

| File | What it is | When to read it |
|---|---|---|
| `index.md` | The comms team's Reference Index: the documents, where to look by topic, which figure to use, and what to do when nothing covers a question | First, for every question |
| `library/*.md` | One file per document, its own words, marked `## Page n`, `## Slide n: title` or by its section headings | To read the section the index points to |
| `catalog.json` | Each document's short name, local file, Drive id and Drive version, plus documents still expected | When syncing, or to see what's missing |
| `scripts/kb.py` | `find` words across the library, `diff` a Drive listing against the catalog, `check` the library is consistent | Finding a passage fast; syncing; after any change |

## Answering a question

1. **Route.** Find the topic in `index.md` section 2. "Look first" is the best source; "Also covered in" are the others. If the topic isn't listed, run `python3 scripts/kb.py find <two or three key words>` to see where the library mentions it.
2. **Read the passage.** Open that document in `library/` at the section, page or slide named, and answer from its words. The index is a map, not a source: never answer from the index's description alone, because the wording and figures live in the document.
3. **Pick the figure.** For any number, follow `index.md` section 3. The Wadhwani Update comes first, with its cut-off date ("cumulative to 4 November 2026"). Then Key Insights, then Key Details, then the Leading Indicators note, then the Ghaziabad deck. (The comms index doesn't rank the Leading Indicators note; placing it after Key Details is a local reading until they say otherwise.) The EkStep deck comes last because it's a working draft, and its blank and placeholder slides are never cited. If an older document gives a different figure, give the newer one and leave the older one out, unless the person quotes the older figure or asks why they differ; then say plainly which is newer and why it supersedes. (The index's "How to cite" note and its section 3 pull different ways on this; this is the reading that keeps answers short.) For example: for the voice call, "about 1 minute 40 seconds and about ₹2", not the note's "2 minutes".
   - **Quote figures as written,** with their own hedges (over, about, nearly). A total or percentage the document prints (the Wadhwani Update's "Together" column) is fine to use. Don't add up, average or turn counts into percentages yourself, even when it looks helpful: a figure no document states can't be checked or defended by the person repeating it. Give the parts and let them add.
   - **When a document disagrees with itself,** as the Wadhwani Update's Dharwad voice share does against its own table, give the counts from the table and leave the conflicting percentage out. Don't work out a new one. Only raise the mismatch if someone asks about that percentage.
   - **Say what is done and what is only proposed.** Projections, "could follow" steps and concept notes are not results; say so in the sentence that uses them.
4. **Answer, then cite.** Lead with the answer in plain words, in two to four sentences, then the source. Cite by short name and place, the way the index's "How to cite" asks: "Wadhwani Update, The numbers", "Key Details, section 5.4", "Ghaziabad deck, slide 9". Every document a fact or figure came from is named, even one you only took a single phrase from. Where a topic has a better and a second source, name the best one first. Use the place markers the library file actually has: where a file is marked by headings, not pages (the Wadhwani Update, Use Cases, Leading Indicators note and Brand Guidelines today), cite the heading, even when the index mentions a page number, and never guess one.
5. **Respect "Handle with care".** Each document's row in `index.md` section 1 says what to watch: projections in the Ghaziabad deck are labelled as projections; the Use Cases quotes are illustrative; the Leading Indicators note only covers Ghaziabad and Dharwad; Key Details has some figures that predate the Wadhwani Update. Carry the caveat into the answer when it changes what the person can claim, for example "a projection, not a result".

### What stays behind the scenes

The person sees the answer and a source they can name. They don't see the machinery. So don't mention the index, "Look first", file names, Drive ids, the catalog, the figure-precedence rules, or this skill. Don't say "according to my library" or "the index says". If someone asks what your sources are, name the documents by their full titles.

### When nothing covers it

Follow `index.md` section 4. Don't say "it's not in the documents", and don't guess or fill the gap from general knowledge. Lead with what you can give: one to three closely related facts the library does have, cited as usual. Then warmly point the person to the Blue Dots team at hello@bluedotseconomy.org, in your own words each time and at most once per reply. Section 4 lists the topics known to fall here, such as total district count, pricing, other platforms and CEO quotes. One exception: voice accuracy (word error rate) can be answered directly, because the Wadhwani Update says it wasn't formally measured in this phase.

A topic the index routes to a document that isn't in the library yet (Key Insights and the EkStep deck today; check `catalog.json`) counts as not covered until it arrives. Use the "Also covered in" sources instead if they answer it. The same goes for a passage marked `[unreadable in source]`: work from what is readable around it and the other sources, and never reconstruct what the missing figure or table might have said.

The index mentions "team notes" on some figures. Those notes aren't in the library, so the rules above stand in for them.

## Keeping the library growing

The library grows when the comms team adds or changes a document in the Drive folder (`catalog.json` → `drive_folder`). Sync when someone says a document was added or changed, when the Reference Index is updated, or before a release of the Blue Dots Assistant. Never sync in the middle of answering a person's question: that's the load the local copy exists to avoid.

1. **List the folder.** With the Drive connector, search `'<drive_folder>' in ancestors` with content snippets off. Save the JSON result to a scratch file and run `python3 scripts/kb.py diff <that file>`. It prints NEW, CHANGED and GONE files.
2. **Copy each new or changed document** into `library/<short-name>.md` with the Drive connector's read-file tool, faithfully: the document's own words in order, nothing summarised, with the same front matter as the other files (`short_name`, `title`, `drive_id`, `drive_modified`, `kind`, `pages` or `slides`, `extracted`). Mark pages, slides (with speaker notes) or the document's own headings exactly. Never guess a page number; use headings and `pages: unknown` if the page breaks can't be trusted.
3. **Re-read the Reference Index** (`catalog.json` → `index_doc`) into `index.md` if the comms team updated it. Their index is the authority on routing.
4. **Update `catalog.json`:** add or update the document's entry, remove it from `expected` if it was there, and set `last_sync`.
5. **Propose index rows when the comms team's index doesn't cover a new document yet.** Add them under a heading `## Local additions (not yet in the comms index)` at the end of `index.md`, in the same table shape, and tell the user so they can send them to the comms team. Their next index replaces the local additions.
6. **Run `python3 scripts/kb.py check`** and fix anything it reports.
7. **Tell the user what changed** in a few lines: documents added or updated, new topics they cover, any figure that now supersedes an older one, and anything that needs the comms team.

A GONE file keeps its local copy until the team confirms it was withdrawn; then remove it from the catalog and the library, and note which index rows now point nowhere.

## The Blue Dots Assistant

The assistant app (`assistant-app/`) builds its knowledge into the server at release time with `assistant-app/scripts/bake-knowledge.mjs`, so the deployed app never reads Drive or this folder at runtime. Wiring this library in means adding `knowledge-base/index.md` and the library files to that script, and lining up the assistant's existing citation codes and checked facts table (`counsel/facts.json`) with the index's rules. That is a change to the app, made and checked on UAT like any other release.
