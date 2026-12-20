import { expect, test } from "bun:test";

// apps/web importa rules.ts en el navegador: no debe arrastrar dependencias (ni de servidor ni de otros paquetes).
test("las reglas compartidas con el navegador no importan nada", async () => {
  for (const file of ["../rules.ts", "./rules.ts"]) {
    const source = await Bun.file(new URL(file, import.meta.url)).text();
    const imports = source.match(/^\s*import\s.+$/gm) ?? [];
    const reexports = (source.match(/from\s+"([^"]+)"/g) ?? []).filter(
      (m) => !m.includes("./domain/rules"),
    );
    expect({ file, imports, reexports }).toEqual({ file, imports: [], reexports: [] });
  }
});
