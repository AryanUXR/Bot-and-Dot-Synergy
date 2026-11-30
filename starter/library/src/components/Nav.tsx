import blueDotsLogo from "@/assets/blue-dots-logo.png.asset.json";

const Nav = () => (
  <nav className="fixed top-0 left-0 right-0 z-[1000] bg-gradient-to-r from-[#0B63CE] to-[#0A3D8F] border-b border-white/10 shadow-sm">
    <div className="max-w-[1400px] mx-auto flex items-center justify-between px-6 md:px-10 lg:px-[60px] h-20 gap-4">
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <img src={blueDotsLogo.url} alt="Blue Dots AI — Seeded by EkStep" className="h-9 sm:h-12 w-auto shrink-0" width={899} height={290} />
        <span className="h-7 sm:h-9 w-px bg-white/25 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <span className="block font-heading font-bold text-lg sm:text-2xl text-white truncate">Saathi Seva</span>
          <p className="font-body text-xs text-white/80 -mt-0.5 truncate">Helps families in Pune find home care, day care and nursing for elders nearby</p>
        </div>
      </div>
    </div>
  </nav>
);

export default Nav;
