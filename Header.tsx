import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export function Logo({ size = 40 }: { size?: number }) {
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.6 }}
      className="flex shrink-0 items-center justify-center rounded-md bg-gold font-black text-navy"
    >
      K
    </div>
  );
}

export function Header({ back }: { back?: string }) {
  return (
    <header className="no-print border-b-4 border-gold bg-navy text-white">
      <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
        {back ? (
          <Link to={back} aria-label="Voltar" className="rounded-md bg-white/10 p-2">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        ) : (
          <Logo />
        )}
        <div className="leading-tight">
          <div className="text-lg font-black">K-BEÇA Torneadora e Retífica</div>
          <div className="text-xs font-bold uppercase tracking-widest text-gold">Off-line</div>
        </div>
      </div>
    </header>
  );
}
