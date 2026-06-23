"use client";

import { useState } from "react";
import { ShoppingBag, Search, Truck } from "lucide-react";
import type { InventoryItem } from "@/lib/types";

interface InventoryGridProps {
  items: InventoryItem[];
  onRequest: (itemName: string) => void;
}

/** Catálogo completo del almacén con buscador. */
export function InventoryGrid({ items, onRequest }: InventoryGridProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filtered = items.filter(
    (item) =>
      item.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.categoria?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <section className="bg-slate-900 rounded-[3.5rem] p-10 text-white shadow-2xl border border-white/5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-12">
        <div>
          <h2 className="text-4xl font-black mb-3 flex items-center gap-4">
            <ShoppingBag className="text-blue-400" size={36} /> Catálogo de Existencias
          </h2>
          <p className="text-slate-400 text-lg">
            Busca cualquier objeto de nuestro inventario y te lo enviamos.
          </p>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={24} />
          <input
            type="text"
            placeholder="¿Qué necesitas? (ropa, muebles, leche...)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 pl-14 pr-6 outline-none focus:ring-2 focus:ring-blue-400 transition-all text-white text-lg placeholder:text-slate-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.length === 0 ? (
          <p className="col-span-full text-center py-20 text-slate-500 italic text-xl border border-dashed border-white/10 rounded-[2rem]">
            No hemos encontrado resultados...
          </p>
        ) : (
          filtered.map((item, idx) => (
            <div
              key={idx}
              className="bg-white/5 border border-white/10 p-8 rounded-[2.5rem] hover:bg-white/10 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex justify-between items-start mb-6">
                  <span className="text-xs font-black text-blue-400 bg-blue-400/10 px-4 py-1.5 rounded-full uppercase tracking-[0.15em]">
                    {item.categoria || "General"}
                  </span>
                  <span className="text-xs text-slate-500 font-bold bg-white/5 px-3 py-1 rounded-md">
                    Disp: {item.stock || 1}
                  </span>
                </div>
                <h3 className="text-2xl font-bold mb-3 group-hover:text-blue-400 transition-colors leading-tight">
                  {item.nombre}
                </h3>
                <p className="text-slate-400 text-sm mb-8 line-clamp-3 leading-relaxed">
                  {item.descripcion ||
                    "Recurso verificado por nuestro equipo de almacén, disponible para su entrega inmediata."}
                </p>
              </div>
              <button
                onClick={() => onRequest(item.nombre)}
                className="w-full py-4 bg-white text-slate-900 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-blue-400 hover:text-white transition-all transform active:scale-95"
              >
                <Truck size={20} /> LO NECESITO
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
