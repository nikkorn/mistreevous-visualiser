import type { DefaultNodeArgument } from './DefaultNode';

/**
 * The NodeArgument component props.
 */
export type NodeArgumentProps = {
  arg: DefaultNodeArgument;
};

/**
 * Shows a node argument as a coloured pill, with the colour depending on the type of the argument.
 * The pill styles are defined in DefaultNode.css.
 */
export const NodeArgument: React.FunctionComponent<NodeArgumentProps> = ({ arg }) => {
  if (typeof arg === "string") {
    return <p className="default-node-argument string">{`"${arg}"`}</p>;
  } else if (typeof arg === "number") {
    return <p className="default-node-argument number">{arg}</p>;
  } else if (typeof arg === "boolean") {
    return <p className="default-node-argument boolean">{arg ? "true" : "false"}</p>;
  } else if (arg === null || arg === undefined) {
    return <p className="default-node-argument null">{arg === null ? "null" : "undefined"}</p>;
  } else if (typeof arg === "object" && Object.keys(arg).length === 1 && Object.prototype.hasOwnProperty.call(arg, "$")) {
    return <p className="default-node-argument agent-property-reference">{arg["$"]}</p>;
  } else {
    return <p className="default-node-argument unknown">{JSON.stringify(arg)}</p>;
  }
};
