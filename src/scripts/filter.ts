/** Alérgenos que la persona ha pedido ocultar (se recuerdan mientras dura la visita). */
const KEY = 'barracu:alergenos';
let memory: string[] = [];
export const hiddenAllergens = (): string[] => {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]'); } catch { return memory; }
};
export const saveHiddenAllergens = (list: string[]) => {
  memory = list;
  try { sessionStorage.setItem(KEY, JSON.stringify(list)); } catch { /* sin almacenamiento */ }
  dispatchEvent(new Event('barracu:filtro'));
};
