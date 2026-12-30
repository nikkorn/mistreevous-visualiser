import React, { useEffect, useRef } from 'react';

import DeleteOutline from '@mui/icons-material/DeleteOutline';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

import { TickLogEntry } from './tickLog';

import './TickLogPanel.css';

/**
 * The TickLogPanel component props.
 */
export type TickLogPanelProps = {
    /** The log entries, oldest first. */
    entries: TickLogEntry[];

    /** The number of ticks that have happened in the current run, including ones that changed nothing. */
    tickCount: number;

    isOpen: boolean;

    isRunning: boolean;

    onToggleOpen(): void;

    onClear(): void;
};

/** How close to the bottom (in pixels) the list needs to be for us to keep it scrolled to the bottom. */
const STICK_TO_BOTTOM_THRESHOLD = 24;

/**
 * The TickLogPanel component. Lists the nodes that changed state on each tick of a run.
 */
export const TickLogPanel: React.FunctionComponent<TickLogPanelProps> = ({ entries, tickCount, isOpen, isRunning, onToggleOpen, onClear }) => {
    const listRef = useRef<HTMLDivElement>(null);
    const isStuckToBottomRef = useRef<boolean>(true);

    // Keep the newest entry in view, unless the user has scrolled up to read something older.
    useEffect(() => {
        const list = listRef.current;

        if (list && isStuckToBottomRef.current) {
            list.scrollTop = list.scrollHeight;
        }
    }, [entries, isOpen]);

    return (
        <section className={`tick-log ${isOpen ? "open" : ""}`} aria-label="Log">
            <div className="tick-log-header">
                <button type="button" className="tick-log-title" aria-expanded={isOpen} onClick={onToggleOpen}>
                    {isOpen ? <ExpandMore fontSize="small" /> : <ExpandLess fontSize="small" />}
                    <span>Log</span>
                </button>
                {/* Nothing to count until the tree has run, so there's no badge before then. */}
                {tickCount > 0 && (
                    <span className={`tick-log-counter ${isRunning ? "running" : ""}`} aria-live="off">
                        {`Tick ${tickCount}`}
                    </span>
                )}
                <span className="tick-log-spacer" />
                {isOpen && (
                    <Tooltip title="Clear the log">
                        <span>
                            <IconButton size="small" aria-label="Clear the log" disabled={entries.length === 0} onClick={onClear}>
                                <DeleteOutline fontSize="small" />
                            </IconButton>
                        </span>
                    </Tooltip>
                )}
            </div>
            {isOpen && (
                <div
                    ref={listRef}
                    className="tick-log-list"
                    onScroll={(event) => {
                        const list = event.currentTarget;

                        isStuckToBottomRef.current = list.scrollHeight - list.scrollTop - list.clientHeight < STICK_TO_BOTTOM_THRESHOLD;
                    }}
                >
                    {entries.length === 0 && (
                        <p className="tick-log-empty">
                            {tickCount === 0 ? "Run the tree to see which nodes change state on each tick." : "Nothing has changed yet."}
                        </p>
                    )}
                    {entries.map((entry) => (
                        <div key={entry.tick} className="tick-log-entry">
                            <div className="tick-log-entry-tick">{entry.tick}</div>
                            <div className="tick-log-entry-changes">
                                {entry.error && <div className="tick-log-error">{entry.error}</div>}
                                {entry.changes.map((change) => (
                                    <div key={change.id} className="tick-log-change" style={{ paddingLeft: `${change.depth * 12}px` }}>
                                        <span className="tick-log-change-label">{change.label}</span>
                                        <span className="tick-log-change-states">
                                            <span className={`tick-log-state ${change.from}`}>{change.from}</span>
                                            <span className="tick-log-arrow" aria-hidden="true">{"\u2192"}</span>
                                            <span className={`tick-log-state ${change.to}`}>{change.to}</span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};
