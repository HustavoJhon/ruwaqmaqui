// Categorías de producto (EPIC-08): clasifican las piezas por uso o tipo, ortogonales al oficio. Las carga
// `bun run db:seed` (ver ./category-seed.ts).
//
// LISTA INICIAL Y PROVISIONAL, como la de oficios (seed-data.ts), pendiente de validación con artesanos
// (DOM §15). Mismas reglas de edición: IDs fijos de por vida y textos en su idioma original (es).
import type { MaterialSeed } from "./vocabulary-seed-data";

export type CategorySeed = MaterialSeed;

export const CATEGORY_SEED: readonly CategorySeed[] = [
  {
    id: "01a295d8-5e7d-7000-858e-a9a7840c4f83",
    slug: "prendas-de-vestir",
    name: "Prendas de vestir",
    description:
      "Ropa tejida, bordada o confeccionada a mano: chompas, ponchos, polleras, chalecos.",
  },
  {
    id: "01a295d8-5e81-7000-bf07-3746c0aa649d",
    slug: "accesorios",
    name: "Accesorios",
    description: "Bolsos, chalinas, chullos, cinturones, sombreros y otros complementos.",
  },
  {
    id: "01a295d8-5e84-7000-8d3e-2dbb80a665a2",
    slug: "joyeria",
    name: "Joyería",
    description:
      "Aretes, collares, anillos, prendedores y piezas de orfebrería para llevar puestas.",
  },
  {
    id: "01a295d8-5e87-7000-adc6-8db62cb9d19d",
    slug: "textiles-para-el-hogar",
    name: "Textiles para el hogar",
    description: "Mantas, frazadas, cojines, caminos de mesa, alfombras y tapices.",
  },
  {
    id: "01a295d8-5e8a-7000-b83a-caa3113f573d",
    slug: "vajilla-y-cocina",
    name: "Vajilla y cocina",
    description: "Platos, tazas, cántaros, ollas y utensilios para la mesa y la cocina.",
  },
  {
    id: "01a295d8-5e8d-7000-811e-0cb3e3eb24ff",
    slug: "decoracion",
    name: "Decoración",
    description: "Piezas para el hogar: figuras, jarrones, espejos, candelabros y adornos.",
  },
  {
    id: "01a295d8-5e90-7000-a79a-cd18bfe65798",
    slug: "arte-y-coleccion",
    name: "Arte y piezas de colección",
    description: "Retablos, imaginería, mates burilados, tallas y obras únicas de colección.",
  },
  {
    id: "01a295d8-5e93-7000-bc69-66c509045643",
    slug: "cestos-y-contenedores",
    name: "Cestos y contenedores",
    description: "Cestas, canastas, baúles y cajas tejidos o tallados.",
  },
  {
    id: "01a295d8-5e96-7000-bf21-9987831cabe0",
    slug: "juguetes-y-miniaturas",
    name: "Juguetes y miniaturas",
    description: "Juguetes tradicionales, muñecos y miniaturas.",
  },
  {
    id: "01a295d8-5e99-7000-9d09-bfe0f6b136e4",
    slug: "instrumentos-musicales",
    name: "Instrumentos musicales",
    description: "Charangos, quenas, zampoñas, tambores y otros instrumentos hechos a mano.",
  },
];
