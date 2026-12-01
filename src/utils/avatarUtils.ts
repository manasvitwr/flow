export const AVATAR_KEY = 'avatar';
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
export const AVATAR_SIZE = 128;

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export function isValidImageType(type: string): boolean {
    return ALLOWED_TYPES.includes(type);
}

export function isValidImageSize(size: number): boolean {
    return Number.isFinite(size) && size > 0 && size <= MAX_AVATAR_BYTES;
}

// Accept only a well-formed `data:image/<png|jpeg|webp|gif>;base64,...` URL.
// Truncated prefixes, non-base64 bodies, and wrong MIME types are rejected so
// corrupt storage is treated as "no avatar" and never rendered.
const DATA_URL_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

export function parseStoredAvatar(raw: string | null | undefined): string | null {
    if (!raw || typeof raw !== 'string') return null;
    return DATA_URL_RE.test(raw) ? raw : null;
}

// Read an image file, center-crop it to a square, and downscale to a small
// data URL suitable for localStorage. Never uploads or transmits the image.
export function resizeAndCropToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = AVATAR_SIZE;
                canvas.height = AVATAR_SIZE;
                const ctx = canvas.getContext('2d');
                if (!ctx) throw new Error('Canvas unavailable');
                const side = Math.min(img.width, img.height);
                const sx = (img.width - side) / 2;
                const sy = (img.height - side) / 2;
                ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
                const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
                resolve(canvas.toDataURL(mime, 0.9));
            } catch (err) {
                reject(err);
            } finally {
                URL.revokeObjectURL(objectUrl);
            }
        };
        img.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Image load failed'));
        };
        img.src = objectUrl;
    });
}
