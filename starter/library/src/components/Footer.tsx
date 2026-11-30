import rayaLogo from "@/assets/raya-logo.png";

const Footer = () => {
  return (
    <footer className="border-t border-bright-grey bg-background">
      <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between px-6 md:px-10 lg:px-[60px] py-4 gap-3 sm:gap-0">
        <p className="font-body text-sm text-slate-grey">
          Blue Dots Pune · Care for elders across Pune
        </p>

        <div className="flex items-center gap-2 font-body text-sm text-slate-grey">
          <span>Voice AI Powered by</span>
          <img src={rayaLogo} alt="Raya" className="h-5 inline-block" />
        </div>
      </div>
    </footer>
  );
};

export default Footer;
