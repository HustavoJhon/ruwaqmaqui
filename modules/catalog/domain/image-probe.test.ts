import { describe, expect, test } from "bun:test";
import { makeJpegHeader, makePng, makeWebpHeader } from "../testing/images";
import { probeImage } from "./image-probe";

describe("probeImage", () => {
  test("PNG, JPEG y WebP: tipo por contenido y dimensiones", () => {
    expect(probeImage(makePng(640, 480))).toEqual({
      contentType: "image/png",
      width: 640,
      height: 480,
    });
    expect(probeImage(makeJpegHeader(1200, 900))).toEqual({
      contentType: "image/jpeg",
      width: 1200,
      height: 900,
    });
    expect(probeImage(makeWebpHeader(800, 1000))).toEqual({
      contentType: "image/webp",
      width: 800,
      height: 1000,
    });
  });

  test.each([
    ["vacío", new Uint8Array()],
    ["texto", new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>")],
    ["GIF", new TextEncoder().encode("GIF89a\x01\x00\x01\x00")],
    ["PNG truncado", makePng(10, 10).slice(0, 12)],
    ["JPEG sin SOF", new Uint8Array([0xff, 0xd8, 0xff, 0xd9, 0, 0, 0, 0, 0, 0, 0, 0])],
  ])("rechaza %s", (_, bytes) => {
    expect(probeImage(bytes)).toBeNull();
  });
});
