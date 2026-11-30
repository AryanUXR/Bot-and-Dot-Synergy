import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import type { Persona } from "@/data/personas";
import { personas } from "@/data/personas";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface CallFormProps {
  selectedPersona?: Persona;
  gradient: string;
}

const countryCodes = [
  { code: "+91", flag: "🇮🇳", label: "India" },
  { code: "+27", flag: "🇿🇦", label: "South Africa" },
  { code: "+1", flag: "🇺🇸", label: "USA" },
];

export function buildPersonaText(p: Persona): string {
  const role = "SEEKER";
  return `ROLE: ${role}\n\nName: ${p.fullName}\nArchetype: ${p.location}\n\nPersona Summary:\n${p.about.join("\n\n")}\n\nSample Questions:\n${p.questions.hindi.map((q, i) => `${i + 1}. ${q}`).join("\n")}`;
}

const CallForm = ({ selectedPersona, gradient }: CallFormProps) => {
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [persona, setPersona] = useState(selectedPersona?.id || "");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (selectedPersona) {
      setPersona(selectedPersona.id);
    }
  }, [selectedPersona]);

  const isValid = phone.length >= 4 && /^\d+$/.test(phone) && persona;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;
    setLoading(true);
    setError("");
    try {
      const activePersona = personas.find(p => p.id === persona);
      const { data, error: fnError } = await supabase.functions.invoke("initiate-call", {
        body: {
          phone,
          countryCode,
          personaId: activePersona?.id || "",
        },
      });
      if (fnError) throw fnError;
      if (!data?.success) throw new Error(data?.error || "Call failed");
      setSuccess(true);
      toast({ title: "Call initiated!", description: "Saathi Seva will call you in a few seconds." });
      setTimeout(() => setSuccess(false), 5000);
    } catch (err: any) {
      console.error("Call error:", err);
      setError(err.message || "Failed to initiate call. Please try again.");
      toast({ title: "Error", description: err.message || "Failed to initiate call", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="rounded-2xl p-6 md:p-8 border-2 border-background/30 shadow-[0_8px_32px_rgba(0,0,0,0.12)]"
      style={{ background: gradient }}
    >
      <h3 className="font-heading font-bold text-2xl md:text-[28px] text-primary-foreground text-center mb-8 drop-shadow-sm">
        {selectedPersona ? `Call as ${selectedPersona.name}` : "Try Saathi Seva"}
      </h3>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Phone */}
        <div>
          <label className="block w-fit font-body font-semibold text-sm text-primary-foreground bg-teal-dark rounded px-1 mb-2.5">
            Your Phone Number
          </label>
          <div className="flex flex-col lg:flex-row gap-2">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-[160px] shrink-0 bg-background border-2 border-background/30 rounded-[10px] px-2 py-4 font-body text-[14px] text-teal-dark focus:border-electric-blue focus:ring-2 focus:ring-electric-blue/10 outline-none transition-all duration-300"
            >
              {countryCodes.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} {c.flag} {c.label}
                </option>
              ))}
            </select>
            <div className="flex-1 min-w-0 relative">
              <input
                type="tel"
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 15))
                }
                placeholder="Enter mobile number"
                className="w-full bg-background border-2 border-background/30 rounded-[10px] px-4 py-4 font-body text-[13px] text-teal-dark placeholder:text-slate-grey/60 placeholder:text-[13px] focus:border-electric-blue focus:ring-2 focus:ring-electric-blue/10 outline-none transition-all duration-300"
              />
              {phone.length >= 4 && (
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-teal text-lg">
                  ✓
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Persona */}
        <div>
          <label className="block w-fit font-body font-semibold text-sm text-primary-foreground bg-teal-dark rounded px-1 mb-2.5">
            Call as Persona
          </label>
          <select
            value={persona}
            onChange={(e) => setPersona(e.target.value)}
            className="w-full bg-background border-2 border-background/30 rounded-[10px] px-4 py-4 font-body text-[15px] text-teal-dark focus:border-electric-blue focus:ring-2 focus:ring-electric-blue/10 outline-none transition-all duration-300 disabled:opacity-80"
          >
            <option value="">Select a persona...</option>
            {personas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.dropdownLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Submit */}
        {error && (
          <div className="rounded-lg bg-teal-dark border border-background/40 px-4 py-3 text-primary-foreground text-sm font-body">
            {error}
          </div>
        )}
        <Button variant="default"
          type="submit"
          disabled={!isValid || loading}
          className="w-full gradient-teal-dark text-primary-foreground font-heading font-bold text-lg py-[18px] rounded-xl shadow-[0_6px_24px_rgba(0,0,0,0.15)] hover:-translate-y-0.5 hover:shadow-[0_10px_32px_rgba(0,0,0,0.2)] active:scale-[0.98] transition-all duration-300 disabled:opacity-60 disabled:hover:translate-y-0 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Connecting...
            </span>
          ) : success ? (
            "✅ Call Initiated!"
          ) : (
            "Call me →"
          )}
        </Button>

        <p className="font-body text-[13px] text-primary-foreground bg-teal-dark rounded px-2 py-1 text-center italic">
          {(() => {
            const activePersona = personas.find(p => p.id === persona);
            return activePersona
              ? "Saathi Seva will call you in Hindi. Talk as this person for 2 to 3 minutes."
              : "Pick a persona and Saathi Seva will call you";
          })()}
        </p>
      </form>
    </motion.div>
  );
};

export default CallForm;
