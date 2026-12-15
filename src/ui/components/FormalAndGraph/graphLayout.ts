import dagre from '@dagrejs/dagre';
import { formatTransitionLabel } from '../../../engine/automata/tm/compiler';
import { buildTMGraphModel } from '../../../engine/automata/tm/graph';
import { compactEdgeLabels } from '../../../engine/automata/tm/programOps';
import type { CompiledTM, TMBlockProgram } from '../../../engine/automata/tm/types';
import type { GraphModel, ValidationIssue } from '../../../engine/core/types';
import type { NodePosition, NodePositionsMap } from '../../hooks/useExerciseProgram';

export const NODE_RADIUS = 34;

export interface PositionedGraphNode {
  id: string;
  label: string;
  isInitial: boolean;
  isFinal: boolean;
  x: number;
  y: number;
  hasError: boolean;
}

export interface PositionedGraphEdge {
  id: string;
  from: string;
  to: string;
  isSelfLoop: boolean;
  isBidirectional: boolean;
  pathD: string;
  labelX: number;
  labelY: number;
  labels: string[];
  sourceRuleBlockIds: string[];
  transitionKeys: string[];
  hasError: boolean;
  errorMessages: string[];
}

export interface PositionedGraphResult {
  nodes: PositionedGraphNode[];
  edges: PositionedGraphEdge[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

function buildFallbackGraphFromProgram(program: TMBlockProgram): GraphModel {
  const stateIds = new Set(program.states.map((st) => st.id));
  const nodes = program.states.map((st) => ({
    id: st.id,
    label: st.name.trim() || st.id,
    isInitial: st.isInitial,
    isFinal: st.isFinal,
  }));

  const edgesMap = new Map<string, GraphModel['edges'][number]>();

  for (const state of program.states) {
    for (const rule of state.rules) {
      if (!stateIds.has(rule.nextStateId)) {
        continue;
      }
      const edgeId = `${state.id}->${rule.nextStateId}`;
      let edge = edgesMap.get(edgeId);
      if (!edge) {
        edge = {
          id: edgeId,
          from: state.id,
          to: rule.nextStateId,
          isSelfLoop: state.id === rule.nextStateId,
          transitions: [],
        };
        edgesMap.set(edgeId, edge);
      }

      if (rule.readOthers) {
        const writeSym = rule.write.mode === 'keep' ? '=' : rule.write.symbol;
        edge.transitions.push({
          key: `${state.id}::others::${rule.id}`,
          label: `los demás;${writeSym},${rule.move}`,
          sourceRuleBlockId: rule.id,
        });
      } else {
        for (const sym of rule.readSymbols) {
          const writeSym = rule.write.mode === 'keep' ? sym : rule.write.symbol;
          edge.transitions.push({
            key: `${state.id}::${sym}::${rule.id}`,
            label: formatTransitionLabel(sym, writeSym, rule.move),
            sourceRuleBlockId: rule.id,
          });
        }
      }
    }
  }

  return {
    nodes,
    edges: Array.from(edgesMap.values()),
  };
}

/** Calcula únicamente las posiciones automáticas con dagre (útil para "Reacomodar"). */
export function computeDagrePositions(
  program: TMBlockProgram,
  compiled: CompiledTM | null,
): NodePositionsMap {
  const graphModel = compiled
    ? buildTMGraphModel(compiled)
    : buildFallbackGraphFromProgram(program);

  if (graphModel.nodes.length === 0) {
    return {};
  }

  const g = new dagre.graphlib.Graph({ directed: true });
  g.setGraph({
    rankdir: 'LR',
    nodesep: 115,
    ranksep: 160,
    marginx: 90,
    marginy: 110,
  });
  g.setDefaultEdgeLabel(() => ({}));

  for (const node of graphModel.nodes) {
    g.setNode(node.id, { width: 96, height: 96 });
  }

  for (const edge of graphModel.edges) {
    if (!edge.isSelfLoop) {
      g.setEdge(edge.from, edge.to);
    }
  }

  dagre.layout(g);

  const positions: NodePositionsMap = {};
  for (const node of graphModel.nodes) {
    const laidOut = g.node(node.id);
    positions[node.id] = {
      x: Math.round(laidOut?.x ?? 180),
      y: Math.round(laidOut?.y ?? 160),
    };
  }
  return positions;
}

function pointOnCircleTowards(
  cx: number,
  cy: number,
  targetX: number,
  targetY: number,
  radius: number,
): NodePosition {
  const dx = targetX - cx;
  const dy = targetY - cy;
  const dist = Math.hypot(dx, dy) || 1;
  return {
    x: cx + (dx / dist) * radius,
    y: cy + (dy / dist) * radius,
  };
}

/** Construye nodos y aristas con geometría SVG exacta y marcas de conflicto. */
export function buildPositionedGraph(options: {
  program: TMBlockProgram;
  compiled: CompiledTM | null;
  issues: ValidationIssue[];
  nodePositions: NodePositionsMap;
  compactLabels: boolean;
}): PositionedGraphResult {
  const { program, compiled, issues, nodePositions, compactLabels } = options;
  const graphModel = compiled
    ? buildTMGraphModel(compiled)
    : buildFallbackGraphFromProgram(program);

  const dagreFallback = computeDagrePositions(program, compiled);
  const errorIssues = issues.filter((issue) => issue.severity === 'error');
  const ruleErrorsById = new Map<string, string[]>();
  const stateErrorSet = new Set<string>();

  for (const issue of errorIssues) {
    if (issue.stateId && !issue.ruleId) {
      stateErrorSet.add(issue.stateId);
    }
    if (issue.ruleId) {
      const existing = ruleErrorsById.get(issue.ruleId) ?? [];
      existing.push(issue.message);
      ruleErrorsById.set(issue.ruleId, existing);
    }
  }

  const posById = new Map<string, NodePosition>();
  const nodes: PositionedGraphNode[] = graphModel.nodes.map((node) => {
    const pos = nodePositions[node.id] ??
      dagreFallback[node.id] ?? { x: 180, y: 160 };
    posById.set(node.id, pos);
    return {
      id: node.id,
      label: node.label,
      isInitial: node.isInitial,
      isFinal: node.isFinal,
      x: pos.x,
      y: pos.y,
      hasError: stateErrorSet.has(node.id),
    };
  });

  const edgePairs = new Set(graphModel.edges.map((e) => `${e.from}->${e.to}`));

  const edges: PositionedGraphEdge[] = [];
  for (const edge of graphModel.edges) {
    const fromPos = posById.get(edge.from);
    const toPos = posById.get(edge.to);
    if (!fromPos || !toPos) {
      continue;
    }

    const rawLabels = edge.transitions.map((t) => t.label);
    const labels = compactLabels ? compactEdgeLabels(rawLabels) : rawLabels;
    const ruleIds = Array.from(
      new Set(edge.transitions.map((t) => t.sourceRuleBlockId)),
    );
    const transitionKeys = edge.transitions.map((t) => t.key);

    const edgeErrorMessages: string[] = [];
    for (const rId of ruleIds) {
      const msgs = ruleErrorsById.get(rId);
      if (msgs) {
        msgs.forEach((m) => {
          if (!edgeErrorMessages.includes(m)) {
            edgeErrorMessages.push(m);
          }
        });
      }
    }

    const hasReverse = !edge.isSelfLoop && edgePairs.has(`${edge.to}->${edge.from}`);
    let pathD = '';
    let labelX = 0;
    let labelY = 0;

    if (edge.isSelfLoop) {
      const startX = fromPos.x - 15;
      const startY = fromPos.y - NODE_RADIUS + 3;
      const endX = fromPos.x + 15;
      const endY = fromPos.y - NODE_RADIUS - 2;
      const c1x = fromPos.x - 48;
      const c1y = fromPos.y - 96;
      const c2x = fromPos.x + 48;
      const c2y = fromPos.y - 96;
      pathD = `M ${startX} ${startY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${endX} ${endY}`;
      labelX = fromPos.x;
      labelY = fromPos.y - 86;
    } else if (hasReverse) {
      const dx = toPos.x - fromPos.x;
      const dy = toPos.y - fromPos.y;
      const dist = Math.hypot(dx, dy) || 1;
      // Normal perpendicular; para el sentido inverso (to -> from) apunta al lado opuesto automáticamente.
      const nx = -dy / dist;
      const ny = dx / dist;
      const curveOffset = Math.min(82, Math.max(48, dist * 0.28));
      const midX = (fromPos.x + toPos.x) / 2;
      const midY = (fromPos.y + toPos.y) / 2;
      const ctrlX = midX + nx * curveOffset;
      const ctrlY = midY + ny * curveOffset;

      const startPt = pointOnCircleTowards(
        fromPos.x,
        fromPos.y,
        ctrlX,
        ctrlY,
        NODE_RADIUS,
      );
      const endPt = pointOnCircleTowards(
        toPos.x,
        toPos.y,
        ctrlX,
        ctrlY,
        NODE_RADIUS + 6,
      );

      pathD = `M ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)}`;
      // Ápice de la Bézier cuadrática (t = 0.5) desplazado levemente hacia afuera.
      labelX = 0.25 * startPt.x + 0.5 * ctrlX + 0.25 * endPt.x + nx * 16;
      labelY = 0.25 * startPt.y + 0.5 * ctrlY + 0.25 * endPt.y + ny * 16;
    } else {
      const startPt = pointOnCircleTowards(
        fromPos.x,
        fromPos.y,
        toPos.x,
        toPos.y,
        NODE_RADIUS,
      );
      const endPt = pointOnCircleTowards(
        toPos.x,
        toPos.y,
        fromPos.x,
        fromPos.y,
        NODE_RADIUS + 6,
      );
      const dx = toPos.x - fromPos.x;
      const dy = toPos.y - fromPos.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = -dy / dist;
      const ny = dx / dist;

      pathD = `M ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)} L ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)}`;
      labelX = (startPt.x + endPt.x) / 2 + nx * 16;
      labelY = (startPt.y + endPt.y) / 2 + ny * 16;
    }

    edges.push({
      id: edge.id,
      from: edge.from,
      to: edge.to,
      isSelfLoop: edge.isSelfLoop,
      isBidirectional: hasReverse,
      pathD,
      labelX: Math.round(labelX),
      labelY: Math.round(labelY),
      labels,
      sourceRuleBlockIds: ruleIds,
      transitionKeys,
      hasError: edgeErrorMessages.length > 0,
      errorMessages: edgeErrorMessages,
    });
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const node of nodes) {
    const leftPad = node.isInitial ? 76 : 46;
    minX = Math.min(minX, node.x - leftPad);
    minY = Math.min(minY, node.y - 105);
    maxX = Math.max(maxX, node.x + 56);
    maxY = Math.max(maxY, node.y + 66);
  }
  for (const edge of edges) {
    const extraHeight = edge.labels.length * 14 + 20;
    minX = Math.min(minX, edge.labelX - 75);
    maxX = Math.max(maxX, edge.labelX + 75);
    minY = Math.min(minY, edge.labelY - extraHeight / 2);
    maxY = Math.max(maxY, edge.labelY + extraHeight / 2);
  }

  if (!Number.isFinite(minX)) {
    minX = 0;
    minY = 0;
    maxX = 480;
    maxY = 300;
  }

  return {
    nodes,
    edges,
    bounds: {
      minX: Math.floor(minX),
      minY: Math.floor(minY),
      maxX: Math.ceil(maxX),
      maxY: Math.ceil(maxY),
    },
  };
}
