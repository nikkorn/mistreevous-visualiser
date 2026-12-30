import { ConnectorProps, getConnectorPath } from './DefaultConnector';

/**
 * The FailedConnector component.
 */
export const FailedConnector: React.FunctionComponent<ConnectorProps> = (props) => {
  return <path className="connector-path failed" d={getConnectorPath(props)} fill="transparent" />;
};
