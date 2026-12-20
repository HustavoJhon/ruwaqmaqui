// `bun run db:seed`: carga la semilla de craft-taxonomy en la base de DATABASE_URL (ya migrada).
// Los mensajes nunca incluyen la URL: puede llevar la contraseña (T17/T18).
async function main(): Promise<number> {
  let close: (() => Promise<void>) | undefined;
  try {
    // Import dinámico: si falta DATABASE_URL, el EnvError (sin valores) se informa aquí y no como excepción.
    const { closeDatabase, db } = await import("@ruwaqmaqui/db");
    close = closeDatabase;
    const { seedCraftTaxonomy } = await import("./seed");
    const { seedVocabulary } = await import("./vocabulary-seed");
    const result = await seedCraftTaxonomy(db);
    process.stdout.write(
      `craft-taxonomy: ${result.crafts} oficios y ${result.techniques} técnicas en la semilla; ` +
        `${result.written} filas insertadas o actualizadas.\n`,
    );
    const vocabulary = await seedVocabulary(db);
    process.stdout.write(
      `craft-taxonomy: ${vocabulary.materials} materiales y ${vocabulary.regions} regiones en la semilla; ` +
        `${vocabulary.written} filas insertadas o actualizadas.\n`,
    );
    const { seedCategories } = await import("./category-seed");
    const categories = await seedCategories(db);
    process.stdout.write(
      `craft-taxonomy: ${categories.categories} categorías de producto en la semilla; ` +
        `${categories.written} filas insertadas o actualizadas.\n`,
    );
    return 0;
  } catch (error) {
    const code = (error as { code?: string }).code;
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(
      `craft-taxonomy: no se pudo cargar la semilla: ${code ? `${code} ` : ""}${message}\n`,
    );
    return 1;
  } finally {
    await close?.();
  }
}

process.exitCode = await main();

export {};
