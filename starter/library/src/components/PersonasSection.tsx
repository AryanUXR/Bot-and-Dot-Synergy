import { useState } from "react";
import { motion } from "framer-motion";
import { personas as defaultPersonas, type Persona } from "@/data/personas";
import type { OldPersona } from "@/data/oldPersonas";
import PersonaCard from "./PersonaCard";
import PersonaModal from "./PersonaModal";

import arjunAsset from "@/assets/arjun-son.png.asset.json";
import vimalAsset from "@/assets/vimal-elder.png.asset.json";
import kavitaAsset from "@/assets/kavita-caregiver.png.asset.json";

const defaultPersonaImages: Record<string, string> = {
  "arjun-son": arjunAsset.url,
  "vimal-elder": vimalAsset.url,
  "kavita-caregiver": kavitaAsset.url,
};

interface PersonasSectionProps {
  personasOverride?: (Persona | OldPersona)[];
  imagesOverride?: Record<string, string>;
  viewOnly?: boolean;
  bannerText?: string;
  heading?: string;
  subheading?: string;
}

const PersonasSection = ({
  personasOverride,
  imagesOverride,
  viewOnly = false,
  bannerText,
  heading = "Care for the people who cared for us, close to home.",
  subheading = "Arjun needs an attendant for his mother in Kothrud. Vimal wants a day centre near home. Kavita is a trained caregiver looking for work nearby. Call Saathi Seva as any of them.",
}: PersonasSectionProps) => {
  const personasList = personasOverride ?? defaultPersonas;
  const imageMap = imagesOverride ?? defaultPersonaImages;

  const [selectedPersona, setSelectedPersona] = useState<string | null>(null);
  const currentPersona = personasList.find((p) => p.id === selectedPersona) || null;

  return (
    <section className="relative overflow-x-clip pt-28 md:pt-32 pb-20 md:pb-24 px-5 md:px-10 lg:px-[60px] min-h-screen">
      <div className="max-w-[1400px] mx-auto relative z-10">
        {bannerText && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8 rounded-xl border border-electric-blue/30 bg-electric-blue/10 px-5 py-4 font-body text-sm text-teal-dark"
          >
            {bannerText}
          </motion.div>
        )}

        {/* Header */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="font-heading font-bold text-3xl md:text-4xl lg:text-5xl text-teal-dark tracking-normal"
        >
          {heading}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="font-body text-lg md:text-xl text-slate-grey leading-relaxed max-w-[700px] mt-4"
        >
          {subheading}
        </motion.p>


        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 mt-8">
          {personasList.map((persona, i) => (
            <PersonaCard
              key={persona.id}
              persona={persona}
              image={imageMap[persona.id]}
              index={i}
              onClick={() => setSelectedPersona(persona.id)}
            />
          ))}
        </div>
      </div>

      {/* Modal */}
      <PersonaModal
        persona={currentPersona}
        image={currentPersona ? imageMap[currentPersona.id] : ""}
        isOpen={!!selectedPersona}
        onClose={() => setSelectedPersona(null)}
        viewOnly={viewOnly}
      />
    </section>
  );
};

export default PersonasSection;
