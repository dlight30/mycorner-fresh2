/**
 * Shrinks a photo in the browser before it is uploaded.
 * Phone photos are often 3 to 12 MB and 4000px wide. They were stored and served as they were, then decoded at full size just to show an 80px thumbnail,
 * which is what made image-heavy dashboard pages and published sites slow. Nothing displays them larger than about 2000px, so that is the cap.
 * JPEGs stay JPEGs and PNGs stay PNGs (so transparency is kept); WebP is already compact and is left alone. If anything fails, or the result is not
 * smaller, the original file is used unchanged.
 */
const MAX_EDGE = 2000; const KEEP_BELOW = 700 * 1024;
export async function optimizeImage(file: File): Promise<File> {
  if (file.type !== "image/jpeg" && file.type !== "image/png") return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
    const png = file.type === "image/png";
    // Small enough already. A PNG that needs no resizing is also left alone: re-encoding it rarely helps.
    if ((scale === 1 && file.size <= KEEP_BELOW) || (png && scale === 1)) { bmp.close(); return file; }
    const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d"); if (!ctx) { bmp.close(); return file; }
    if (!png) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(bmp, 0, 0, w, h); bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, file.type, 0.86));
    canvas.width = canvas.height = 0; // release the pixel buffer right away
    if (!blob || blob.type !== file.type || blob.size >= file.size) return file;
    return new File([blob], file.name, { type: file.type, lastModified: Date.now() });
  } catch { return file; }
}
