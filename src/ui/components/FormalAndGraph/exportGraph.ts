import type { PositionedGraphResult } from './graphLayout';

function prepareExportSvg(
  svgElement: SVGSVGElement,
  bounds: PositionedGraphResult['bounds'],
): { serialized: string; width: number; height: number } {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  const padding = 28;
  const vbX = bounds.minX - padding;
  const vbY = bounds.minY - padding;
  const width = Math.max(320, bounds.maxX - bounds.minX + padding * 2);
  const height = Math.max(220, bounds.maxY - bounds.minY + padding * 2);

  // Quitamos la transformación interactiva de pan/zoom para exportar el grafo completo encuadrado.
  const viewportGroup = clone.querySelector<SVGGElement>('[data-graph-viewport]');
  if (viewportGroup) {
    viewportGroup.removeAttribute('transform');
  }

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('viewBox', `${vbX} ${vbY} ${width} ${height}`);
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  // Insertamos fondo claro sólido #FFFDF8 para que sea legible al entregar el TP.
  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('x', String(vbX));
  bgRect.setAttribute('y', String(vbY));
  bgRect.setAttribute('width', String(width));
  bgRect.setAttribute('height', String(height));
  bgRect.setAttribute('fill', '#FFFDF8');
  clone.insertBefore(bgRect, clone.firstChild);

  const serializer = new XMLSerializer();
  const serialized = serializer.serializeToString(clone);
  return { serialized, width, height };
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Exporta el grafo completo como archivo SVG con fondo claro `#FFFDF8`. */
export function downloadGraphSvg(
  svgElement: SVGSVGElement,
  bounds: PositionedGraphResult['bounds'],
  filename = 'automata-lab-grafo.svg',
): void {
  const { serialized } = prepareExportSvg(svgElement, bounds);
  const blob = new Blob([serialized], {
    type: 'image/svg+xml;charset=utf-8',
  });
  triggerBlobDownload(blob, filename);
}

/** Rasteriza el grafo en un canvas 2x con fondo claro `#FFFDF8` y descarga un PNG. */
export async function downloadGraphPng(
  svgElement: SVGSVGElement,
  bounds: PositionedGraphResult['bounds'],
  filename = 'automata-lab-grafo.png',
): Promise<void> {
  const { serialized, width, height } = prepareExportSvg(svgElement, bounds);
  const svgBlob = new Blob([serialized], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('No se pudo renderizar el SVG en PNG.'));
      img.src = url;
    });

    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el canvas 2D.');
    }
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (pngBlob) {
      triggerBlobDownload(pngBlob, filename);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
