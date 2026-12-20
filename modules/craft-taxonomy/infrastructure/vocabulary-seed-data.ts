// Materiales y regiones de la taxonomía (EPIC-04, US-04.1.1). Los carga `bun run db:seed` (ver ./seed.ts).
//
// - Materiales: LISTA INICIAL Y PROVISIONAL, como la de oficios (seed-data.ts), pendiente de validación
//   cualitativa con artesanos (DOM §15).
// - Regiones: los 24 departamentos del Perú y la Provincia Constitucional del Callao, el primer nivel de
//   organización territorial. Otros países se añadirán con su propio countryCode.
// Mismas reglas de edición que seed-data.ts: IDs fijos de por vida y textos en su idioma original (es).

export interface MaterialSeed {
  id: string;
  slug: string;
  name: string;
  description: string;
}

export interface RegionSeed {
  id: string;
  countryCode: string;
  slug: string;
  name: string;
}

export const MATERIAL_SEED: readonly MaterialSeed[] = [
  {
    id: "01a295b8-74cc-776b-b3e8-0513fb620c41",
    slug: "algodon",
    name: "Algodón",
    description: "Fibra vegetal, incluido el algodón nativo de color.",
  },
  {
    id: "01a295b8-74d9-7349-a00a-ea6f9963b7a7",
    slug: "fibra-de-alpaca",
    name: "Fibra de alpaca",
    description: "Fibra animal fina de la alpaca, hilada a mano o industrialmente.",
  },
  {
    id: "01a295b8-74e5-778f-8e5a-4978305842f7",
    slug: "fibra-de-llama",
    name: "Fibra de llama",
    description: "Fibra animal de la llama, más gruesa que la de alpaca.",
  },
  {
    id: "01a295b8-74f2-7686-8eaa-168adf311920",
    slug: "lana-de-oveja",
    name: "Lana de oveja",
    description: "Fibra animal de oveja, hilada a mano o industrialmente.",
  },
  {
    id: "01a295b8-74fe-7123-ab32-e053e77a913c",
    slug: "tintes-naturales",
    name: "Tintes naturales",
    description: "Colorantes de plantas, minerales o cochinilla.",
  },
  {
    id: "01a295b8-750b-74f9-9065-5f8560f95af1",
    slug: "arcilla",
    name: "Arcilla",
    description: "Tierra plástica que se modela y se cuece.",
  },
  {
    id: "01a295b8-7518-7086-8879-88c666b2e438",
    slug: "plata",
    name: "Plata",
    description: "Metal trabajado en joyería, filigrana y platería.",
  },
  {
    id: "01a295b8-7525-7187-8578-cfea343f8edd",
    slug: "hojalata",
    name: "Hojalata",
    description: "Lámina de metal estañada que se corta, repuja y pinta.",
  },
  {
    id: "01a295b8-7532-7775-bce2-819a634bacdd",
    slug: "piedra-de-huamanga",
    name: "Piedra de Huamanga",
    description: "Alabastro blando de Ayacucho, fácil de tallar.",
  },
  {
    id: "01a295b8-753e-75fd-b746-6f7cfabb0012",
    slug: "madera",
    name: "Madera",
    description: "Madera tallada o torneada.",
  },
  {
    id: "01a295b8-754c-75a8-ae3c-ff898b9b19c7",
    slug: "mate",
    name: "Mate (calabaza seca)",
    description: "Calabaza seca que se decora por incisión o quemado.",
  },
  {
    id: "01a295b8-7559-7780-bbf6-b881c46b7163",
    slug: "pasta-de-papa-y-yeso",
    name: "Pasta de papa y yeso",
    description: "Mezcla moldeable con la que se modelan figuras de retablo.",
  },
  {
    id: "01a295b8-7565-7256-a5ae-e6c23e31f8c3",
    slug: "totora",
    name: "Totora",
    description: "Junco de lagos y humedales con el que se tejen balsas, esteras y cestos.",
  },
  {
    id: "01a295b8-7571-75a8-b4a8-c9fcf1cb4a49",
    slug: "paja-toquilla",
    name: "Paja toquilla",
    description: "Fibra de palmera con la que se tejen sombreros y cestos.",
  },
  {
    id: "01a295b8-757e-71f8-b68c-eccbec520dc4",
    slug: "cuero",
    name: "Cuero",
    description: "Piel curtida, repujada o cosida.",
  },
  {
    id: "01a295b8-758b-76b7-8bcf-d26e870c89c5",
    slug: "semillas",
    name: "Semillas",
    description: "Semillas naturales usadas en collares y adornos.",
  },
];

export const REGION_SEED: readonly RegionSeed[] = [
  {
    id: "01a295b8-7597-70cf-bf76-6b37f3c1b24a",
    countryCode: "PE",
    slug: "amazonas",
    name: "Amazonas",
  },
  { id: "01a295b8-75a4-7525-b80a-6447fa57bacc", countryCode: "PE", slug: "ancash", name: "Áncash" },
  {
    id: "01a295b8-75b0-7273-b261-c81d32dbca58",
    countryCode: "PE",
    slug: "apurimac",
    name: "Apurímac",
  },
  {
    id: "01a295b8-75bc-74ea-8550-8b7fc70c1626",
    countryCode: "PE",
    slug: "arequipa",
    name: "Arequipa",
  },
  {
    id: "01a295b8-75c9-7137-bdd3-857486b404c4",
    countryCode: "PE",
    slug: "ayacucho",
    name: "Ayacucho",
  },
  {
    id: "01a295b8-75d6-7678-9c31-2734cee55a30",
    countryCode: "PE",
    slug: "cajamarca",
    name: "Cajamarca",
  },
  { id: "01a295b8-75e3-7223-97b0-264f0e78c10b", countryCode: "PE", slug: "callao", name: "Callao" },
  { id: "01a295b8-75ef-7255-a755-4dcb1f443d37", countryCode: "PE", slug: "cusco", name: "Cusco" },
  {
    id: "01a295b8-75fd-729e-b5b2-860e8ad32742",
    countryCode: "PE",
    slug: "huancavelica",
    name: "Huancavelica",
  },
  {
    id: "01a295b8-760a-7114-ab6d-e51c4eece5c0",
    countryCode: "PE",
    slug: "huanuco",
    name: "Huánuco",
  },
  { id: "01a295b8-7617-76b6-8415-dd3582c12c83", countryCode: "PE", slug: "ica", name: "Ica" },
  { id: "01a295b8-7623-7749-b1bc-8f94a87b0f59", countryCode: "PE", slug: "junin", name: "Junín" },
  {
    id: "01a295b8-762f-70b3-89a1-eff8fdc30661",
    countryCode: "PE",
    slug: "la-libertad",
    name: "La Libertad",
  },
  {
    id: "01a295b8-763c-735b-ae74-7b34419ae1d8",
    countryCode: "PE",
    slug: "lambayeque",
    name: "Lambayeque",
  },
  { id: "01a295b8-7648-72a3-9d6a-12f421f790c1", countryCode: "PE", slug: "lima", name: "Lima" },
  { id: "01a295b8-7655-77a9-9c2a-705e99a35084", countryCode: "PE", slug: "loreto", name: "Loreto" },
  {
    id: "01a295b8-7661-7398-b9d7-3da9d1f616aa",
    countryCode: "PE",
    slug: "madre-de-dios",
    name: "Madre de Dios",
  },
  {
    id: "01a295b8-766e-7031-8dd9-58712fb6c53f",
    countryCode: "PE",
    slug: "moquegua",
    name: "Moquegua",
  },
  { id: "01a295b8-767b-705b-a5af-3e1fc8e07ac1", countryCode: "PE", slug: "pasco", name: "Pasco" },
  { id: "01a295b8-7687-70ac-8683-6522dc4af65f", countryCode: "PE", slug: "piura", name: "Piura" },
  { id: "01a295b8-7694-74cb-b6b3-cee474f95c45", countryCode: "PE", slug: "puno", name: "Puno" },
  {
    id: "01a295b8-76a1-73a6-8641-1968da498cc3",
    countryCode: "PE",
    slug: "san-martin",
    name: "San Martín",
  },
  { id: "01a295b8-76b0-723f-a81d-a8b5eca78d5c", countryCode: "PE", slug: "tacna", name: "Tacna" },
  { id: "01a295b8-76bc-7291-8645-b16940ba9700", countryCode: "PE", slug: "tumbes", name: "Tumbes" },
  {
    id: "01a295b8-76c8-76a7-8d52-00aa07a7974a",
    countryCode: "PE",
    slug: "ucayali",
    name: "Ucayali",
  },
];
