import React from 'react';

import { NodeContainer } from './NodeContainer';
import { ConnectorType, NodeType, NodeWithChildren } from './workflo';

import './WorkflowCanvas.css';

const MIN_SCALE = 0.5;
const MAX_SCALE = 2;
const ZOOM_SENSITIVITY = 0.001;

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
}

/**
 * The WorkflowCanvas component state.
 */
export type WorkflowCanvasState = {
	translateX: number;
	translateY: number;
	scale: number;
}

/**
 * The WorkflowCanvas component.
 */
export class WorkflowCanvas extends React.Component<WorkflowCanvasProps, WorkflowCanvasState> {
	/** A reference to the canvas wrapper. */
	private readonly _canvasWrapperRef: React.RefObject<HTMLDivElement>;

	/** A reference to root nodes container. */
	private readonly _rootNodesContainerRef: React.RefObject<HTMLDivElement>;

	/** The last canvas drag position. */
	private _lastCanvasDragPosition: { x: number, y: number } | null = null;

	/**
     * Creates the WorkflowCanvas element.
     * @param props The component properties.
     */
	public constructor(props: WorkflowCanvasProps) {
        super(props);

		this._canvasWrapperRef = React.createRef();
		this._rootNodesContainerRef = React.createRef();

        // Set the initial state for the component.
        this.state = {
			translateX: 0,
			translateY: 0,
			scale: 1
        };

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
							<circle cx="0.5" cy="0.5" r="0.5" fill="#949494"></circle>
						</pattern>
						<rect x="0" y="0" width="100%" height="100%" fill="url(#canvas-pattern-background)"></rect>
					</svg>
					<div className="workflow-canvas-elements-box" style={{ transformOrigin: "0 0", transform: `translate(${this.state.translateX}px, ${this.state.translateY}px) translateZ(1px) scale(${this.state.scale})` }}>
						<div ref={this._rootNodesContainerRef} className="workflow-canvas-root-nodes-container">
							{nestedRootNodes.map((rootNode) =>
								<NodeContainer
									key={rootNode.node.id}
									parentNode={rootNode.node}
									childNodes={rootNode.children}
									nodeComponents={this.props.nodeComponents}
									connectorComponents={this.props.connectorComponents}
								/>
							)}
						</div>
					</div>
				</div>
			</div>
		);
	}

	public componentDidMount(): void {
		// React attaches wheel listeners as passive, so we attach our own to be able to prevent page scrolling.
		this._canvasWrapperRef.current?.addEventListener("wheel", this._onWheel, { passive: false });
		window.addEventListener("mouseup", this._onWindowMouseUp);

		this.props.onInitialise?.(this._getInstanceObject());
		this.props.onUpdate?.();
	}

	public componentWillUnmount(): void {
		this._canvasWrapperRef.current?.removeEventListener("wheel", this._onWheel);
		window.removeEventListener("mouseup", this._onWindowMouseUp);
	}

	public componentDidUpdate(): void {
		this.props.onUpdate?.();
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

		const cursorX = event.clientX - bounds.left;
		const cursorY = event.clientY - bounds.top;
		const zoomFactor = Math.exp(-event.deltaY * ZOOM_SENSITIVITY);

		this.setState((state) => {
			const scale = Math.min(Math.max(state.scale * zoomFactor, MIN_SCALE), MAX_SCALE);

			// The point on the canvas (in unscaled coordinates) that is currently under the cursor.
			const canvasX = (cursorX - state.translateX) / state.scale;
			const canvasY = (cursorY - state.translateY) / state.scale;

			return {
				scale,
				translateX: cursorX - canvasX * scale,
				translateY: cursorY - canvasY * scale
			};
		});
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

		this.setState({ 
			translateY: (canvasWrapperOffsetHeight / 2) - (rootNodesContainerOffsetHeight / 2),
			translateX: (canvasWrapperOffsetWidth / 2) - (rootNodesContainerOffsetWidth / 2),
			scale: 1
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
