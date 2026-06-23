"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { ROLE_NAMES } from "@/lib/roles";
import type { RoleId, User } from "@/lib/types";

interface RoleCard {
  id: RoleId;
  title: string;
  desc: string;
  color: string;
  img: string;
}

const CARDS: RoleCard[] = [
  {
    id: "volunteer",
    title: "VOLUNTARIADO",
    desc: "Únete a la red de ayuda presencial",
    color: "bg-red-600",
    img: "https://images.pexels.com/photos/6646923/pexels-photo-6646923.jpeg",
  },
  {
    id: "donor",
    title: "DONACIONES",
    desc: "Aporta recursos, alimentos o fondos",
    color: "bg-amber-500",
    img: "https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?q=80&w=800&auto=format&fit=crop",
  },
  {
    id: "beneficiary",
    title: "SOLICITAR AYUDA",
    desc: "Recibe apoyo de la comunidad",
    color: "bg-blue-600",
    img: "https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=800&auto=format&fit=crop",
  },
];

interface RoleCardsProps {
  user: User | null;
  onSelect: (id: RoleId) => void;
}

/** Las 3 tarjetas de rol del dashboard. */
export function RoleCards({ user, onSelect }: RoleCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
      {CARDS.map((card) => {
        const hasRole = user?.rol?.includes(ROLE_NAMES[card.id]);
        return (
          <div
            key={card.id}
            onClick={() => onSelect(card.id)}
            className={`relative h-[320px] rounded-[2.5rem] overflow-hidden shadow-xl group cursor-pointer border-[3px] transition-all duration-300 ${hasRole ? "border-transparent ring-4 ring-green-400/30" : "border-transparent hover:border-white"}`}
          >
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
              style={{ backgroundImage: `url(${card.img})` }}
            ></div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/95 via-slate-900/40 to-transparent"></div>
            {hasRole && (
              <div className="absolute top-6 right-6 z-20 flex items-center gap-1.5 bg-green-500 text-white px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg backdrop-blur-md border border-white/20">
                <CheckCircle2 size={14} /> Activo
              </div>
            )}
            <div className="absolute inset-0 p-8 flex flex-col justify-end z-10 text-white">
              <h3 className="text-3xl font-black mb-2 tracking-tight group-hover:-translate-y-1 transition-transform">
                {card.title}
              </h3>
              <p className="text-slate-300 text-sm font-medium mb-6 line-clamp-2">{card.desc}</p>
              <div
                className={`inline-flex items-center self-start gap-2 px-5 py-2.5 rounded-full font-black text-sm uppercase tracking-widest transition-colors ${hasRole ? card.color + " text-white" : "bg-white/20 backdrop-blur-md hover:bg-white hover:text-slate-900"}`}
              >
                {hasRole ? "Entrar al Panel" : "Configurar Perfil"} <ArrowRight size={16} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
