// Almacenamiento de medios en disco local (desarrollo y pruebas). Las claves se validan para que nunca salgan
// del directorio raíz. En producción se sustituye por almacenamiento de objetos con el mismo puerto.
import { mkdir, rename, rm } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import type { MediaStorage, StoredMedia } from "../application/ports";

const SAFE_KEY = /^[a-z0-9][a-z0-9-]*(\/[a-z0-9][a-z0-9-]*)*\.(jpg|png|webp)$/;
const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export class LocalMediaStorage implements MediaStorage {
  private readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  private path(key: string): string {
    if (!SAFE_KEY.test(key)) throw new Error("Clave de medio no válida.");
    const path = resolve(join(this.root, key));
    if (!path.startsWith(this.root + sep))
      throw new Error("Clave de medio fuera del almacenamiento.");
    return path;
  }

  /** El tipo se deduce de la extensión de la clave al leer; aquí no hace falta guardarlo aparte. */
  async put(key: string, bytes: Uint8Array, _contentType: string): Promise<void> {
    const path = this.path(key);
    await mkdir(dirname(path), { recursive: true });
    // Escritura atómica: nunca se sirve un archivo a medio escribir.
    const temporary = `${path}.${crypto.randomUUID()}.tmp`;
    await Bun.write(temporary, bytes);
    await rename(temporary, path);
  }

  async get(key: string): Promise<StoredMedia | null> {
    let path: string;
    try {
      path = this.path(key);
    } catch {
      return null;
    }
    const file = Bun.file(path);
    if (!(await file.exists())) return null;
    const extension = key.slice(key.lastIndexOf(".") + 1);
    return { bytes: new Uint8Array(await file.arrayBuffer()), contentType: TYPES[extension]! };
  }

  async delete(key: string): Promise<void> {
    await rm(this.path(key), { force: true });
  }
}
