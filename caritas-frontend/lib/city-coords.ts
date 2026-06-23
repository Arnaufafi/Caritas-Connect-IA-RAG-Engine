/**
 * Coordenadas de las ciudades principales de Cáritas Tarragona (antes en
 * api.py). Se usan para pintar los eventos en el mapa.
 */
export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Tarragona: { lat: 41.1189, lng: 1.2445 },
  Reus: { lat: 41.1561, lng: 1.1069 },
  Valls: { lat: 41.290110232678344, lng: 1.2509188229136172 },
  Salou: { lat: 41.07990485533638, lng: 1.1330683056059616 },
  Cambrils: { lat: 41.07045589881402, lng: 1.059917322216661 },
  Tortosa: { lat: 40.81101798410134, lng: 0.5212416965281889 },
  "El Vendrell": { lat: 41.222416573640075, lng: 1.5341207630430962 },
  "Vila-seca": { lat: 41.1114947785195, lng: 1.1466300063677244 },
};
