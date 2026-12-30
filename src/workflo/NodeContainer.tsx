import React, { useCallback, useLayoutEffect, useRef, useState } from "react";

import { Node } from './Node';

import { NodeType, ChildNode } from "./workflo";

import './NodeContainer.css';

/**
 * The NodeContainer component props.
 */
export type NodeContainerProps = {
    parentNode: NodeType;
	childNodes: ChildNode[];
    nodeComponents: { [key: string]: React.ClassType<any, any, any> };
    connectorComponents: { [key: string]: React.ClassType<any, any, any> };
};

const areOffsetsEqual = (a: number[], b: number[]) => a.length === b.length && a.every((value, index) => value === b[index]);

/**
 * The NodeContainer component.
 */
export const NodeContainer: React.FunctionComponent<NodeContainerProps> = ({ parentNode, childNodes, nodeComponents, connectorComponents }) => {
    // The ref to the node children container.
    const nodeChildrenContainerRef = useRef<HTMLDivElement>(null);

    const [connectorTargetOffsets, setConnectorTargetOffsets] = useState<number[]>([]);
    const [nodeChildrenContainerHeight, setNodeChildrenContainerHeight] = useState<number>(0);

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
    }, [measure, childNodes.length]);

    return (
        <div className="workflow-canvas-node-container">
            <div className="workflow-canvas-node-parent-container">
                <Node key={parentNode.id} wrapped={nodeComponents[parentNode.variant]} model={parentNode} />
            </div>
            {childNodes.length > 0 && (
                <>
                    <div className="workflow-canvas-node-connector-svg-wrapper">
                        <svg className="workflow-canvas-node-connector-svg">
                            {connectorTargetOffsets.length === childNodes.length && connectorTargetOffsets.map((offset, index) => {
                                const { connector } = childNodes[index];       
                                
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
                        {childNodes.map((childNode) =>
                            <NodeContainer
                                key={childNode.child.node.id}
                                parentNode={childNode.child.node} 
                                childNodes={childNode.child.children} 
                                nodeComponents={nodeComponents}
                                connectorComponents={connectorComponents}
                            />
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
