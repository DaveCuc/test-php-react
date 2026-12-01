const SKIP_MIME_TYPES = new Set([
    "image/gif",
    "image/svg+xml",
]);

function replaceExtension(filename, newExt) {
    const base = filename.replace(/\.[^/.]+$/, "");
    return `${base}.${newExt}`;
}

function canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    });
}

async function decodeImage(file) {
    if (typeof createImageBitmap === "function") {
        try {
            const bitmap = await createImageBitmap(file);
            return {
                source: bitmap,
                width: bitmap.width,
                height: bitmap.height,
                cleanup: () => bitmap.close?.(),
            };
        } catch {
            // Fallback to HTMLImageElement below
        }
    }

    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();

        img.onload = () => {
            resolve({
                source: img,
                width: img.naturalWidth || img.width,
                height: img.naturalHeight || img.height,
                cleanup: () => URL.revokeObjectURL(objectUrl),
            });
        };

        img.onerror = (err) => {
            URL.revokeObjectURL(objectUrl);
            reject(err);
        };

        img.src = objectUrl;
    });
}

/**
 * Optimizes an image File in the browser (resizes to maxDimension and encodes as WebP/JPEG).
 * Non-image files, GIFs, SVGs, or any file that fails decoding are returned unchanged.
 */
export async function optimizeImage(file, options = {}) {
    const { maxDimension = 1920, quality = 0.82 } = options;

    if (
        !file ||
        typeof File === "undefined" ||
        !(file instanceof File) ||
        !file.type?.startsWith("image/") ||
        SKIP_MIME_TYPES.has(file.type)
    ) {
        return file;
    }

    let decoded = null;

    try {
        decoded = await decodeImage(file);
        const { source, width, height } = decoded;

        if (!width || !height) {
            return file;
        }

        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetWidth = Math.max(1, Math.round(width * scale));
        const targetHeight = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
            return file;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

        let blob = await canvasToBlob(canvas, "image/webp", quality);
        let extension = "webp";

        if (!blob || blob.type !== "image/webp") {
            const fallbackMime = file.type === "image/png" ? "image/png" : "image/jpeg";
            blob = await canvasToBlob(canvas, fallbackMime, quality);
            extension = fallbackMime === "image/png" ? "png" : "jpg";
        }

        if (!blob || blob.size === 0 || blob.size >= file.size) {
            return file;
        }

        return new File([blob], replaceExtension(file.name || "imagen", extension), {
            type: blob.type,
            lastModified: Date.now(),
        });
    } catch {
        return file;
    } finally {
        decoded?.cleanup?.();
    }
}

/**
 * Optimizes an array of image Files sequentially to keep browser memory usage low.
 */
export async function optimizeImages(files, options = {}) {
    const results = [];
    for (const file of files) {
        results.push(await optimizeImage(file, options));
    }
    return results;
}
