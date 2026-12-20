import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProfileForm, type ProfileFormProps } from "./ProfileForm";

const term = (id: string, name: string) => ({ id, slug: id, name, locale: "es", description: "" });
const crafts = [term("c1", "Cerámica"), term("c2", "Textilería")];
const techniques = [
  { ...term("t1", "Torno"), craftId: "c1" },
  { ...term("t2", "Paleteado"), craftId: "c1" },
];
const materials = [term("m1", "Arcilla"), term("m2", "Fibra de alpaca")];
const regions = [{ id: "r1", slug: "puno", name: "Puno", locale: "es", countryCode: "PE" }];

const render = (overrides: Partial<ProfileFormProps> = {}) =>
  renderToStaticMarkup(
    <ProfileForm
      initial={null}
      crafts={crafts}
      materials={materials}
      regions={regions}
      techniques={[]}
      submitLabel="Create draft"
      pendingLabel="Creating…"
      onSave={async () => ({ ok: false, failure: { kind: "unavailable" } })}
      onSaved={() => {}}
      onDirtyChange={() => {}}
      {...overrides}
    />,
  );

describe("ProfileForm", () => {
  test("perfil nuevo: campos vacíos, sin técnicas hasta elegir oficio, idioma español", () => {
    const html = render();
    expect(html).toContain('aria-label="Artisan profile"');
    expect(html).toContain("Choose your main craft to see its techniques.");
    expect(html).toContain('<option value="es" selected="">Spanish</option>');
    expect(html).toContain('<optgroup label="Peru">');
    expect(html).toContain(">Create draft</button>");
    expect(html).toContain("0 / 600");
  });

  test("edición: valores guardados, técnicas del oficio y materiales marcados", () => {
    const html = render({
      initial: {
        displayName: "Rosa",
        workshopName: "Away Wasi",
        bio: "Bio de prueba.",
        story: "",
        locale: "qu",
        craftId: "c1",
        techniqueIds: ["t2"],
        materialIds: ["m1"],
        regionId: "r1",
        locality: "Pucará",
        community: "",
      },
      techniques,
      submitLabel: "Save changes",
    });
    expect(html).toContain('value="Rosa"');
    expect(html).toContain('value="Away Wasi"');
    expect(html).toContain('<option value="qu" selected="">Quechua</option>');
    expect(html).toContain('<option value="c1" lang="es" selected="">Cerámica</option>');
    expect(html).toMatch(/checked="" value="t2"/);
    expect(html).not.toMatch(/checked="" value="t1"/);
    expect(html).toMatch(/checked="" value="m1"/);
    expect(html).toContain("14 / 600");
    expect(html).toContain(">Save changes</button>");
  });
});
