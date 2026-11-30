# The Dots library bot page: the reference code

Copied on 30 Nov 2026 from `saathi-seva-bot-pune` (Lovable project `3acb5e84-c0ac-4aa6-8066-ae8be6d2d38a`, commit `f979b7d`). The same components run in all six November bot projects (Saathi Seva, Pet Saathi, Sakhi, Sahayika, Kisaan Saathi, Parivar Saathi).

This is the standard. To build a bot page, copy these files and change only `src/data/personas.ts`, the Nav text, the heading and subheading, and the Footer line. `../UI-SPEC.md` explains every persona field.

Left out on purpose: the shadcn `ui/` folder, the image assets, the call relay (`supabase.functions.invoke("initiate-call")`) and the archived personas of the projects this one was remixed from.

Used by: the assistant's share page (`assistant-app/src/components/LibraryBotPage.tsx`, a faithful port) and the prototype viewer (`viewer/src/pages/BotPage.tsx`).
