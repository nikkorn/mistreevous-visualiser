import { useEffect, useState } from "react";

import AccountTreeOutlined from '@mui/icons-material/AccountTreeOutlined';
import PlayArrow from '@mui/icons-material/PlayArrow';
import Repeat from '@mui/icons-material/Repeat';
import Stop from "@mui/icons-material/Stop";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";

import { ActiveConnector } from "./workflo/ActiveConnector";
import { SucceededConnector } from "./workflo/SucceededConnector";
import { WorkflowCanvas, WorkflowCanvasInstance } from "./workflo/WorkflowCanvas";
import { DefaultNode } from "./workflo/DefaultNode";
import { DefaultConnector } from "./workflo/DefaultConnector";
import { NodeType, ConnectorType } from "./workflo/workflo";

import './MainPanel.css';
import { FailedConnector } from "./workflo/FailedConnector";

export type CanvasElements = { nodes: NodeType[], edges: ConnectorType[] };
  
/**
 * The MainPanel component props.
 */
export type MainPanelProps = {
    /** The layout identifier. */
    layoutId: string | null;

    /** The behaviour tree elements. */
    elements: CanvasElements;

    showPlayButton: boolean;

    showReplayButton: boolean;

    showStopButton: boolean;

    onPlayButtonClick(): void;

    onReplayButtonClick(): void;

    onStopButtonClick(): void;
}

/**
 * The MainPanel component.
 */
 export const MainPanel: React.FunctionComponent<MainPanelProps> = ({ layoutId, elements, showPlayButton, showReplayButton, showStopButton, onPlayButtonClick, onReplayButtonClick, onStopButtonClick }) => {
    const [canvasInstance, setCanvasInstance] = useState<WorkflowCanvasInstance | null>(null);
    const [isFitNeeded, setIsFitNeeded] = useState<boolean>(true);
    const [lastLayoutId, setLastLayoutId] = useState<string | null>(null);

    // An effect to call 'fit' on our canvas under certain conditions.
    useEffect(() => {
        // We can't fit until the canvas has initialised, so leave the fit flags as they are until then.
        if (!canvasInstance) {
            return;
        }

        const doNodesExist = elements.nodes.length > 0;

        // If we ever go from having no layout to some layout we should call 'fit'.
        if (doNodesExist && isFitNeeded) {
            canvasInstance.fit();
            setIsFitNeeded(false);
        } else if (!doNodesExist && !isFitNeeded) {
            setIsFitNeeded(true);
        }

        // If we swap layouts we should call 'fit'.
        if (lastLayoutId !== layoutId) {
            canvasInstance.fit();
            setLastLayoutId(layoutId);
        }
    }, [canvasInstance, elements.nodes.length, isFitNeeded, layoutId, lastLayoutId]);

    const hasTree = elements.nodes.length > 0;
    const hasPlaybackControls = showPlayButton || showReplayButton || showStopButton;

    return (
        <div className="main-panel">
            <WorkflowCanvas
                onInitialise={(instance) => setCanvasInstance(instance)}
                resetKey={layoutId}
                nodes={elements.nodes}
                connectors={elements.edges}
                nodeComponents={{
                    "default": DefaultNode
                }}
                connectorComponents={{
                    "default": DefaultConnector,
                    "active": ActiveConnector,
                    "succeeded": SucceededConnector,
                    "failed": FailedConnector
                }}
            />
            {!hasTree && (
                <div className="main-panel-empty-state">
                    <AccountTreeOutlined className="main-panel-empty-state-icon" />
                    <p className="main-panel-empty-state-title">No tree to show yet</p>
                    <p className="main-panel-empty-state-text">Write a definition in the sidebar, or pick an example from the menu next to the Definition tab.</p>
                </div>
            )}
            {hasPlaybackControls && (
                <div className="main-panel-toolbar" onMouseDown={(event) => event.stopPropagation()}>
                    {showPlayButton && (
                        <Tooltip title="Run the tree">
                            <Button className="main-panel-toolbar-button" variant="contained" startIcon={<PlayArrow />} onClick={onPlayButtonClick}>Run</Button>
                        </Tooltip>
                    )}
                    {showReplayButton && (
                        <Tooltip title="Restart from the beginning">
                            <Button className="main-panel-toolbar-button" variant="outlined" startIcon={<Repeat />} onClick={onReplayButtonClick}>Restart</Button>
                        </Tooltip>
                    )}
                    {showStopButton && (
                        <Tooltip title="Stop and reset the tree">
                            <Button className="main-panel-toolbar-button" variant="contained" color="error" startIcon={<Stop />} onClick={onStopButtonClick}>Stop</Button>
                        </Tooltip>
                    )}
                </div>
            )}
        </div>
    );
  }
  
