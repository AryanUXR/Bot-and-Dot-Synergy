import { motion } from "framer-motion";
import type { Persona } from "@/data/personas";
import type { OldPersona } from "@/data/oldPersonas";

interface PersonaCardProps {
  persona: Persona | OldPersona;
  image: string;
  index: number;
  onClick: () => void;
}

const PersonaCard = ({ persona, image, index, onClick }: PersonaCardProps) => {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1, transition: { duration: 0.5, delay: index * 0.1 } }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -8, transition: { type: "tween", duration: 0.25 } }}
      transition={{ type: "tween", duration: 0.25 }}
      onClick={onClick}
      aria-label={`Open ${persona.name} persona`}
      className="group block w-full h-full flex flex-col text-left bg-card rounded-[20px] overflow-hidden cursor-pointer shadow-[0_4px_20px_rgba(0,0,0,0.08)] hover:shadow-[0_16px_48px_rgba(0,0,0,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 transition-shadow duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
    >
      {/* Top border accent */}
      <div
        className="h-1.5 origin-left"
        style={{ background: persona.gradientCSS }}
      />

      {/* Image */}
      <div className="relative h-[280px] overflow-hidden">
        <img
          src={image}
          alt={persona.name}
          className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-[600ms] ease-out"
          style={"imagePosition" in persona && persona.imagePosition ? { objectPosition: persona.imagePosition } : undefined}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 group-hover:opacity-50 transition-opacity duration-300 pointer-events-none" />
      </div>

      {/* Content */}
      <div className="p-7 flex-1">
        <h3 className="font-heading font-bold text-[28px] text-teal-dark tracking-normal mb-2">
          {persona.name}
        </h3>
        <p
          className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide mb-5"
          style={{ backgroundColor: `${persona.locationColor}1F`, color: "#1F2937" }}
        >
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: persona.locationColor }}
          />
          {persona.location}
        </p>
        <ul className="space-y-2">
          {persona.traits.map((trait, i) => (
            <li key={i} className="relative pl-6 font-body text-[15px] text-slate-grey leading-relaxed">
              <span className="absolute left-0 text-electric-blue font-semibold">→</span>
              <span className="block">{trait}</span>
            </li>
          ))}
        </ul>

      </div>
    </motion.button>
  );
};

export default PersonaCard;
