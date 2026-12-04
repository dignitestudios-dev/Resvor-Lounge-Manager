import html2canvas from "html2canvas-pro";

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(reader.error || new Error("Could not read flyer image."));
  reader.readAsDataURL(blob);
});

/**
 * Captures the same rendered FlyerPreviewCard used by the editor so its cropped
 * background image and event overlay are flattened into the file sent by email.
 */
export const generateSingleFlyerFile = async (flyer, element, index = 0) => {
  if (!element) {
    throw new Error(`Flyer ${index + 1} preview element not found`);
  }

  // Wait for the preview's uploaded/template image to decode before capturing.
  // The email receives this rendered image file, never the preview's blob URL.
  const image = element.querySelector("img");
  const embeddedImageUrl = flyer.imageFile
    ? await blobToDataUrl(flyer.imageFile)
    : null;
  if (image && !image.complete) {
    await new Promise((resolve, reject) => {
      image.addEventListener("load", resolve, { once: true });
      image.addEventListener("error", reject, { once: true });
    });
  }
  if (image?.decode) {
    try { await image.decode(); } catch { /* complete/load state remains usable */ }
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: "#f3f4f6",
    logging: false,
    onclone: (_clonedDocument, captureTarget) => {
      const clonedImage = captureTarget?.querySelector("img");
      if (clonedImage && embeddedImageUrl) {
        clonedImage.src = embeddedImageUrl;
        clonedImage.removeAttribute("crossorigin");
        clonedImage.removeAttribute("srcset");
      }
      // Offscreen source nodes can be clipped during rasterization. Render only
      // the cloned capture target at the viewport origin, leaving the live UI alone.
      if (captureTarget) {
        captureTarget.style.setProperty("position", "fixed", "important");
        captureTarget.style.setProperty("left", "0", "important");
        captureTarget.style.setProperty("top", "0", "important");
        captureTarget.style.setProperty("z-index", "2147483647", "important");
        captureTarget.style.setProperty("width", `${element.getBoundingClientRect().width}px`, "important");
        captureTarget.style.setProperty("height", `${element.getBoundingClientRect().height}px`, "important");
      }
    },
  });

  // Keep an opt-in local debug artifact for inspecting the exact file sent.
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debugFlyerCapture")) {
    const debugUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = debugUrl;
    link.download = `flyer-capture-${index + 1}.png`;
    link.click();
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const baseName = flyer.imageFile?.name || `flyer-${index + 1}.png`;
          resolve(new File([blob], baseName, { type: "image/png" }));
        } else {
          reject(new Error(`Canvas blob generation failed for Flyer ${index + 1}`));
        }
      },
      "image/png",
      1.0
    );
  });
};

/**
 * Generates final File objects and payload entries for all selected flyers (1 to 3).
 */
export const generateAllFlyerFiles = async (flyers = [], refsMap = {}) => {
  const results = [];
  for (let i = 0; i < flyers.length; i += 1) {
    const flyer = flyers[i];
    const file = await generateSingleFlyerFile(flyer, refsMap[flyer.id], i);
    results.push({
      id: flyer.id,
      title: flyer.values?.eventTitle || flyer.title || `Flyer ${i + 1}`,
      previewUrl: flyer.imageUrl,
      additionalInfo: flyer.editorContent || "",
      file,
    });
  }
  return results;
};
