// Datos semilla de la taxonomía (EPIC-04, US-04.1.1). Los carga `bun run db:seed` (ver ./seed.ts).
//
// LISTA INICIAL Y PROVISIONAL: la redactó el equipo a partir de oficios artesanales conocidos del Perú y está
// pendiente de validación cualitativa con artesanos (DOM §15, AC1 de US-04.1.1). Faltan materiales y regiones.
//
// Reglas de edición (contrato del módulo):
// - Los IDs son fijos y estables de por vida: nunca se cambian ni se reutilizan. Un término nuevo lleva un
//   UUIDv7 nuevo (`generateId()` de @ruwaqmaqui/core); uno que se retira se marca con `deleted_at`, no se borra.
// - Corregir nombre, descripción o slug de un ID existente es válido: la semilla actualiza la fila.
// - Los textos están en español (`locale: "es"`), su idioma original (ADR-0004).

export interface TechniqueSeed {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface CraftSeed extends TechniqueSeed {
  techniques: TechniqueSeed[];
}

export const SEED_LOCALE = "es";

export const CRAFT_SEED: readonly CraftSeed[] = [
  {
    id: "01a2828e-5401-732c-ae52-c70ab49a8a62",
    slug: "textileria",
    name: "Textilería",
    description: "Tejidos hechos a mano con fibras de algodón, alpaca, oveja o llama.",
    techniques: [
      {
        id: "01a2828e-5402-7012-89b7-2ee6d3daae40",
        slug: "telar-de-cintura",
        name: "Telar de cintura",
        description:
          "Telar sujeto a un punto fijo y a la cintura de quien teje, que regula la tensión con el cuerpo.",
      },
      {
        id: "01a2828e-5402-7013-8f14-a17d0603eaeb",
        slug: "telar-de-pedal",
        name: "Telar de pedal",
        description: "Telar de estructura fija que abre la urdimbre con pedales.",
      },
      {
        id: "01a2828e-5402-7014-805e-91d94a18f487",
        slug: "tejido-a-palitos",
        name: "Tejido a palitos",
        description: "Tejido de punto con agujas o palillos.",
      },
      {
        id: "01a2828e-5402-7015-88d4-e6ea79dcd78c",
        slug: "bordado",
        name: "Bordado",
        description: "Decoración de una tela con puntadas de hilo.",
      },
      {
        id: "01a2828e-5402-7016-be76-ec1e60fa83a3",
        slug: "tenido-con-tintes-naturales",
        name: "Teñido con tintes naturales",
        description: "Teñido de fibras con plantas, minerales o insectos como la cochinilla.",
      },
    ],
  },
  {
    id: "01a2828e-5402-7017-b993-53bd65512473",
    slug: "ceramica",
    name: "Cerámica",
    description: "Piezas de arcilla modeladas a mano o en torno y cocidas.",
    techniques: [
      {
        id: "01a2828e-5402-7018-a03c-1701eb6b1972",
        slug: "modelado-a-mano",
        name: "Modelado a mano",
        description: "Forma de la pieza construida a mano, sin torno.",
      },
      {
        id: "01a2828e-5402-7019-9e64-17c8792e4cd3",
        slug: "torno",
        name: "Torno",
        description: "Pieza levantada sobre un torno giratorio.",
      },
      {
        id: "01a2828e-5402-701a-9131-9d713d30234f",
        slug: "paleteado",
        name: "Paleteado",
        description: "Modelado golpeando la arcilla con una paleta de madera contra un soporte.",
      },
      {
        id: "01a2828e-5402-701b-844e-c2d3dcda8a05",
        slug: "decoracion-en-negativo",
        name: "Decoración en negativo",
        description:
          "Motivos que quedan en el color de la arcilla al ahumar el resto de la superficie.",
      },
      {
        id: "01a2828e-5402-701c-b89b-855deeb267de",
        slug: "brunido",
        name: "Bruñido",
        description: "Pulido de la superficie antes de la cocción para darle brillo.",
      },
    ],
  },
  {
    id: "01a2828e-5402-701d-adad-1e802c908a61",
    slug: "mates-burilados",
    name: "Mates burilados",
    description: "Calabazas secas decoradas con incisiones.",
    techniques: [
      {
        id: "01a2828e-5402-701e-864a-60f392052019",
        slug: "burilado",
        name: "Burilado",
        description: "Incisión de escenas y motivos con un buril.",
      },
      {
        id: "01a2828e-5402-701f-82ab-9361b891a993",
        slug: "quemado",
        name: "Quemado",
        description: "Sombreado de la superficie con una brasa o una punta caliente.",
      },
    ],
  },
  {
    id: "01a2828e-5402-7020-b715-7fdc7f765642",
    slug: "imagineria-y-retablos",
    name: "Imaginería y retablos",
    description: "Figuras y cajas escénicas modeladas o talladas y pintadas a mano.",
    techniques: [
      {
        id: "01a2828e-5402-7021-b820-9abb29e80d3e",
        slug: "retablo",
        name: "Retablo",
        description: "Caja de madera con puertas que contiene escenas de figuras pequeñas.",
      },
      {
        id: "01a2828e-5402-7022-be2b-f34ad19ff5a2",
        slug: "modelado-en-pasta",
        name: "Modelado en pasta",
        description: "Figuras modeladas en una pasta de yeso y harina o papa.",
      },
      {
        id: "01a2828e-5402-7023-be13-13abbde6a189",
        slug: "policromia",
        name: "Policromía",
        description: "Pintura a mano de figuras y piezas en varios colores.",
      },
    ],
  },
  {
    id: "01a2828e-5402-7024-a0c0-e80fc2f911c6",
    slug: "orfebreria",
    name: "Orfebrería y platería",
    description: "Objetos y joyas de plata u otros metales trabajados a mano.",
    techniques: [
      {
        id: "01a2828e-5402-7025-b102-48f305f006f5",
        slug: "filigrana",
        name: "Filigrana",
        description: "Hilos finos de metal enrollados y soldados formando un encaje.",
      },
      {
        id: "01a2828e-5402-7026-99b9-bccf8fced852",
        slug: "repujado",
        name: "Repujado",
        description: "Relieve obtenido golpeando una lámina de metal por el reverso.",
      },
      {
        id: "01a2828e-5402-7027-b7a5-d17d6df42da2",
        slug: "cincelado",
        name: "Cincelado",
        description: "Detalles grabados en la superficie del metal con cinceles.",
      },
    ],
  },
  {
    id: "01a2828e-5402-7028-825a-24e6ba45363c",
    slug: "tallado-en-piedra",
    name: "Tallado en piedra",
    description: "Figuras y objetos tallados en piedra.",
    techniques: [
      {
        id: "01a2828e-5402-7029-9d79-4a7d02e6c3bc",
        slug: "piedra-de-huamanga",
        name: "Piedra de Huamanga",
        description: "Tallado en alabastro, una piedra blanda y translúcida.",
      },
    ],
  },
  {
    id: "01a2828e-5402-702a-8b69-23bf87d563ea",
    slug: "tallado-en-madera",
    name: "Tallado en madera",
    description: "Figuras, relieves y objetos tallados en madera.",
    techniques: [
      {
        id: "01a2828e-5402-702b-8a4a-d9039a7340a7",
        slug: "talla-en-relieve",
        name: "Talla en relieve",
        description: "Motivos que sobresalen de un fondo plano de madera.",
      },
      {
        id: "01a2828e-5403-77a7-bca3-b798198594ec",
        slug: "talla-de-bulto",
        name: "Talla de bulto",
        description: "Figuras exentas que se pueden ver por todos sus lados.",
      },
    ],
  },
  {
    id: "01a2828e-5403-77a8-ae0c-ee6e7edf66f4",
    slug: "cesteria-y-fibras-vegetales",
    name: "Cestería y fibras vegetales",
    description: "Cestos, esteras, sombreros y otros objetos tejidos con fibras vegetales.",
    techniques: [
      {
        id: "01a2828e-5403-77a9-99f6-ea6dca6f6f1c",
        slug: "tejido-en-totora",
        name: "Tejido en totora",
        description: "Tejido con totora, una planta acuática de tallos largos.",
      },
      {
        id: "01a2828e-5403-77aa-a651-7df17607f391",
        slug: "tejido-en-paja-toquilla",
        name: "Tejido en paja toquilla",
        description: "Tejido fino con fibra de paja toquilla, usado en sombreros.",
      },
    ],
  },
  {
    id: "01a2828e-5403-77ab-9d3f-0465f1234c0f",
    slug: "hojalateria",
    name: "Hojalatería",
    description: "Objetos decorativos y utilitarios de hojalata cortada, repujada y pintada.",
    techniques: [
      {
        id: "01a2828e-5403-77ac-8956-f79d7f42fc12",
        slug: "hojalata-repujada",
        name: "Hojalata repujada",
        description: "Relieves marcados a mano sobre la lámina de hojalata.",
      },
      {
        id: "01a2828e-5403-77ad-88ee-9f1a3248834e",
        slug: "hojalata-pintada",
        name: "Hojalata pintada",
        description: "Piezas de hojalata decoradas con pintura.",
      },
    ],
  },
];
