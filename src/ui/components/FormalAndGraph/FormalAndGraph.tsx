import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type {
  CompiledTM,
  TMBlockProgram,
  TMCompiledTransition,
  TMRuleBlock,
  TMWriteAction,
} from '../../../engine/automata/tm/types';
import { BLANK_SYMBOL } from '../../../engine/core/types';
import type { HeadMove, ValidationIssue } from '../../../engine/core/types';
import type {
  NodePosition,
  NodePositionsMap,
  UndoNotice,
} from '../../hooks/useExerciseProgram';
import type { StateColorScheme } from '../../stateColors';
import { AuxSymbolsPopover } from '../AuxSymbolsPopover/AuxSymbolsPopover';
import {
  IconClose,
  IconEdgeAdd,
  IconFit,
  IconLayout,
  IconMove,
  IconNodeAdd,
  IconRedo,
  IconUndo,
  IconZoomIn,
  IconZoomOut,
} from '../Icons';
import { MonoText } from '../MonoText';
import { downloadGraphPng, downloadGraphSvg } from './exportGraph';
import styles from './FormalAndGraph.module.css';
import { FormalDefinitionPanel } from './FormalDefinitionPanel';
import { GraphInspector, type GraphSelection } from './GraphInspector';
import {
  NODE_RADIUS,
  buildPositionedGraph,
  computeDagrePositions,
} from './graphLayout';
import { TransitionPopover } from './TransitionPopover';

export type GraphToolMode = 'select' | 'add-node' | 'add-edge';

interface TransformState {
  x: number;
  y: number;
  scale: number;
}

interface PendingTransitionDraft {
  fromStateId: string;
  toStateId: string;
}

interface FormalAndGraphProps {
  program: TMBlockProgram;
  compiled: CompiledTM | null;
  issues: ValidationIssue[];
  nodePositions: NodePositionsMap;
  stateColors: Record<string, StateColorScheme>;
  activeStateId: string | null;
  activeTransition: TMCompiledTransition | null;
  graphFitSignal?: number;
  allowAuxiliarySymbols: boolean;
  undoNotice: UndoNotice | null;
  canUndo: boolean;
  canRedo: boolean;
  onAddStateAtPosition: (pos?: NodePosition) => string;
  onUpdateStateName: (stateId: string, name: string) => void;
  onToggleInitial: (stateId: string) => void;
  onToggleFinal: (stateId: string) => void;
  onDeleteState: (stateId: string) => void;
  onAddCustomRule: (
    fromStateId: string,
    rule: Omit<TMRuleBlock, 'id'> & { id?: string },
  ) => void;
  onUpdateRule: (
    stateId: string,
    ruleId: string,
    updater: (rule: TMRuleBlock) => TMRuleBlock,
  ) => void;
  onDeleteRule: (stateId: string, ruleId: string) => void;
  onDeleteEdgeRules: (fromStateId: string, toStateId: string) => void;
  onSetNodePosition: (stateId: string, pos: NodePosition) => void;
  onClearNodePositions: () => void;
  onAddAuxSymbol: (raw: string) => string | null;
  onRemoveAuxSymbol: (symbol: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onDismissUndo: () => void;
}

/**
 * Pestaña "2. Grafo y MT formal": grafo SVG editable estilo JFLAP conectado al
 * mismo programa de bloques + definición formal `MT = (Q, Σ, Γ, δ, q0, F, ƀ)` + exportación SVG/PNG.
 */
export function FormalAndGraph({
  program,
  compiled,
  issues,
  nodePositions,
  stateColors,
  activeStateId,
  activeTransition,
  graphFitSignal = 0,
  allowAuxiliarySymbols,
  undoNotice,
  canUndo,
  canRedo,
  onAddStateAtPosition,
  onUpdateStateName,
  onToggleInitial,
  onToggleFinal,
  onDeleteState,
  onAddCustomRule,
  onUpdateRule,
  onDeleteRule,
  onDeleteEdgeRules,
  onSetNodePosition,
  onClearNodePositions,
  onAddAuxSymbol,
  onRemoveAuxSymbol,
  onUndo,
  onRedo,
  onDismissUndo,
}: FormalAndGraphProps) {
  const [toolMode, setToolMode] = useState<GraphToolMode>('select');
  const [compactLabels, setCompactLabels] = useState<boolean>(false);
  const [selection, setSelection] = useState<GraphSelection>(null);
  const [edgeOriginId, setEdgeOriginId] = useState<string | null>(null);
  const [pendingTransition, setPendingTransition] =
    useState<PendingTransitionDraft | null>(null);
  const [transform, setTransform] = useState<TransformState>({
    x: 24,
    y: 24,
    scale: 1,
  });
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState<boolean>(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const panStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const nodeDragRef = useRef<{
    stateId: string;
    startClientX: number;
    startClientY: number;
    startNodeX: number;
    startNodeY: number;
    moved: boolean;
  } | null>(null);
  const activePointersRef = useRef<Map<number, NodePosition>>(new Map());
  const pinchRef = useRef<{
    dist: number;
    scale: number;
    originX: number;
    originY: number;
    midX: number;
    midY: number;
  } | null>(null);
  const hasAutoFittedRef = useRef<boolean>(false);

  const availableGamma = useMemo(
    () =>
      Array.from(
        new Set([
          ...program.inputAlphabet.filter((s) => s !== BLANK_SYMBOL),
          ...program.auxiliarySymbols.filter((s) => s !== BLANK_SYMBOL),
          BLANK_SYMBOL,
        ]),
      ),
    [program.auxiliarySymbols, program.inputAlphabet],
  );

  const stateNames = useMemo(
    () => program.states.map((s) => s.name.trim()).filter(Boolean),
    [program.states],
  );

  const graph = useMemo(
    () =>
      buildPositionedGraph({
        program,
        compiled,
        issues,
        nodePositions,
        compactLabels,
      }),
    [program, compiled, issues, nodePositions, compactLabels],
  );

  const fitGraphToViewport = useCallback(
    (bounds = graph.bounds) => {
      const frame = frameRef.current;
      if (!frame) {
        return;
      }
      const w = frame.clientWidth || 640;
      const h = frame.clientHeight || 420;
      const contentW = Math.max(180, bounds.maxX - bounds.minX);
      const contentH = Math.max(140, bounds.maxY - bounds.minY);
      const scale = Math.min(
        1.25,
        Math.max(0.25, Math.min((w - 36) / contentW, (h - 36) / contentH)),
      );
      const centerX = (bounds.minX + bounds.maxX) / 2;
      const centerY = (bounds.minY + bounds.maxY) / 2;
      setTransform({
        x: Math.round(w / 2 - centerX * scale),
        y: Math.round(h / 2 - centerY * scale),
        scale,
      });
    },
    [graph.bounds],
  );

  // Encuadra automáticamente la primera vez que se abre la pestaña o cuando se importa una máquina.
  useEffect(() => {
    if (!hasAutoFittedRef.current) {
      hasAutoFittedRef.current = true;
      fitGraphToViewport(graph.bounds);
    }
  }, [fitGraphToViewport, graph.bounds]);

  useEffect(() => {
    if (graphFitSignal > 0) {
      fitGraphToViewport(graph.bounds);
    }
  }, [graphFitSignal, fitGraphToViewport, graph.bounds]);

  // Escuchadores nativos no pasivos sobre el lienzo para evitar scroll de página al hacer zoom/pinch.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) {
      return;
    }

    const handleNativeWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const factor = event.deltaY < 0 ? 1.1 : 0.9;
      const rect = frame.getBoundingClientRect();
      const mx = event.clientX - rect.left;
      const my = event.clientY - rect.top;

      setTransform((prev) => {
        const nextScale = Math.min(2.2, Math.max(0.25, prev.scale * factor));
        const scaleRatio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: Math.round(mx - (mx - prev.x) * scaleRatio),
          y: Math.round(my - (my - prev.y) * scaleRatio),
        };
      });
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (event.touches.length >= 2) {
        event.preventDefault();
      }
    };

    frame.addEventListener('wheel', handleNativeWheel, { passive: false });
    frame.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      frame.removeEventListener('wheel', handleNativeWheel);
      frame.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  const handleReacomodar = useCallback(() => {
    onClearNodePositions();
    const freshPositions = computeDagrePositions(program, compiled);
    const freshGraph = buildPositionedGraph({
      program,
      compiled,
      issues,
      nodePositions: freshPositions,
      compactLabels,
    });
    fitGraphToViewport(freshGraph.bounds);
  }, [
    compactLabels,
    compiled,
    fitGraphToViewport,
    issues,
    onClearNodePositions,
    program,
  ]);

  const clientToGraphCoords = useCallback(
    (clientX: number, clientY: number): NodePosition => {
      const frame = frameRef.current;
      if (!frame) {
        return { x: 200, y: 200 };
      }
      const rect = frame.getBoundingClientRect();
      return {
        x: Math.round((clientX - rect.left - transform.x) / transform.scale),
        y: Math.round((clientY - rect.top - transform.y) / transform.scale),
      };
    },
    [transform],
  );

  const handleCanvasPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = frameRef.current?.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const midY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      pinchRef.current = {
        dist,
        scale: transform.scale,
        originX: transform.x,
        originY: transform.y,
        midX,
        midY,
      };
      panStartRef.current = null;
      nodeDragRef.current = null;
      setDraggingNodeId(null);
      setIsPanning(false);
      return;
    }

    if (event.target !== svgRef.current && !(event.target as Element).hasAttribute('data-bg-canvas')) {
      return;
    }

    if (toolMode === 'add-node') {
      const pt = clientToGraphCoords(event.clientX, event.clientY);
      const newId = onAddStateAtPosition(pt);
      setSelection({ kind: 'node', stateId: newId });
      return;
    }

    if (toolMode === 'add-edge') {
      setEdgeOriginId(null);
      return;
    }

    setSelection(null);
    setIsPanning(true);
    panStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      originX: transform.x,
      originY: transform.y,
    };
  };

  const handleCanvasPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (activePointersRef.current.has(event.pointerId)) {
      activePointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
    }

    if (activePointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const ratio = dist / (pinchRef.current.dist || 1);
      const rect = frameRef.current?.getBoundingClientRect();
      const currMidX = (pts[0].x + pts[1].x) / 2 - (rect?.left ?? 0);
      const currMidY = (pts[0].y + pts[1].y) / 2 - (rect?.top ?? 0);
      const pinch = pinchRef.current;
      const nextScale = Math.min(2.2, Math.max(0.25, pinch.scale * ratio));
      const scaleRatio = nextScale / (pinch.scale || 1);
      setTransform({
        scale: nextScale,
        x: Math.round(currMidX - (pinch.midX - pinch.originX) * scaleRatio),
        y: Math.round(currMidY - (pinch.midY - pinch.originY) * scaleRatio),
      });
      return;
    }

    if (nodeDragRef.current) {
      const drag = nodeDragRef.current;
      const dx = (event.clientX - drag.startClientX) / transform.scale;
      const dy = (event.clientY - drag.startClientY) / transform.scale;
      if (Math.hypot(dx, dy) > 3) {
        drag.moved = true;
      }
      onSetNodePosition(drag.stateId, {
        x: Math.round(drag.startNodeX + dx),
        y: Math.round(drag.startNodeY + dy),
      });
      return;
    }

    if (panStartRef.current) {
      const pan = panStartRef.current;
      setTransform((prev) => ({
        ...prev,
        x: Math.round(pan.originX + (event.clientX - pan.pointerX)),
        y: Math.round(pan.originY + (event.clientY - pan.pointerY)),
      }));
    }
  };

  const handleCanvasPointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(event.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (nodeDragRef.current) {
      const drag = nodeDragRef.current;
      nodeDragRef.current = null;
      setDraggingNodeId(null);
      if (!drag.moved) {
        setSelection({ kind: 'node', stateId: drag.stateId });
      }
    }
    panStartRef.current = null;
    setIsPanning(false);
  };

  const handleNodeClickOrAction = (stateId: string) => {
    if (toolMode === 'add-edge') {
      if (!edgeOriginId) {
        setEdgeOriginId(stateId);
      } else {
        setSelection(null);
        setPendingTransition({
          fromStateId: edgeOriginId,
          toStateId: stateId,
        });
        setEdgeOriginId(null);
      }
      return;
    }
    setPendingTransition(null);
    setSelection({ kind: 'node', stateId });
  };

  const handleAddRuleOnEdge = (fromStateId: string, toStateId: string) => {
    const fromState = program.states.find((st) => st.id === fromStateId);
    const used = new Set<string>();
    fromState?.rules.forEach((rule) => {
      rule.readSymbols.forEach((sym) => used.add(sym));
    });
    const firstFree =
      availableGamma.find((sym) => !used.has(sym)) ??
      availableGamma[0] ??
      BLANK_SYMBOL;

    onAddCustomRule(fromStateId, {
      readSymbols: [firstFree],
      readOthers: false,
      write: { mode: 'keep' },
      move: 'D',
      nextStateId: toStateId,
    });
  };

  const handleConfirmTransition = (payload: {
    readSymbols: string[];
    readOthers: boolean;
    write: TMWriteAction;
    move: HeadMove;
  }) => {
    if (!pendingTransition) {
      return;
    }
    onAddCustomRule(pendingTransition.fromStateId, {
      readSymbols: payload.readSymbols,
      readOthers: payload.readOthers,
      write: payload.write,
      move: payload.move,
      nextStateId: pendingTransition.toStateId,
    });
    setSelection({
      kind: 'edge',
      fromStateId: pendingTransition.fromStateId,
      toStateId: pendingTransition.toStateId,
    });
    setPendingTransition(null);
  };

  const pendingFromLabel =
    program.states.find((s) => s.id === pendingTransition?.fromStateId)?.name ??
    pendingTransition?.fromStateId ??
    '';
  const pendingToLabel =
    program.states.find((s) => s.id === pendingTransition?.toStateId)?.name ??
    pendingTransition?.toStateId ??
    '';

  const editingEdgeFrom =
    selection?.kind === 'edge'
      ? program.states.find((st) => st.id === selection.fromStateId) ?? null
      : null;
  const editingEdgeTo =
    selection?.kind === 'edge'
      ? program.states.find((st) => st.id === selection.toStateId) ?? null
      : null;
  const editingEdgeRules =
    selection?.kind === 'edge' && editingEdgeFrom && editingEdgeTo
      ? editingEdgeFrom.rules.filter(
          (rule) => rule.nextStateId === editingEdgeTo.id,
        )
      : [];

  const activeEdgeId = activeTransition
    ? `${activeTransition.fromStateId}->${activeTransition.toStateId}`
    : null;

  return (
    <section
      className={styles.wrap}
      aria-label="Grafo editable y definición formal"
      onKeyDown={(event) => {
        const tag =
          event.target instanceof HTMLElement ? event.target.tagName : '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
          return;
        }
        if (event.key === 'v' || event.key === 'V') {
          setToolMode('select');
          setEdgeOriginId(null);
        } else if (event.key === 'n' || event.key === 'N') {
          setToolMode('add-node');
          setEdgeOriginId(null);
        } else if (event.key === 'e' || event.key === 'E') {
          setToolMode('add-edge');
          setEdgeOriginId(null);
        }
      }}
    >
      <div
        className={styles.toolbar}
        role="toolbar"
        aria-label="Herramientas del grafo"
      >
        <div className={styles.toolGroup}>
          <button
            type="button"
            className={styles.toolBtn}
            aria-pressed={toolMode === 'select'}
            title="Mover o seleccionar (V)"
            onClick={() => {
              setToolMode('select');
              setEdgeOriginId(null);
            }}
          >
            <IconMove width={17} height={17} />
            <span className={styles.toolLabel}>Mover</span>
          </button>

          <button
            type="button"
            className={styles.toolBtn}
            aria-pressed={toolMode === 'add-node'}
            title="Agregar estado al hacer clic en el lienzo (N)"
            onClick={() => {
              setToolMode('add-node');
              setEdgeOriginId(null);
            }}
          >
            <IconNodeAdd width={17} height={17} />
            <span className={styles.toolLabel}>Estado</span>
          </button>

          <button
            type="button"
            className={styles.toolBtn}
            aria-pressed={toolMode === 'add-edge'}
            title="Agregar transición entre dos estados (E)"
            onClick={() => {
              setToolMode('add-edge');
              setEdgeOriginId(null);
            }}
          >
            <IconEdgeAdd width={17} height={17} />
            <span className={styles.toolLabel}>Transición</span>
          </button>
        </div>

        <div className={styles.toolGroup}>
          {allowAuxiliarySymbols && (
            <AuxSymbolsPopover
              auxiliarySymbols={program.auxiliarySymbols}
              onAddAuxSymbol={onAddAuxSymbol}
              onRemoveAuxSymbol={onRemoveAuxSymbol}
              variant="dark"
            />
          )}

          <button
            type="button"
            className={styles.toolBtn}
            aria-pressed={compactLabels}
            onClick={() => setCompactLabels((prev) => !prev)}
            title="Agrupar símbolos con igual acción y movimiento"
          >
            <span>Compactar etiquetas</span>
          </button>

          <button
            type="button"
            className={styles.toolBtn}
            onClick={() => fitGraphToViewport(graph.bounds)}
            title="Encuadrar grafo"
          >
            <IconFit width={17} height={17} />
            <span className={styles.toolLabel}>Encuadrar</span>
          </button>

          <button
            type="button"
            className={styles.toolBtn}
            onClick={handleReacomodar}
            title="Reacomodar nodos automáticamente"
          >
            <IconLayout width={17} height={17} />
            <span className={styles.toolLabel}>Reacomodar</span>
          </button>

          <button
            type="button"
            className={styles.toolBtn}
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Deshacer"
            title="Deshacer"
          >
            <IconUndo width={17} height={17} />
          </button>

          <button
            type="button"
            className={styles.toolBtn}
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Rehacer"
            title="Rehacer"
          >
            <IconRedo width={17} height={17} />
          </button>
        </div>
      </div>

      {undoNotice && (
        <div className={styles.undoBanner} role="status" aria-live="polite">
          <MonoText text={undoNotice.message} extraNames={stateNames} />
          <div className={styles.undoActions}>
            <button type="button" className={styles.undoBtn} onClick={onUndo}>
              <IconUndo width={15} height={15} />
              <span>Deshacer</span>
            </button>
            <button
              type="button"
              className={styles.undoCloseBtn}
              aria-label="Cerrar aviso"
              onClick={onDismissUndo}
            >
              <IconClose width={15} height={15} />
            </button>
          </div>
        </div>
      )}

      <p className={styles.modeHint}>
        {toolMode === 'select' &&
          'Arrastrá un nodo para ubicarlo, o tocá un nodo/arista para editarlo.'}
        {toolMode === 'add-node' &&
          'Hacé clic en cualquier espacio vacío del lienzo para crear un estado nuevo.'}
        {toolMode === 'add-edge' &&
          (edgeOriginId
            ? `Elegí el estado destino (clic en el mismo crea un bucle desde ${
                program.states.find((s) => s.id === edgeOriginId)?.name ??
                edgeOriginId
              }).`
            : 'Hacé clic primero en el estado origen y después en el destino.')}
      </p>

      {pendingTransition && (
        <TransitionPopover
          mode="create"
          fromLabel={pendingFromLabel}
          toLabel={pendingToLabel}
          availableGamma={availableGamma}
          onAddAuxSymbol={allowAuxiliarySymbols ? onAddAuxSymbol : undefined}
          onConfirm={handleConfirmTransition}
          onCancel={() => setPendingTransition(null)}
        />
      )}

      {!pendingTransition &&
        selection?.kind === 'edge' &&
        editingEdgeFrom &&
        editingEdgeTo && (
          <TransitionPopover
            mode="edit"
            fromStateId={editingEdgeFrom.id}
            toStateId={editingEdgeTo.id}
            fromLabel={editingEdgeFrom.name.trim() || editingEdgeFrom.id}
            toLabel={editingEdgeTo.name.trim() || editingEdgeTo.id}
            rules={editingEdgeRules}
            issues={issues}
            stateNames={stateNames}
            availableGamma={availableGamma}
            onAddAuxSymbol={allowAuxiliarySymbols ? onAddAuxSymbol : undefined}
            onUpdateRule={onUpdateRule}
            onDeleteRule={onDeleteRule}
            onDeleteEdgeRules={onDeleteEdgeRules}
            onAddRuleOnEdge={() =>
              handleAddRuleOnEdge(editingEdgeFrom.id, editingEdgeTo.id)
            }
            onClose={() => setSelection(null)}
          />
        )}

      {!pendingTransition && selection?.kind === 'node' && (
        <GraphInspector
          selection={selection}
          program={program}
          issues={issues}
          stateNames={stateNames}
          onClose={() => setSelection(null)}
          onRenameState={onUpdateStateName}
          onToggleInitial={onToggleInitial}
          onToggleFinal={onToggleFinal}
          onDeleteState={onDeleteState}
        />
      )}

      <div className={styles.canvasShell}>
        <div ref={frameRef} className={styles.canvasFrame}>
          <svg
            ref={svgRef}
            className={`${styles.svgCanvas} ${
              toolMode === 'add-node' || toolMode === 'add-edge'
                ? styles.svgCrosshair
                : isPanning
                  ? styles.svgGrabbing
                  : styles.svgGrab
            }`}
            aria-label="Lienzo del grafo de estados"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
          >
            <defs>
              <marker
                id="tm-arrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1F1E1C" />
              </marker>
              <marker
                id="tm-arrow-active"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D95D39" />
              </marker>
              <marker
                id="tm-arrow-error"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#B8332A" />
              </marker>
            </defs>

            <rect
              data-bg-canvas="true"
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill="transparent"
            />

            <g
              data-graph-viewport="true"
              transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}
            >
              {/* Aristas */}
              {graph.edges.map((edge) => {
                const isEdgeActive = activeEdgeId === edge.id;
                const isSelected =
                  selection?.kind === 'edge' &&
                  selection.fromStateId === edge.from &&
                  selection.toStateId === edge.to;

                const markerUrl = edge.hasError
                  ? 'url(#tm-arrow-error)'
                  : isEdgeActive
                    ? 'url(#tm-arrow-active)'
                    : 'url(#tm-arrow)';

                const lineHeight = 14;
                const boxWidth =
                  Math.max(...edge.labels.map((l) => l.length), 5) * 7.4 + 14;
                const boxHeight = edge.labels.length * lineHeight + 8;

                return (
                  <g
                    key={edge.id}
                    className={styles.edgeGroup}
                    data-edge-id={edge.id}
                    data-edge-active={isEdgeActive ? 'true' : 'false'}
                    data-edge-error={edge.hasError ? 'true' : 'false'}
                    role="button"
                    tabIndex={0}
                    aria-label={`Arista ${edge.id}: ${edge.labels.join(', ')}${
                      edge.hasError ? ' (con error de determinismo)' : ''
                    }`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setPendingTransition(null);
                      setSelection({
                        kind: 'edge',
                        fromStateId: edge.from,
                        toStateId: edge.to,
                      });
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        setPendingTransition(null);
                        setSelection({
                          kind: 'edge',
                          fromStateId: edge.from,
                          toStateId: edge.to,
                        });
                      } else if (
                        event.key === 'Delete' ||
                        event.key === 'Backspace'
                      ) {
                        event.preventDefault();
                        onDeleteEdgeRules(edge.from, edge.to);
                        setSelection(null);
                      }
                    }}
                  >
                    <path d={edge.pathD} fill="none" className={styles.edgeHit} />
                    <path
                      d={edge.pathD}
                      fill="none"
                      className={`${styles.edgePath} ${
                        isEdgeActive ? styles.edgePathActive : ''
                      } ${edge.hasError ? styles.edgePathError : ''}`}
                      markerEnd={markerUrl}
                      strokeDasharray={
                        isSelected && !edge.hasError ? '5 3' : undefined
                      }
                    />

                    <g
                      className={styles.edgeLabelGroup}
                      transform={`translate(${edge.labelX}, ${edge.labelY})`}
                    >
                      <rect
                        x={-boxWidth / 2}
                        y={-boxHeight / 2}
                        width={boxWidth}
                        height={boxHeight}
                        rx={4}
                        className={`${styles.edgeLabelBg} ${
                          edge.hasError ? styles.edgeLabelBgError : ''
                        } ${isEdgeActive ? styles.edgeLabelBgActive : ''}`}
                      />
                      {edge.labels.map((line, idx) => {
                        const yOffset =
                          (idx - (edge.labels.length - 1) / 2) * lineHeight +
                          4;
                        return (
                          <text
                            key={`${edge.id}-lbl-${idx}`}
                            x={0}
                            y={yOffset}
                            className={`${styles.edgeLabelText} ${
                              edge.hasError ? styles.edgeLabelTextError : ''
                            }`}
                          >
                            {line}
                          </text>
                        );
                      })}
                    </g>
                  </g>
                );
              })}

              {/* Nodos */}
              {graph.nodes.map((node) => {
                const scheme = stateColors[node.id];
                const fill = scheme?.bg ?? '#D95D39';
                const textFill = scheme?.fg ?? '#1F1E1C';
                const isActiveNode = activeStateId === node.id;
                const isSelected =
                  (selection?.kind === 'node' && selection.stateId === node.id) ||
                  edgeOriginId === node.id;

                return (
                  <g
                    key={node.id}
                    className={`${styles.graphNode} ${
                      draggingNodeId === node.id ? styles.graphNodeDragging : ''
                    } ${isActiveNode ? styles.graphNodeActive : ''}`}
                    data-graph-node={node.id}
                    data-node-active={isActiveNode ? 'true' : 'false'}
                    role="button"
                    tabIndex={0}
                    aria-label={`Estado ${node.label}${
                      node.isInitial ? ', inicial' : ''
                    }${node.isFinal ? ', final' : ''}`}
                    onPointerDown={(event) => {
                      event.stopPropagation();
                      if (toolMode === 'add-edge' || toolMode === 'add-node') {
                        return;
                      }
                      nodeDragRef.current = {
                        stateId: node.id,
                        startClientX: event.clientX,
                        startClientY: event.clientY,
                        startNodeX: node.x,
                        startNodeY: node.y,
                        moved: false,
                      };
                      setDraggingNodeId(node.id);
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (toolMode === 'add-edge') {
                        handleNodeClickOrAction(node.id);
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        handleNodeClickOrAction(node.id);
                      } else if (
                        event.key === 'Delete' ||
                        event.key === 'Backspace'
                      ) {
                        event.preventDefault();
                        onDeleteState(node.id);
                        setSelection(null);
                      }
                    }}
                  >
                    {/* Flecha entrante para el estado inicial */}
                    {node.isInitial && (
                      <line
                        x1={node.x - NODE_RADIUS - 34}
                        y1={node.y}
                        x2={node.x - NODE_RADIUS - 4}
                        y2={node.y}
                        stroke="#1F1E1C"
                        strokeWidth={2.6}
                        markerEnd="url(#tm-arrow)"
                      />
                    )}

                    {/* Círculo principal del nodo */}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={NODE_RADIUS}
                      fill={fill}
                      stroke={
                        node.hasError
                          ? '#B8332A'
                          : isSelected || isActiveNode
                            ? '#1F1E1C'
                            : scheme?.border ?? '#1F1E1C'
                      }
                      strokeWidth={isSelected || isActiveNode ? 4 : 2.5}
                    />

                    {/* Doble círculo para estados finales */}
                    {node.isFinal && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={NODE_RADIUS - 6}
                        fill="none"
                        stroke={textFill}
                        strokeWidth={2}
                      />
                    )}

                    <text
                      x={node.x}
                      y={node.y}
                      fill={textFill}
                      className={styles.nodeLabel}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          <div className={styles.zoomOverlay}>
            <button
              type="button"
              className={styles.zoomBtn}
              aria-label="Acercar grafo"
              onClick={() =>
                setTransform((prev) => ({
                  ...prev,
                  scale: Math.min(2.2, prev.scale * 1.18),
                }))
              }
            >
              <IconZoomIn width={18} height={18} />
            </button>
            <button
              type="button"
              className={styles.zoomBtn}
              aria-label="Alejar grafo"
              onClick={() =>
                setTransform((prev) => ({
                  ...prev,
                  scale: Math.max(0.25, prev.scale / 1.18),
                }))
              }
            >
              <IconZoomOut width={18} height={18} />
            </button>
          </div>
        </div>
      </div>

      <FormalDefinitionPanel
        compiled={compiled}
        activeTransition={activeTransition}
        onExportSvg={() => {
          downloadGraphSvg(graph, stateColors);
        }}
        onExportPng={() => {
          void downloadGraphPng(graph, stateColors);
        }}
      />
    </section>
  );
}
