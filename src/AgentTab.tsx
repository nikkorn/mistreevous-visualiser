import AceEditor from "react-ace";

import "ace-builds/src-noconflict/mode-javascript";
import "ace-builds/src-noconflict/theme-sqlserver";
import "ace-builds/src-noconflict/theme-tomorrow_night";

import Alert from "@mui/material/Alert/Alert";

import { ThemeMode } from "./theme";

import './AgentTab.css';

export type AgentTabProps = {
    /** The agent class value. */
    value: string;

    onChange(value: string): void

    /** The agent error message. */
    errorMessage?: string;

    readOnly: boolean;

    themeMode: ThemeMode;
}

/**
 * The AgentTab component.
 */
 export const AgentTab: React.FunctionComponent<AgentTabProps> = ({ value, onChange, errorMessage, readOnly, themeMode }) => {
    return (
        <div className="sidebar-tab agent-tab">
            <AceEditor
                className="sidebar-tab-editor"
                value={value}
                onChange={onChange}
                readOnly={readOnly}
                width="100%"
                height="100%"
                fontSize={13}
                mode="javascript"
                theme={themeMode === "dark" ? "tomorrow_night" : "sqlserver"}
                setOptions={{ useWorker: false, showPrintMargin: false }}
            />
            {errorMessage && <Alert className="sidebar-tab-alert" severity="error">{errorMessage}</Alert>}
        </div>
    );
  }
