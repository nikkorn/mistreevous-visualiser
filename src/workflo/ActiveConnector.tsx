import { ConnectorProps, getConnectorPath } from './DefaultConnector';

/**
 * The ActiveConnector component.
 */
export const ActiveConnector: React.FunctionComponent<ConnectorProps> = (props) => {
  return <path className="connector-path active" d={getConnectorPath(props)} fill="transparent" />;
};
