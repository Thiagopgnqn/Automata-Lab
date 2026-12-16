import type { StateColorScheme } from '../../stateColors';
import { NODE_RADIUS, type PositionedGraphResult } from './graphLayout';

const MONO_FONT_FAMILY =
  "'JetBrains Mono', ui-monospace, 'Cascadia Mono', Consolas, monospace";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Construye un SVG autocontenido con todos los estilos explícitos en atributos
 * (sin CSS Modules ni variables CSS) para que se renderice igual fuera de la página.
 */
export function buildStandaloneGraphSvg(
  graph: PositionedGraphResult,
  stateColors: Record<string, StateColorScheme>,
): { svg: string; width: number; height: number } {
  const padding = 28;
  const vbX = graph.bounds.minX - padding;
  const vbY = graph.bounds.minY - padding;
  const width = Math.max(320, graph.bounds.maxX - graph.bounds.minX + padding * 2);
  const height = Math.max(220, graph.bounds.maxY - graph.bounds.minY + padding * 2);
  const lineHeight = 14;

  const edgesMarkup = graph.edges
    .map((edge) => {
      const stroke = edge.hasError ? '#B8332A' : '#1F1E1C';
      const strokeWidth = edge.hasError ? '3.2' : '2.2';
      const dashAttr = edge.hasError ? ' stroke-dasharray="6 3"' : '';
      const markerUrl = edge.hasError ? 'url(#tm-arrow-error)' : 'url(#tm-arrow)';

      const boxWidth =
        Math.max(...edge.labels.map((lbl) => lbl.length), 5) * 7.4 + 14;
      const boxHeight = edge.labels.length * lineHeight + 8;
      const labelBgFill = edge.hasError ? '#FBE5E3' : '#FFFDF8';
      const labelBgStroke = edge.hasError ? '#B8332A' : '#DFD5C4';
      const labelTextFill = edge.hasError ? '#991F1A' : '#1F1E1C';

      const labelsMarkup = edge.labels
        .map((line, idx) => {
          const yOffset = (idx - (edge.labels.length - 1) / 2) * lineHeight + 4;
          return `<text x="0" y="${yOffset}" fill="${labelTextFill}" font-family="${MONO_FONT_FAMILY}" font-size="11.5" font-weight="600" text-anchor="middle">${escapeXml(line)}</text>`;
        })
        .join('');

      return [
        '<g>',
        `<path d="${escapeXml(edge.pathD)}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr} marker-end="${markerUrl}" />`,
        `<g transform="translate(${edge.labelX}, ${edge.labelY})">`,
        `<rect x="${(-boxWidth / 2).toFixed(1)}" y="${(-boxHeight / 2).toFixed(1)}" width="${boxWidth.toFixed(1)}" height="${boxHeight.toFixed(1)}" rx="4" fill="${labelBgFill}" fill-opacity="0.96" stroke="${labelBgStroke}" stroke-width="1" />`,
        labelsMarkup,
        '</g>',
        '</g>',
      ].join('');
    })
    .join('');

  const nodesMarkup = graph.nodes
    .map((node) => {
      const scheme = stateColors[node.id];
      const fill = scheme?.bg ?? '#D95D39';
      const textFill = scheme?.fg ?? '#1F1E1C';
      const stroke = node.hasError ? '#B8332A' : scheme?.border ?? '#1F1E1C';

      const initialArrow = node.isInitial
        ? `<line x1="${node.x - NODE_RADIUS - 34}" y1="${node.y}" x2="${node.x - NODE_RADIUS - 4}" y2="${node.y}" stroke="#1F1E1C" stroke-width="2.6" marker-end="url(#tm-arrow)" />`
        : '';

      const finalRing = node.isFinal
        ? `<circle cx="${node.x}" cy="${node.y}" r="${NODE_RADIUS - 6}" fill="none" stroke="${textFill}" stroke-width="2" />`
        : '';

      return [
        '<g>',
        initialArrow,
        `<circle cx="${node.x}" cy="${node.y}" r="${NODE_RADIUS}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" />`,
        finalRing,
        `<text x="${node.x}" y="${node.y}" fill="${textFill}" font-family="${MONO_FONT_FAMILY}" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="central">${escapeXml(node.label)}</text>`,
        '</g>',
      ].join('');
    })
    .join('');

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${width} ${height}" width="${width}" height="${height}">`,
    '<defs>',
    '<marker id="tm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">',
    '<path d="M 0 1 L 10 5 L 0 9 z" fill="#1F1E1C" />',
    '</marker>',
    '<marker id="tm-arrow-error" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">',
    '<path d="M 0 1 L 10 5 L 0 9 z" fill="#B8332A" />',
    '</marker>',
    '</defs>',
    `<rect x="${vbX}" y="${vbY}" width="${width}" height="${height}" fill="#FFFDF8" />`,
    edgesMarkup,
    nodesMarkup,
    '</svg>',
  ].join('');

  return { svg, width, height };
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

/** Exporta el grafo completo como archivo SVG autocontenido con fondo claro `#FFFDF8`. */
export function downloadGraphSvg(
  graph: PositionedGraphResult,
  stateColors: Record<string, StateColorScheme>,
  filename = 'automata-lab-grafo.svg',
): void {
  const { svg } = buildStandaloneGraphSvg(graph, stateColors);
  const blob = new Blob([svg], {
    type: 'image/svg+xml;charset=utf-8',
  });
  triggerBlobDownload(blob, filename);
}

/** Rasteriza el SVG autocontenido en un canvas 2x con fondo claro `#FFFDF8` y descarga un PNG. */
export async function downloadGraphPng(
  graph: PositionedGraphResult,
  stateColors: Record<string, StateColorScheme>,
  filename = 'automata-lab-grafo.png',
): Promise<void> {
  const { svg, width, height } = buildStandaloneGraphSvg(graph, stateColors);
  const svgBlob = new Blob([svg], {
    type: 'image/svg+xml;charset=utf-8',
  });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () =>
        reject(new Error('No se pudo renderizar el SVG en PNG.'));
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
