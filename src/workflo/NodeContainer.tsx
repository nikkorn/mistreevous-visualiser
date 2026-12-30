import React, { useCallback, useLayoutEffect, useRef, useState } from "react";

import { Node } from './Node';

import { NodeType, ChildNode } from "./workflo";

/**
 * The NodeContainer component props.
 */
export type NodeContainerProps = {
    parentNode: NodeType;
	childNodes: ChildNode[];
    nodeComponents: { [key: string]: React.ClassType<any, any, any> };
    connectorComponents: { [key: string]: React.ClassType<any, any, any> };

    /** The position of this node in the tree, e.g. "0.2.1". Used to remember which nodes are collapsed. */
    path: string;

    /** The paths of all nodes that are collapsed. */
    collapsedPaths: ReadonlySet<string>;

    onToggleCollapsed(path: string): void;
};

const areOffsetsEqual = (a: number[], b: number[]) => a.length === b.length && a.every((value, index) => value === b[index]);

/** Gets the number of nodes beneath the given children, at any depth. */
const countDescendants = (childNodes: ChildNode[]): number =>
    childNodes.reduce((total, { child }) => total + 1 + countDescendants(child.children), 0);

/** Gets whether any connector beneath the given children is active, i.e. something in there is running. */
const hasActiveDescendant = (childNodes: ChildNode[]): boolean =>
    childNodes.some(({ connector, child }) => connector.variant === "active" || hasActiveDescendant(child.children));

/**
 * The NodeContainer component.
 */
export const NodeContainer: React.FunctionComponent<NodeContainerProps> = ({ parentNode, childNodes, nodeComponents, connectorComponents, path, collapsedPaths, onToggleCollapsed }) => {
    // The ref to the node children container.
    const nodeChildrenContainerRef = useRef<HTMLDivElement>(null);

    const [connectorTargetOffsets, setConnectorTargetOffsets] = useState<number[]>([]);
    const [nodeChildrenContainerHeight, setNodeChildrenContainerHeight] = useState<number>(0);

    const canCollapse = childNodes.length > 0;
    const isCollapsed = canCollapse && collapsedPaths.has(path);

    // A collapsed node renders as though it has no children.
    const visibleChildNodes = isCollapsed ? [] : childNodes;

    // Work out the connector target offsets based on the heights and positions of each child node.
    const measure = useCallback(() => {
        const container = nodeChildrenContainerRef.current;
        const offsets: number[] = [];

        let childPositionOffset = 0;

        for (const childElement of Array.from(container?.children ?? [])) {
            const childHeight = childElement.clientHeight;

            // The end point of the connector should be aligned with the middle of the child element.
            offsets.push(childPositionOffset + (childHeight / 2));

            childPositionOffset += childHeight;
        }

        // State setters bail out when the value is unchanged, but arrays are compared by reference.
        setConnectorTargetOffsets((current) => areOffsetsEqual(current, offsets) ? current : offsets);
        setNodeChildrenContainerHeight(container?.clientHeight || 0);
    }, []);

    // Measure after every render, as well as whenever the children container is resized (e.g. fonts loading).
    useLayoutEffect(() => {
        measure();
    });

    useLayoutEffect(() => {
        const container = nodeChildrenContainerRef.current;

        if (!container || typeof ResizeObserver === "undefined") {
            return;
        }

        const observer = new ResizeObserver(() => measure());

        observer.observe(container);

        return () => observer.disconnect();
    }, [measure, visibleChildNodes.length]);

    const renderToggle = () => {
        if (!canCollapse) {
            return null;
        }

        const descendantCount = countDescendants(childNodes);

        return (
            <button
                type="button"
                className={`workflow-canvas-node-toggle ${isCollapsed ? "collapsed" : "expanded"} ${isCollapsed && hasActiveDescendant(childNodes) ? "active" : ""}`}
                aria-expanded={!isCollapsed}
                aria-label={isCollapsed ? `Expand ${descendantCount} hidden nodes` : "Collapse child nodes"}
                title={isCollapsed ? `Expand (${descendantCount} hidden)` : "Collapse"}
                // Stop the canvas from treating this as the start of a drag.
                onMouseDown={(event) => event.stopPropagation()}
                onClick={() => onToggleCollapsed(path)}
            >
                {isCollapsed ? `+${descendantCount}` : "\u2212"}
            </button>
        );
    };

    return (
        <div className="workflow-canvas-node-container">
            <div className="workflow-canvas-node-parent-container">
                <Node key={parentNode.id} wrapped={nodeComponents[parentNode.variant]} model={parentNode} />
                {renderToggle()}
            </div>
            {visibleChildNodes.length > 0 && (
                <>
                    <div className="workflow-canvas-node-connector-svg-wrapper">
                        <svg className="workflow-canvas-node-connector-svg">
                            {connectorTargetOffsets.length === visibleChildNodes.length && connectorTargetOffsets.map((offset, index) => {
                                const { connector } = visibleChildNodes[index];       
                                
                                const Connector = connectorComponents[connector.variant];

                                return (
                                    <Connector
                                        key={connector.id}
                                        source={{ x: 0, y: nodeChildrenContainerHeight / 2 }} 
                                        target={{ x: 40, y: offset }}
                                        containerWidth={40}
                                        containerHeight={nodeChildrenContainerHeight}
                                    />
                                );
                            })}
                        </svg>
                    </div>
                    <div ref={nodeChildrenContainerRef} className="workflow-canvas-node-children-container">
                        {visibleChildNodes.map((childNode, index) =>
                            <NodeContainer
                                key={childNode.child.node.id}
                                parentNode={childNode.child.node} 
                                childNodes={childNode.child.children} 
                                nodeComponents={nodeComponents}
                                connectorComponents={connectorComponents}
                                path={`${path}.${index}`}
                                collapsedPaths={collapsedPaths}
                                onToggleCollapsed={onToggleCollapsed}
                            />
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
