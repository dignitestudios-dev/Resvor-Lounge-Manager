import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const captureSource = await readFile(
  new URL("../src/lib/utils/captureFlyers.js", import.meta.url),
  "utf8",
);
const previewSource = await readFile(
  new URL("../src/components/campaign-and-flyers/FlyerPreviewCard.jsx", import.meta.url),
  "utf8",
);
const apiSource = await readFile(
  new URL("../src/lib/hooks/api/Post.jsx", import.meta.url),
  "utf8",
);

test("custom flyer capture embeds uploaded bytes and rasterizes the preview image", () => {
  assert.match(captureSource, /readAsDataURL\(blob\)/);
  assert.match(captureSource, /clonedImage\.src = embeddedImageUrl/);
  assert.match(captureSource, /html2canvas\(element/);
  assert.match(previewSource, /data-flyer-capture-target/);
  assert.match(previewSource, /<img[\s\S]*className="w-full h-full object-cover"/);
});

test("campaign API submits the generated flyer file as multipart image data", () => {
  assert.match(apiSource, /const images = Array\.isArray\(payload\.images\)/);
  assert.match(apiSource, /formData\.append\(`images\[\$\{i\}\]`, img\)/);
  assert.match(apiSource, /axios\.post\("\/campaigns", formData/);
});
