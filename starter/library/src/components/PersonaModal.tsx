import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Persona } from "@/data/personas";
import type { OldPersona } from "@/data/oldPersonas";
import CallForm from "./CallForm";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface PersonaModalProps {
  persona: Persona | OldPersona | null;
  image: string;
  isOpen: boolean;
  onClose: () => void;
  viewOnly?: boolean;
}

const formGradient = "var(--gradient-teal-dark)";

const isNewPersona = (p: Persona | OldPersona): p is Persona => "hindi" in p.questions;



const PersonaModal = ({ persona, image, isOpen, onClose, viewOnly = false }: PersonaModalProps) => {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  if (!persona) return null;

  const hindiQuestions = "hindi" in persona.questions ? persona.questions.hindi : null;
  const questionList = hindiQuestions ?? ("english" in persona.questions ? persona.questions.english : []);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4 md:p-6">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, y: 60, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative bg-card rounded-3xl max-w-[1100px] w-full max-h-[90vh] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.24)]"
          >
            {/* Close */}
            <Button variant="ghost" size="icon"
              onClick={onClose}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-bright-grey/80 backdrop-blur-md flex items-center justify-center text-teal-dark hover:bg-bright-grey hover:rotate-90 transition-all duration-300 z-20"
              aria-label="Close modal"
            >
              <X size={20} />
            </Button>

            {/* Split layout: left info, right call form */}
            <div className={`flex flex-col ${viewOnly ? "" : "md:flex-row"} max-h-[90vh] overflow-y-auto md:overflow-hidden`}>
              {/* Left: Info */}
              <div className={viewOnly ? "w-full md:overflow-y-auto" : "md:w-[55%] md:overflow-y-auto"}>
                {/* Header image */}
                <div className="relative h-[200px] md:h-[220px] overflow-hidden">
                  <img
                    src={image}
                    alt={persona.name}
                    className="w-full h-full object-cover blur-[2px] scale-105"
                    style={"imagePosition" in persona && persona.imagePosition ? { objectPosition: persona.imagePosition } : undefined}
                  />
                  <div
                    className="absolute inset-0"
                    style={{ background: persona.gradientCSS, opacity: 0.9 }}
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-primary-foreground">
                    <motion.h2
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.3 }}
                      className="font-heading font-bold text-3xl md:text-4xl tracking-normal drop-shadow-md w-fit bg-teal-dark rounded px-1"
                    >
                      {persona.name}
                    </motion.h2>
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.5, delay: 0.4 }}
                      className="font-body w-fit text-sm text-primary-foreground bg-teal-dark rounded px-1 uppercase tracking-[0.05em] mt-1"
                    >
                      {persona.location}
                    </motion.p>
                  </div>
                </div>

                {/* Body */}
                <div className="p-6 md:p-8 space-y-8">
                  {/* About */}
                  <div>
                    <h3 className="font-heading font-semibold text-xl text-teal-dark border-l-4 border-teal pl-4 mb-4">
                      About {persona.name}
                    </h3>
                    {persona.about.map((p, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.5 + i * 0.1 }}
                        className="font-body text-sm text-slate-grey leading-[1.8] mb-3"
                      >
                        {p}
                      </motion.p>
                    ))}
                  </div>

                  {/* Questions */}
                  <div>
                    <h3 className="font-heading font-semibold text-xl text-teal-dark border-l-4 border-electric-blue pl-4 mb-4">
                      Questions they might ask
                    </h3>
                    <div
                      className="rounded-xl p-6"
                      style={{ background: "hsl(var(--bright-grey))", borderLeft: `4px solid ${persona.locationColor}` }}
                    >
                      <ul className="space-y-0" lang={hindiQuestions ? "hi" : undefined}>
                        {questionList.map((q, i) => (
                          <motion.li
                            key={i}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.3, delay: i * 0.05 }}
                            className="relative pl-6 py-2.5 font-body text-sm text-slate-grey border-b border-border last:border-0"
                          >
                            <span className="absolute left-0 top-2.5 text-electric-blue font-semibold text-xs">▸</span>
                            {q}
                          </motion.li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Call Form */}
              {!viewOnly && isNewPersona(persona) && (
                <div className="md:w-[45%] md:border-l border-t md:border-t-0 border-bright-grey flex flex-col justify-center p-6 md:p-8 bg-bright-grey/30">
                  <CallForm
                    selectedPersona={persona}
                    gradient={formGradient}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default PersonaModal;
