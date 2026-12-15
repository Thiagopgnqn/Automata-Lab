import type { GraphEdge, GraphModel, GraphNode } from '../../core/types';
import type { CompiledTM } from './types';

/**
 * Proyecta una Máquina de Turing compilada a un `GraphModel` agnóstico de UI,
 * agrupando las transiciones paralelas entre el mismo par `(origen, destino)`.
 */
export function buildTMGraphModel(compiled: CompiledTM): GraphModel {
  const finalSet = new Set(compiled.F);

  const nodes: GraphNode[] = compiled.Q.map((state) => ({
    id: state.id,
    label: state.name,
    isInitial: state.id === compiled.q0,
    isFinal: finalSet.has(state.id),
  }));

  const edgesMap = new Map<string, GraphEdge>();

  for (const transition of Object.values(compiled.delta)) {
    const edgeId = `${transition.fromStateId}->${transition.toStateId}`;
    let edge = edgesMap.get(edgeId);
    if (!edge) {
      edge = {
        id: edgeId,
        from: transition.fromStateId,
        to: transition.toStateId,
        isSelfLoop: transition.fromStateId === transition.toStateId,
        transitions: [],
      };
      edgesMap.set(edgeId, edge);
    }

    edge.transitions.push({
      key: transition.transitionKey,
      label: transition.label,
      sourceRuleBlockId: transition.sourceRuleBlockId,
    });
  }

  return {
    nodes,
    edges: Array.from(edgesMap.values()),
  };
}
