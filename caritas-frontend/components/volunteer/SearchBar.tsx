"use client";

import { Search, Loader2, Mic, MicOff } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  onToggleRecording: () => void;
  isRecording: boolean;
  isSearching: boolean;
}

/** Barra de búsqueda del voluntario con dictado por voz. */
export function SearchBar({
  value,
  onChange,
  onSearch,
  onToggleRecording,
  isRecording,
  isSearching,
}: SearchBarProps) {
  return (
    <div
      className={`bg-white p-4 rounded-3xl flex items-center gap-4 mb-12 border shadow-sm transition-all ${isRecording ? "border-red-400 ring-4 ring-red-50" : "border-slate-200 focus-within:border-slate-400 focus-within:ring-4 focus-within:ring-slate-50"}`}
    >
      <Search className="text-slate-400 ml-3" size={24} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onSearch()}
        placeholder={isRecording ? "Escuchando..." : "Ej: Tengo la furgoneta vacía esta tarde..."}
        className="flex-1 bg-transparent border-none outline-none px-2 text-slate-700 placeholder:text-slate-400 text-lg"
        disabled={isRecording}
      />
      <button
        onClick={onSearch}
        disabled={isSearching || isRecording || !value.trim()}
        className="bg-slate-100 text-slate-700 px-6 py-4 rounded-full font-bold hover:bg-slate-200 transition disabled:opacity-50"
      >
        {isSearching ? <Loader2 className="animate-spin" size={20} /> : "Buscar"}
      </button>
      <button
        onClick={onToggleRecording}
        disabled={isSearching}
        className={`${isRecording ? "bg-red-600 animate-pulse" : "bg-slate-900 hover:bg-black"} text-white px-6 py-4 rounded-full font-bold transition flex items-center gap-2 shadow-md disabled:opacity-50`}
      >
        {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
        <span className="hidden sm:inline">{isRecording ? "Detener" : "Voz"}</span>
      </button>
    </div>
  );
}
