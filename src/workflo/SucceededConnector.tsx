import { ConnectorProps, getConnectorPath } from './DefaultConnector';

/**
 * The SucceededConnector component.
 */
export const SucceededConnector: React.FunctionComponent<ConnectorProps> = (props) => {
  return <path className="connector-path succeeded" d={getConnectorPath(props)} fill="transparent" />;
};
