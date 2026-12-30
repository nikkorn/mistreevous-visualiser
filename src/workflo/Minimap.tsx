import React, { useCallback, useRef } from 'react';

import './Minimap.css';

export type MinimapNode = {
    x: number;
    y: number;
    width: number;
    height: number;
    state: 'ready' | 'running' | 'succeeded' | 'failed';
};

export type MinimapRect = { x: number; y: number; width: number; height: number };

/**
 * The Minimap component props.
 */
export type MinimapProps = {
    /** The node rectangles, in canvas coordinates. */
    nodes: MinimapNode[];

    /** The part of the canvas that is currently visible, in canvas coordinates. */
    viewport: MinimapRect;

    /** Called with the canvas coordinates that the view should be centred on. */
    onNavigate(x: number, y: number): void;
};

const MINIMAP_WIDTH = 180;
const MINIMAP_HEIGHT = 120;
const MINIMAP_PADDING = 6;

/**
 * The Minimap component. Shows an overview of the whole tree, and where the current view sits within it.
 */
export const Minimap: React.FunctionComponent<MinimapProps> = ({ nodes, viewport, onNavigate }) => {
    const svgRef = useRef<SVGSVGElement>(null);

    // The bounds always include the viewport, so that the viewport rectangle can never be dragged out of sight.
    const rects: MinimapRect[] = [...nodes, viewport];
    const minX = Math.min(...rects.map((rect) => rect.x));
    const minY = Math.min(...rects.map((rect) => rect.y));
    const maxX = Math.max(...rects.map((rect) => rect.x + rect.width));
    const maxY = Math.max(...rects.map((rect) => rect.y + rect.height));

    const boundsWidth = Math.max(maxX - minX, 1);
    const boundsHeight = Math.max(maxY - minY, 1);
    const scale = Math.min((MINIMAP_WIDTH - MINIMAP_PADDING * 2) / boundsWidth, (MINIMAP_HEIGHT - MINIMAP_PADDING * 2) / boundsHeight);

    // Centre the scaled content within the minimap.
    const offsetX = (MINIMAP_WIDTH - boundsWidth * scale) / 2 - minX * scale;
    const offsetY = (MINIMAP_HEIGHT - boundsHeight * scale) / 2 - minY * scale;

    const navigate = useCallback((event: React.PointerEvent<SVGSVGElement>) => {
        const bounds = svgRef.current?.getBoundingClientRect();

        if (!bounds) {
            return;
        }

        onNavigate(
            (event.clientX - bounds.left - offsetX) / scale,
            (event.clientY - bounds.top - offsetY) / scale
        );
    }, [onNavigate, offsetX, offsetY, scale]);

    return (
        <svg
            ref={svgRef}
            className="minimap"
            width={MINIMAP_WIDTH}
            height={MINIMAP_HEIGHT}
            role="img"
            aria-label="Tree overview. Click or drag to move the view."
            onPointerDown={(event) => {
                // Capture the pointer so that dragging carries on working outside of the minimap.
                event.currentTarget.setPointerCapture(event.pointerId);
                navigate(event);
            }}
            onPointerMove={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    navigate(event);
                }
            }}
        >
            {nodes.map((node, index) => (
                <rect
                    key={index}
                    className={`minimap-node ${node.state}`}
                    x={node.x * scale + offsetX}
                    y={node.y * scale + offsetY}
                    width={Math.max(node.width * scale, 1)}
                    height={Math.max(node.height * scale, 1)}
                    rx={1.5}
                />
            ))}
            <rect
                className="minimap-viewport"
                x={viewport.x * scale + offsetX}
                y={viewport.y * scale + offsetY}
                width={viewport.width * scale}
                height={viewport.height * scale}
            />
        </svg>
    );
};
