import DOMPurify from 'dompurify';

export function sanitizeSvgMarkup(svg: string): string {
  return DOMPurify.sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_DATA_URI_TAGS: ['image'],
    ADD_ATTR: [
      'data-layer-id',
      'data-layer-name',
      'data-editable',
      'data-post-id',
      'href',
      'preserveAspectRatio',
      'stdDeviation',
      'dx',
      'dy',
      'flood-color',
      'flood-opacity',
    ],
  });
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvgFile(svgMarkup: string, filename: string): void {
  const sanitized = sanitizeSvgMarkup(svgMarkup);
  const blob = new Blob([sanitized], { type: 'image/svg+xml;charset=utf-8' });
  triggerFileDownload(blob, filename.endsWith('.svg') ? filename : `${filename}.svg`);
}

export async function downloadPngFromSvg(
  svgMarkup: string,
  width: number,
  height: number,
  filename: string,
): Promise<void> {
  const sanitized = sanitizeSvgMarkup(svgMarkup);
  const svgBlob = new Blob([sanitized], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to rasterize SVG to PNG.'));
      img.src = svgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/png'),
    );
    if (!pngBlob) throw new Error('Failed to encode PNG.');
    triggerFileDownload(pngBlob, filename.endsWith('.png') ? filename : `${filename}.png`);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
