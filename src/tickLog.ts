import { NodeDetails, State } from "mistreevous";

import type { DefaultNodeArgument } from "./workflo/DefaultNode";

/** The short name of a node state, as shown in the log. */
export type StateName = "ready" | "running" | "succeeded" | "failed";

/**
 * The details of a node that we keep from one tick to the next, so that we can tell what changed.
 */
export type NodeSnapshot = {
    id: string;
    name: string;
    args: DefaultNodeArgument[];
    type: string;
    depth: number;
    state: State;
};

/**
 * A change in the state of a single node during a tick.
 */
export type TickChange = {
    id: string;
    name: string;
    args: DefaultNodeArgument[];
    type: string;
    depth: number;
    from: StateName;
    to: StateName;
};

/**
 * What happened during a single tick.
 */
export type TickLogEntry = {
    /** The tick number, starting from 1. */
    tick: number;

    /** The nodes that changed state, in the order that they appear in the tree. */
    changes: TickChange[];

    /** The error that was thrown by the tick, if there was one. */
    error?: string;
};

/** The most entries that we keep. Older ones are dropped so that a long run can't use up memory. */
export const MAX_TICK_LOG_ENTRIES = 500;

/**
 * Gets the short name of a node state.
 */
export function getStateName(state: State): StateName {
    switch (state) {
        case State.RUNNING:
            return "running";

        case State.SUCCEEDED:
            return "succeeded";

        case State.FAILED:
            return "failed";

        default:
            return "ready";
    }
}

/**
 * Takes a snapshot of the state of every node in the tree, keyed on node id and in tree order.
 * @param root The details of the root node of the tree.
 */
export function snapshotNodes(root: NodeDetails): Map<string, NodeSnapshot> {
    const snapshots = new Map<string, NodeSnapshot>();

    const visit = (node: NodeDetails, depth: number) => {
        snapshots.set(node.id, {
            id: node.id,
            name: node.name,
            args: (node.args ?? []) as DefaultNodeArgument[],
            type: node.type,
            depth,
            state: node.state
        });

        (node.children ?? []).forEach((child) => visit(child, depth + 1));
    };

    visit(root, 0);

    return snapshots;
}

/**
 * Works out which nodes changed state between two snapshots.
 * @param previous The snapshot from before the tick.
 * @param next The snapshot from after the tick.
 * @returns The changes, in tree order.
 */
export function getTickChanges(previous: Map<string, NodeSnapshot>, next: Map<string, NodeSnapshot>): TickChange[] {
    const changes: TickChange[] = [];

    next.forEach((snapshot, id) => {
        const before = previous.get(id);

        if (before && before.state === snapshot.state) {
            return;
        }

        changes.push({
            id,
            name: snapshot.name,
            args: snapshot.args,
            type: snapshot.type,
            depth: snapshot.depth,
            from: before ? getStateName(before.state) : "ready",
            to: getStateName(snapshot.state)
        });
    });

    return changes;
}
