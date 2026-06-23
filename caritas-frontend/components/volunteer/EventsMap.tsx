"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { CalendarDays } from "lucide-react";
import { getSlotsLabel } from "@/lib/events-utils";
import type { EventItem, Sede } from "@/lib/types";
import type { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";

const MapContainer = dynamic(() => import("react-leaflet").then((m) => m.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then((m) => m.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then((m) => m.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then((m) => m.Popup), { ssr: false });

interface EventsMapProps {
  ciudad?: string;
  localEvents: EventItem[];
  sedes: Sede[];
  mapEvents: EventItem[];
  onSelectEvent: (event: EventItem) => void;
}

/** Sección "Cerca de ti": carrusel de eventos locales + mapa Leaflet con sedes y eventos. */
export function EventsMap({ ciudad, localEvents, sedes, mapEvents, onSelectEvent }: EventsMapProps) {
  const [orangeIcon, setOrangeIcon] = useState<Icon | null>(null);

  useEffect(() => {
    import("leaflet").then((L) => {
      delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
      });
      setOrangeIcon(
        new L.Icon({
          iconUrl:
            "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-orange.png",
          shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        }),
      );
    });
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-sm">
      <h2 className="text-2xl font-black mb-2 text-slate-800">
        Cerca de ti {ciudad ? `en ${ciudad}` : ""}
      </h2>

      <div className="flex overflow-x-auto gap-4 pb-6 mb-6 no-scrollbar mt-6">
        {localEvents.length === 0 ? (
          <p className="text-slate-400 italic text-sm">No hay eventos locales para mostrar.</p>
        ) : (
          localEvents.map((evento, idx) => (
            <div
              key={idx}
              onClick={() => onSelectEvent(evento)}
              className="min-w-[280px] bg-slate-50 border border-slate-200 p-5 rounded-2xl hover:border-red-300 hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-red-600 text-sm font-bold">
                  <CalendarDays size={16} /> {evento.fecha || "Próximamente"}
                </div>
                <span className="text-xs font-bold bg-blue-100 text-blue-600 px-2 py-1 rounded-full">
                  {getSlotsLabel(evento)}
                </span>
              </div>
              <h3 className="font-bold text-slate-800 mb-2 line-clamp-1">{evento.titulo}</h3>
            </div>
          ))
        )}
      </div>

      <div className="w-full bg-[#e2e8f0] rounded-2xl h-[450px] overflow-hidden border border-slate-200 relative z-0">
        <MapContainer center={[41.1189, 1.2445]} zoom={9} style={{ height: "100%", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          {sedes.map((sede, idx) =>
            sede.LATITUD && sede.LONGITUD ? (
              <Marker
                key={`sede-${idx}`}
                position={[parseFloat(sede.LATITUD), parseFloat(sede.LONGITUD)]}
              >
                <Popup>
                  <strong>{sede["CÀRITAS"]}</strong>
                  <br />
                  <span>{sede["ADREÇA"]}</span>
                </Popup>
              </Marker>
            ) : null,
          )}

          {orangeIcon &&
            mapEvents.map((evento, idx) =>
              evento.lat && evento.lng ? (
                <Marker key={`evento-${idx}`} position={[evento.lat, evento.lng]} icon={orangeIcon}>
                  <Popup>
                    <div className="min-w-[180px] p-1 font-sans">
                      <strong className="text-orange-600 block mb-2 border-b border-orange-100 pb-1 text-[13px] uppercase tracking-wide">
                        🎯 Evento
                      </strong>
                      <span className="font-bold text-slate-800 block mb-1 text-sm leading-tight">
                        {evento.titulo}
                      </span>
                      <span className="text-xs text-slate-500 block mb-4">
                        {evento.fecha || "Próximamente"}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(evento);
                        }}
                        className="text-blue-600 hover:text-blue-800 font-bold text-[13px] hover:underline flex items-center transition-colors"
                      >
                        Ver detalles e inscribirme &rarr;
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ) : null,
            )}
        </MapContainer>
      </div>
    </div>
  );
}
