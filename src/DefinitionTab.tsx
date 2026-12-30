import AceEditor from "react-ace";

import "ace-builds/src-noconflict/mode-json";
import "ace-builds/src-noconflict/theme-sqlserver";
import "ace-builds/src-noconflict/theme-tomorrow_night";
import "./mode-mdsl";

import Alert from "@mui/material/Alert/Alert";
import Chip from "@mui/material/Chip";

import { DefinitionType } from "./App";
import { ExamplesMenu } from "./ExamplesMenu";
import { Example } from "./Examples";
import { ThemeMode } from "./theme";

import './DefinitionTab.css';

export type DefinitionTabProps = {
    /** The definition value. */
    definition: string;

    /** The definition value. */
    definitionType: DefinitionType;

    /** The callback for definition value changes. */
    onChange(value: string): void

    /** The definition error message. */
    errorMessage?: string;

    readOnly: boolean;

    onExampleSelected(example: Example): void;

    onConvertButtonPress(): void;

    themeMode: ThemeMode;
}

/**
 * The DefinitionTab component.
 */
 export const DefinitionTab: React.FunctionComponent<DefinitionTabProps> = ({ definition, definitionType, onChange, errorMessage, readOnly, onExampleSelected, onConvertButtonPress, themeMode }) => {
    return (
        <div className="sidebar-tab definition-tab">
            <div className="definition-tab-toolbar">
                <ExamplesMenu onExampleSelected={onExampleSelected} />
                <div className="definition-tab-toolbar-chips">
                    {definitionType === DefinitionType.MDSL && <Chip label="MDSL" size="small" />}
                    {definitionType === DefinitionType.JSON && <Chip label="JSON" size="small" />}
                    {definitionType === DefinitionType.MDSL && !readOnly && <Chip variant="outlined" label="Convert to JSON" size="small" clickable onClick={() => onConvertButtonPress()} />}
                </div>
            </div>
            <AceEditor
                className="sidebar-tab-editor"
                value={definition}
                onChange={(value) => onChange(value)}
                readOnly={readOnly}
                width="100%"
                height="100%"
                fontSize={13}
                mode={definitionType === DefinitionType.JSON ? "json" : "mdsl"}
                theme={themeMode === "dark" ? "tomorrow_night" : "sqlserver"}
                setOptions={{ useWorker: false, showPrintMargin: false }}
            />
            {errorMessage && <Alert className="sidebar-tab-alert" severity="error">{errorMessage}</Alert>}
        </div>
    );
  }
  
