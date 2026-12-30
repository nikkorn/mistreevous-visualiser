import { Position } from './workflo'; 

import './DefaultConnector.css';

/**
 * The props shared by all connector components.
 */
export type ConnectorProps = {
  source: Position;
  target: Position;
  containerWidth: number;
  containerHeight: number;
};

/**
 * Gets the path for a smooth curve between the source and target positions.
 */
export function getConnectorPath({ source, target, containerWidth }: ConnectorProps): string {
  return `M${source.x} ${source.y} C${containerWidth / 2} ${source.y} ${containerWidth / 2} ${target.y} ${target.x} ${target.y}`;
}

/**
 * The DefaultConnector component props.
 */
export type DefaultConnectorProps = ConnectorProps;

/**
 * The DefaultConnector component.
 */
export const DefaultConnector: React.FunctionComponent<DefaultConnectorProps> = (props) => {
  return <path className="connector-path default" d={getConnectorPath(props)} fill="transparent" />;
};
