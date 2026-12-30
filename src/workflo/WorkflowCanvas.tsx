import React from 'react';

import Add from '@mui/icons-material/Add';
import FitScreen from '@mui/icons-material/FitScreen';
import MapOutlined from '@mui/icons-material/MapOutlined';
import Remove from '@mui/icons-material/Remove';
import UnfoldMore from '@mui/icons-material/UnfoldMore';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

import { Minimap, MinimapNode } from './Minimap';
import { NodeContainer } from './NodeContainer';
import { ConnectorType, NodeType, NodeWithChildren } from './workflo';

import './WorkflowCanvas.css';

const MIN_SCALE = 0.25;
const MAX_SCALE = 2;
const ZOOM_SENSITIVITY = 0.001;

/** The multiplier applied to the scale by the zoom in and zoom out buttons. */
const BUTTON_ZOOM_FACTOR = 1.25;

export type WorkflowCanvasInstance = {
	fit(): void;
}

/**
 * The WorkflowCanvas component props.
 */
export type WorkflowCanvasProps = {
	nodes: NodeType[];
	connectors: ConnectorType[];
	nodeComponents: { [key: string]: React.ClassType<any, any, any> };
	connectorComponents: { [key: string]: React.ClassType<any, any, any> };
	onInitialise?(instance: WorkflowCanvasInstance): void;
	onUpdate?(): void;

	/** When this value changes, all collapsed nodes are expanded again. */
	resetKey?: string | null;
}

/**
 * The WorkflowCanvas component state.
 */
export type WorkflowCanvasState = {
	translateX: number;
	translateY: number;
	scale: number;
	viewSize: { width: number, height: number };
	minimapNodes: MinimapNode[];
	isMinimapVisible: boolean;

	/** The tree positions (e.g. "0.2.1") of the nodes that are collapsed. */
	collapsedPaths: ReadonlySet<string>;
}

/**
 * The WorkflowCanvas component.
 */
export class WorkflowCanvas extends React.Component<WorkflowCanvasProps, WorkflowCanvasState> {
	/** A reference to the canvas wrapper. */
	private readonly _canvasWrapperRef: React.RefObject<HTMLDivElement>;

	/** A reference to root nodes container. */
	private readonly _rootNodesContainerRef: React.RefObject<HTMLDivElement>;

	/** A reference to the (translated and scaled) elements box. */
	private readonly _elementsBoxRef: React.RefObject<HTMLDivElement>;

	/** The last canvas drag position. */
	private _lastCanvasDragPosition: { x: number, y: number } | null = null;

	/** The observer that tracks the size of the canvas wrapper. */
	private _resizeObserver: ResizeObserver | null = null;

	/**
     * Creates the WorkflowCanvas element.
     * @param props The component properties.
     */
	public constructor(props: WorkflowCanvasProps) {
        super(props);

		this._canvasWrapperRef = React.createRef();
		this._rootNodesContainerRef = React.createRef();
		this._elementsBoxRef = React.createRef();

        // Set the initial state for the component.
        this.state = {
			translateX: 0,
			translateY: 0,
			scale: 1,
			viewSize: { width: 0, height: 0 },
			minimapNodes: [],
			isMinimapVisible: true,
			collapsedPaths: new Set()
        };

		this._onToggleCollapsed = this._onToggleCollapsed.bind(this);
		this._onWheel = this._onWheel.bind(this);
		this._onCanvasMouseDown = this._onCanvasMouseDown.bind(this);
		this._onCanvasMouseMove = this._onCanvasMouseMove.bind(this);
		this._onWindowMouseUp = this._onWindowMouseUp.bind(this);
    }

	/**
	 * Renders the component.
	 */
	public render(): React.ReactNode {
		const nestedRootNodes = WorkflowCanvas._getNestedRootNodes(this.props.nodes, this.props.connectors);

		return (
			<div ref={this._canvasWrapperRef} className="workflow-canvas-wrapper" 
				onMouseDown={this._onCanvasMouseDown}
				onMouseMove={this._onCanvasMouseMove}>
				<div className="workflow-canvas">
					<svg className="workflow-canvas-background-svg">
						<pattern id="canvas-pattern-background" x={this.state.translateX} y={this.state.translateY} width={20 * this.state.scale} height={20 * this.state.scale} patternUnits="userSpaceOnUse">
							<circle className="workflow-canvas-background-dot" cx="0.5" cy="0.5" r="0.75"></circle>
						</pattern>
						<rect x="0" y="0" width="100%" height="100%" fill="url(#canvas-pattern-background)"></rect>
					</svg>
					<div ref={this._elementsBoxRef} className="workflow-canvas-elements-box" style={{ transformOrigin: "0 0", transform: `translate(${this.state.translateX}px, ${this.state.translateY}px) translateZ(1px) scale(${this.state.scale})` }}>
						<div ref={this._rootNodesContainerRef} className="workflow-canvas-root-nodes-container">
							{nestedRootNodes.map((rootNode, index) =>
								<NodeContainer
									key={rootNode.node.id}
									parentNode={rootNode.node}
									childNodes={rootNode.children}
									nodeComponents={this.props.nodeComponents}
									connectorComponents={this.props.connectorComponents}
									path={`${index}`}
									collapsedPaths={this.state.collapsedPaths}
									onToggleCollapsed={this._onToggleCollapsed}
								/>
							)}
						</div>
					</div>
				</div>
				{this._renderOverlay()}
			</div>
		);
	}

	/**
	 * Renders the zoom controls and the minimap on top of the canvas.
	 */
	private _renderOverlay(): React.ReactNode {
		const { scale, viewSize, minimapNodes, isMinimapVisible, translateX, translateY } = this.state;

		const viewport = {
			x: -translateX / scale,
			y: -translateY / scale,
			width: viewSize.width / scale,
			height: viewSize.height / scale
		};

		return (
			// Stop mouse events from here reaching the canvas, otherwise pressing a button would start a drag.
			<div className="workflow-canvas-overlay" onMouseDown={(event) => event.stopPropagation()}>
				{isMinimapVisible && minimapNodes.length > 0 && (
					<div className="workflow-canvas-minimap">
						<Minimap nodes={minimapNodes} viewport={viewport} onNavigate={(x, y) => this._centreOn(x, y)} />
					</div>
				)}
				<div className="workflow-canvas-zoom-controls">
					<Tooltip title="Zoom out"><IconButton size="small" aria-label="Zoom out" onClick={() => this._zoomBy(1 / BUTTON_ZOOM_FACTOR)}><Remove fontSize="small" /></IconButton></Tooltip>
					<span className="workflow-canvas-zoom-level">{Math.round(scale * 100)}%</span>
					<Tooltip title="Zoom in"><IconButton size="small" aria-label="Zoom in" onClick={() => this._zoomBy(BUTTON_ZOOM_FACTOR)}><Add fontSize="small" /></IconButton></Tooltip>
					<span className="workflow-canvas-zoom-divider" />
					<Tooltip title="Fit to screen"><IconButton size="small" aria-label="Fit to screen" onClick={() => this._fit()}><FitScreen fontSize="small" /></IconButton></Tooltip>
					{this.state.collapsedPaths.size > 0 && (
						<Tooltip title="Expand all nodes"><IconButton size="small" aria-label="Expand all nodes" onClick={() => this.setState({ collapsedPaths: new Set() })}><UnfoldMore fontSize="small" /></IconButton></Tooltip>
					)}
					<Tooltip title={isMinimapVisible ? "Hide overview" : "Show overview"}>
						<IconButton size="small" aria-label="Toggle overview" color={isMinimapVisible ? "primary" : "default"} onClick={() => this.setState((state) => ({ isMinimapVisible: !state.isMinimapVisible }))}><MapOutlined fontSize="small" /></IconButton>
					</Tooltip>
				</div>
			</div>
		);
	}

	public componentDidMount(): void {
		// React attaches wheel listeners as passive, so we attach our own to be able to prevent page scrolling.
		this._canvasWrapperRef.current?.addEventListener("wheel", this._onWheel, { passive: false });
		window.addEventListener("mouseup", this._onWindowMouseUp);

		if (this._canvasWrapperRef.current && typeof ResizeObserver !== "undefined") {
			this._resizeObserver = new ResizeObserver(() => this._measureView());
			this._resizeObserver.observe(this._canvasWrapperRef.current);
		}

		this._measureView();
		this._measureNodes();

		this.props.onInitialise?.(this._getInstanceObject());
		this.props.onUpdate?.();
	}

	public componentWillUnmount(): void {
		this._canvasWrapperRef.current?.removeEventListener("wheel", this._onWheel);
		window.removeEventListener("mouseup", this._onWindowMouseUp);
		this._resizeObserver?.disconnect();
	}

	public componentDidUpdate(prevProps: WorkflowCanvasProps): void {
		// Positions in a different tree mean nothing, so expand everything when told the tree has been swapped out.
		if (prevProps.resetKey !== this.props.resetKey && this.state.collapsedPaths.size > 0) {
			this.setState({ collapsedPaths: new Set() });
		}

		this._measureNodes();
		this.props.onUpdate?.();
	}

	/**
	 * Collapses the node at the given tree position if it is expanded, and expands it if it is collapsed.
	 */
	private _onToggleCollapsed(path: string): void {
		this.setState((state) => {
			const collapsedPaths = new Set(state.collapsedPaths);

			if (!collapsedPaths.delete(path)) {
				collapsedPaths.add(path);
			}

			return { collapsedPaths };
		});
	}

	/**
	 * Records the size of the visible part of the canvas.
	 */
	private _measureView(): void {
		const wrapper = this._canvasWrapperRef.current;

		if (!wrapper) {
			return;
		}

		const { width, height } = this.state.viewSize;

		if (width !== wrapper.offsetWidth || height !== wrapper.offsetHeight) {
			this.setState({ viewSize: { width: wrapper.offsetWidth, height: wrapper.offsetHeight } });
		}
	}

	/**
	 * Records the position, size and state of every node, in canvas coordinates, for the minimap.
	 * This is read from the DOM so that the canvas doesn't need to know anything about how nodes are drawn.
	 */
	private _measureNodes(): void {
		const box = this._elementsBoxRef.current;

		if (!box) {
			return;
		}

		const boxBounds = box.getBoundingClientRect();
		const scale = this.state.scale;

		const nodes: MinimapNode[] = Array.from(box.querySelectorAll<HTMLElement>(".workflow-canvas-node")).map((element) => {
			const bounds = element.getBoundingClientRect();
			const classes = element.firstElementChild?.classList;

			let state: MinimapNode["state"] = "ready";

			if (classes?.contains("running")) {
				state = "running";
			} else if (classes?.contains("succeeded")) {
				state = "succeeded";
			} else if (classes?.contains("failed")) {
				state = "failed";
			}

			return {
				x: Math.round((bounds.left - boxBounds.left) / scale),
				y: Math.round((bounds.top - boxBounds.top) / scale),
				width: Math.round(bounds.width / scale),
				height: Math.round(bounds.height / scale),
				state
			};
		});

		// Only update state when something changed, otherwise measuring after every update would loop forever.
		if (JSON.stringify(nodes) !== JSON.stringify(this.state.minimapNodes)) {
			this.setState({ minimapNodes: nodes });
		}
	}

	/**
	 * Moves the view so that the given canvas coordinates are in the centre of it.
	 */
	private _centreOn(x: number, y: number): void {
		this.setState((state) => ({
			translateX: state.viewSize.width / 2 - x * state.scale,
			translateY: state.viewSize.height / 2 - y * state.scale
		}));
	}

	/**
	 * Zooms around a point in the view, keeping the canvas point under it fixed.
	 */
	private _zoomAround(pointX: number, pointY: number, zoomFactor: number): void {
		this.setState((state) => {
			const scale = Math.min(Math.max(state.scale * zoomFactor, MIN_SCALE), MAX_SCALE);

			// The point on the canvas (in unscaled coordinates) that is currently under the point.
			const canvasX = (pointX - state.translateX) / state.scale;
			const canvasY = (pointY - state.translateY) / state.scale;

			return {
				scale,
				translateX: pointX - canvasX * scale,
				translateY: pointY - canvasY * scale
			};
		});
	}

	/**
	 * Zooms around the centre of the view.
	 */
	private _zoomBy(zoomFactor: number): void {
		const wrapper = this._canvasWrapperRef.current;

		this._zoomAround((wrapper?.offsetWidth || 0) / 2, (wrapper?.offsetHeight || 0) / 2, zoomFactor);
	}

	/**
	 * Zooms the canvas, keeping the point under the cursor fixed.
	 */
	private _onWheel(event: WheelEvent): void {
		event.preventDefault();

		const bounds = this._canvasWrapperRef.current?.getBoundingClientRect();

		if (!bounds) {
			return;
		}

		this._zoomAround(event.clientX - bounds.left, event.clientY - bounds.top, Math.exp(-event.deltaY * ZOOM_SENSITIVITY));
	}

	private _onCanvasMouseDown(event: React.MouseEvent): void {
		this._lastCanvasDragPosition = { x: event.clientX, y: event.clientY };
	}

	private _onCanvasMouseMove(event: React.MouseEvent): void {
		if (!this._lastCanvasDragPosition) {
			return;
		}

		const deltaX = event.clientX - this._lastCanvasDragPosition.x;
		const deltaY = event.clientY - this._lastCanvasDragPosition.y;

		this._lastCanvasDragPosition = { x: event.clientX, y: event.clientY };

		this.setState((state) => ({
			translateX: state.translateX + deltaX,
			translateY: state.translateY + deltaY
		}));
	}

	private _onWindowMouseUp(): void {
		this._lastCanvasDragPosition = null;
	}

	/**
	 * Fit the contents into the centre of the canvas.
	 */
	private _fit(): void {
		const canvasWrapperOffsetHeight = this._canvasWrapperRef.current?.offsetHeight || 0;
		const canvasWrapperOffsetWidth = this._canvasWrapperRef.current?.offsetWidth || 0;
		const rootNodesContainerOffsetHeight = this._rootNodesContainerRef.current?.offsetHeight || 0;
		const rootNodesContainerOffsetWidth = this._rootNodesContainerRef.current?.offsetWidth || 0;

		// Scale down to fit if the tree is bigger than the view, but never scale up past 100%.
		const scale = rootNodesContainerOffsetWidth && rootNodesContainerOffsetHeight
			? Math.min(1, Math.max(MIN_SCALE, Math.min(
				(canvasWrapperOffsetWidth - 80) / rootNodesContainerOffsetWidth,
				(canvasWrapperOffsetHeight - 80) / rootNodesContainerOffsetHeight
			)))
			: 1;

		this.setState({ 
			translateY: (canvasWrapperOffsetHeight / 2) - ((rootNodesContainerOffsetHeight * scale) / 2),
			translateX: (canvasWrapperOffsetWidth / 2) - ((rootNodesContainerOffsetWidth * scale) / 2),
			scale
		})
	} 

	/**
	 * Gets the instance object for use by parent components.
	 * @returns The instance object for use by parent components.
	 */
	private _getInstanceObject(): WorkflowCanvasInstance {
		return {
			fit: () => this._fit()
		}
	} 

	/**
	 * Gets the nested root nodes.
	 * Connectors that reference missing nodes, or that would create a cycle, are ignored.
	 * @param nodes 
	 * @param connectors 
	 * @returns The nested root nodes.
	 */
	private static _getNestedRootNodes(nodes: NodeType[], connectors: ConnectorType[]): NodeWithChildren[] {
		const nodesById = new Map(nodes.map((node) => [node.id, node]));

		const addChildNodes = (parent: NodeWithChildren, ancestorIds: Set<string>) => {
			const pathIds = new Set(ancestorIds).add(parent.node.id);

			parent.children = [];

			connectors
				.filter((connector) => connector.from === parent.node.id)
				.forEach((connector) => {
					const childNode = nodesById.get(connector.to);

					if (!childNode || pathIds.has(childNode.id)) {
						return;
					}

					const child: NodeWithChildren = { node: childNode, children: [] };

					parent.children.push({ connector, child });

					addChildNodes(child, pathIds);
				});
		};

		const targetIds = new Set(connectors.map((connector) => connector.to));

		// Get all of the nodes without incoming connectors, these will be our root nodes.
		const rootNodes: NodeWithChildren[] = nodes
			.filter((node) => !targetIds.has(node.id))
			.map((node) => ({ node, children: [] }));

		// Recursively populate our tree from the root nodes. 
		rootNodes.forEach((rootNode) => addChildNodes(rootNode, new Set()));

		return rootNodes;
	}
}
