import * as React from 'react';
import { State, BehaviourTree, convertMDSLToJSON, validateDefinition, BehaviourTreeOptions, NodeDetails } from "mistreevous";
import { toast, ToastContainer } from 'react-toastify';

import './App.css';
import 'react-toastify/dist/ReactToastify.css';

import GithubIcon from "mdi-material-ui/Github";
import mistreevousIcon from './icons/mistreevous-logo.png';  

import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import ViewSidebarOutlined from '@mui/icons-material/ViewSidebarOutlined';
import IconButton from '@mui/material/IconButton';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { CanvasElements, MainPanel } from './MainPanel';
import { AgentTab } from './AgentTab';
import { DefinitionTab } from './DefinitionTab';
import { ErrorBoundary } from './ErrorBoundary';
import { Example, Examples } from './Examples';
import { ThemeMode } from './theme';
import { TickLogPanel } from './TickLogPanel';
import { getTickChanges, MAX_TICK_LOG_ENTRIES, NodeSnapshot, snapshotNodes, TickLogEntry } from './tickLog';

export enum SidebarTab { Definition = 0, Board = 1 };

export enum DefinitionType { None = 0, MDSL = 1, JSON = 2 };

/**
 * The App component props.
 */
export type AppProps = {
	themeMode: ThemeMode;
	onToggleThemeMode(): void;
};

const SIDEBAR_WIDTH_STORAGE_KEY = 'mistreevous-visualiser-sidebar-width';
const MIN_SIDEBAR_WIDTH = 280;
const DEFAULT_SIDEBAR_WIDTH = 440;

/**
 * Gets the sidebar width that the user last chose, if any.
 */
function getInitialSidebarWidth(): number {
	try {
		const saved = parseInt(window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY) ?? "", 10);

		if (!isNaN(saved)) {
			return Math.max(MIN_SIDEBAR_WIDTH, saved);
		}
	} catch {
		// Storage can be unavailable, in which case we use the default width.
	}

	return DEFAULT_SIDEBAR_WIDTH;
}

/**
 * The App component state.
 */
export type AppState = {
	sidebarWidth: number;
	isSidebarCollapsed: boolean;
	layoutId: string | null;
	activeSidebarTab: SidebarTab;
	definition: string;
	definitionType: DefinitionType;
	agent: string;
	agentExceptionMessage: string;
	behaviourTree: BehaviourTree | null;
	behaviourTreeExceptionMessage: string;
	behaviourTreePlayInterval: ReturnType<typeof setInterval> | null;
	canvasElements: CanvasElements;
	tickLog: TickLogEntry[];
	tickCount: number;
	isTickLogOpen: boolean;
}

/**
 * The App component.
 */
export class App extends React.Component<AppProps, AppState> {
	/** The node states from after the last tick, used to work out what the next tick changed. */
	private _lastNodeSnapshots: Map<string, NodeSnapshot> = new Map();

	/** The number of ticks in the current run. */
	private _tickCount: number = 0;

	/**
	 * Creates the App element.
	 * @param props The control properties.
	 */
	public constructor(props: AppProps) {
		super(props);

		// Set the initial state for the component.
		this.state = {
			sidebarWidth: getInitialSidebarWidth(),
			isSidebarCollapsed: false,
			layoutId: null,
			activeSidebarTab: SidebarTab.Definition,
			definition: "",
			definitionType: DefinitionType.None,
			agent: "class Agent {}",
			agentExceptionMessage: "",
			behaviourTree: null,
			behaviourTreeExceptionMessage: "",
			behaviourTreePlayInterval: null,
			canvasElements: { nodes: [], edges: [] },
			tickLog: [],
			tickCount: 0,
			isTickLogOpen: false
		};

		this._onDefinitionChange = this._onDefinitionChange.bind(this);
		this._onAgentChange = this._onAgentChange.bind(this);
		this._onExampleSelected = this._onExampleSelected.bind(this);
		this._convertDefinitonToJson = this._convertDefinitonToJson.bind(this);
	}

	/**
	 * Renders the component.
	 */
	public render(): React.ReactNode {
		const isSidebarReadOnly = !!this.state.behaviourTreePlayInterval;
		const { themeMode, onToggleThemeMode } = this.props;
		const { activeSidebarTab, isSidebarCollapsed, sidebarWidth } = this.state;

		return (
			<div className="app-layout">
				<aside className={`sidebar ${isSidebarReadOnly ? "read-only" : ""} ${isSidebarCollapsed ? "collapsed" : ""}`} style={{ ["--sidebar-width" as any]: `${sidebarWidth}px` }}>
					<div className="sidebar-header">
						<img className="mistreevous-icon" src={mistreevousIcon} alt="Mistreevous" />
						<div>
							<Typography className="sidebar-header-title" variant="subtitle1">Mistreevous</Typography>
							<Typography className="sidebar-header-subtitle" variant="caption" component="div">Behaviour tree visualiser</Typography>
						</div>
						<div className="sidebar-header-actions">
							<Tooltip title={themeMode === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
								<IconButton size="small" aria-label="Toggle theme" onClick={onToggleThemeMode}>
									{themeMode === "dark" ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
								</IconButton>
							</Tooltip>
							<Tooltip title="Mistreevous on GitHub">
								<IconButton size="small" aria-label="Mistreevous on GitHub" href="https://github.com/nikkorn/mistreevous" target="_blank" rel="noopener noreferrer">
									<GithubIcon fontSize="small" />
								</IconButton>
							</Tooltip>
							<Tooltip title="Hide sidebar">
								<IconButton size="small" aria-label="Hide sidebar" onClick={() => this.setState({ isSidebarCollapsed: true })}>
									<ViewSidebarOutlined fontSize="small" />
								</IconButton>
							</Tooltip>
						</div>
					</div>
					<Tabs
						className="sidebar-tabs"
						value={activeSidebarTab}
						variant="fullWidth"
						onChange={(_event, value: SidebarTab) => this.setState({ activeSidebarTab: value })}>
						<Tab label="Definition" value={SidebarTab.Definition} />
						<Tab label="Agent" value={SidebarTab.Board} />
					</Tabs>
					<div className="sidebar-tab-body">
						{activeSidebarTab === SidebarTab.Definition ? (
							<DefinitionTab 
								definition={this.state.definition} 
								definitionType={this.state.definitionType}
								onChange={this._onDefinitionChange} 
								errorMessage={this.state.behaviourTreeExceptionMessage}
								readOnly={isSidebarReadOnly}
								onExampleSelected={this._onExampleSelected}
								onConvertButtonPress={this._convertDefinitonToJson}
								themeMode={themeMode}
							/>
						) : (
							<AgentTab 
								value={this.state.agent} 
								onChange={this._onAgentChange}
								errorMessage={this.state.agentExceptionMessage}
								readOnly={isSidebarReadOnly}
								themeMode={themeMode}
							/>
						)}
					</div>
				</aside>
				{!isSidebarCollapsed && (
					<div
						className="sidebar-resizer"
						role="separator"
						aria-orientation="vertical"
						aria-label="Resize sidebar"
						onMouseDown={this._onSidebarResizeStart}
					/>
				)}
				<main className="main-area">
					<div className="main-area-canvas">
					<ErrorBoundary resetKey={this.state.definition}>
						<MainPanel
							layoutId={this.state.layoutId}
							elements={this.state.canvasElements}
							showPlayButton={!!this.state.behaviourTree && !this.state.behaviourTreePlayInterval}
							showReplayButton={!!this.state.behaviourTreePlayInterval}
							showStopButton={!!this.state.behaviourTreePlayInterval}
							onPlayButtonClick={() => this._onPlayButtonPressed()}
							onReplayButtonClick={() => this._onPlayButtonPressed()}
							onStopButtonClick={() => this._onStopButtonPressed()}
						/>
					</ErrorBoundary>
					{isSidebarCollapsed && (
						<Tooltip title="Show sidebar">
							<IconButton className="sidebar-expand-button" size="small" aria-label="Show sidebar" onClick={() => this.setState({ isSidebarCollapsed: false })}>
								<ViewSidebarOutlined fontSize="small" />
							</IconButton>
						</Tooltip>
					)}
					</div>
					{!!this.state.behaviourTree && (
						<TickLogPanel
							entries={this.state.tickLog}
							tickCount={this.state.tickCount}
							isOpen={this.state.isTickLogOpen}
							isRunning={!!this.state.behaviourTreePlayInterval}
							onToggleOpen={() => this.setState((state) => ({ isTickLogOpen: !state.isTickLogOpen }))}
							onClear={() => this.setState({ tickLog: [] })}
						/>
					)}
					<ToastContainer theme={themeMode} position="bottom-right" />
				</main>
			</div>
		);
	}

	/**
	 * Runs after the first render() lifecycle.
	 */
	public componentDidMount() {
		const currentUrl = new URL(window.location.href);
		const exampleParamValue = currentUrl.searchParams.get("example");

		if (exampleParamValue) {
			const example = Examples.find((item) => item.name === exampleParamValue);
			if (example) {
				this._onExampleSelected(example);
			}
		}
	}

	/**
	 * Starts a sidebar resize drag.
	 */
	private _onSidebarResizeStart = (event: React.MouseEvent): void => {
		event.preventDefault();

		document.body.classList.add("is-resizing-sidebar");

		const onMouseMove = (moveEvent: MouseEvent) => {
			// Keep at least some room for the canvas.
			const maxWidth = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - 320);

			this.setState({ sidebarWidth: Math.min(maxWidth, Math.max(MIN_SIDEBAR_WIDTH, moveEvent.clientX)) });
		};

		const onMouseUp = () => {
			document.body.classList.remove("is-resizing-sidebar");
			window.removeEventListener("mousemove", onMouseMove);
			window.removeEventListener("mouseup", onMouseUp);

			try {
				window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(this.state.sidebarWidth));
			} catch {
				// Not being able to remember the width isn't a problem worth reporting.
			}
		};

		window.addEventListener("mousemove", onMouseMove);
		window.addEventListener("mouseup", onMouseUp);
	};

	/**
	 * Runs before the component is unmounted.
	 */
	public componentWillUnmount() {
		// Make sure we don't leave a playback interval running against an unmounted component.
		if (this.state.behaviourTreePlayInterval) {
			clearInterval(this.state.behaviourTreePlayInterval);
		}
	}

	/**
	 * Handles a change of definition.
	 * @param definition The changed definition.
	 */
	private _onDefinitionChange(definition: string): void {
		this._applyDefinitionAndAgent(definition, this.state.agent);
	}

	/**
	 * Handles a change of agent class definition.
	 * @param agentClassDefinition The agent class definition.
	 */
	private _onAgentChange(agentClassDefinition: string): void {
		this._applyDefinitionAndAgent(this.state.definition, agentClassDefinition);
	}

	/**
	 * Handles an example being selected.
	 * @param example The selected example.
	 */
	private _onExampleSelected(example: Example): void {
		// Stop any playback that is in progress before we swap the tree out from under it.
		this._stopPlayback();

		this._applyDefinitionAndAgent(example.definition, example.board, { layoutId: example.name });
	}

	/**
	 * Converts the current definition, which we are assuming is valid MDSL, to JSON.
	 */
	private _convertDefinitonToJson(): void {
		try {
			const result = convertMDSLToJSON(this.state.definition);

			this._onDefinitionChange(JSON.stringify(result.length === 1 ? result[0] : result, null, 4));
		} catch (error) {
			toast.error(`${error}`);
		}
	}

	/**
	 * Validates the definition and agent together, and builds the tree and canvas elements from them in a single state update.
	 * Doing this in one place means that the definition, agent and tree can never be out of step with each other.
	 * @param definition The definition.
	 * @param agentClassDefinition The agent class definition.
	 * @param extraState Any additional state to set in the same update.
	 */
	private _applyDefinitionAndAgent(definition: string, agentClassDefinition: string, extraState: Partial<AppState> = {}): void {
		let agentExceptionMessage = "";
		let behaviourTree: BehaviourTree | null = null;
		let behaviourTreeExceptionMessage = "";
		let canvasElements: CanvasElements = { nodes: [], edges: [] };

		// Get the type of the definition, and the form of it that we will pass to mistreevous.
		const { definitionType, parsedDefinition } = this._parseDefinition(definition);

		try {
			// Let's try to validate our definition.
			const validationResult = validateDefinition(parsedDefinition);

			if (validationResult.succeeded) {
				// Create the behaviour tree! This will also tell us whether the agent could be created.
				behaviourTree = this._createTreeInstance(parsedDefinition, agentClassDefinition);

				// Create the canvas elements based on the built tree.
				canvasElements = this._createCanvasElements(behaviourTree.getTreeNodeDetails());
			} else {
				// The definition was not valid.
				behaviourTreeExceptionMessage = validationResult.errorMessage!;
			}
		} catch (error) {
			// We failed to validate the definition or build the tree instance.
			behaviourTree = null;
			canvasElements = { nodes: [], edges: [] };
			behaviourTreeExceptionMessage = `${error}`;
		}

		// Check whether the agent is valid in its own right, so that we can report any problem with it separately.
		try {
			this._createAgentInstance(agentClassDefinition);
		} catch (error) {
			agentExceptionMessage = `${(error as any)?.message ?? error}`;
		}

		// If the agent is broken then the tree can't have been built from it, so don't report a tree error as well.
		if (agentExceptionMessage) {
			behaviourTreeExceptionMessage = "";
		}

		this.setState({
			...extraState,
			definition,
			definitionType,
			agent: agentClassDefinition,
			agentExceptionMessage,
			behaviourTreeExceptionMessage,
			canvasElements,
			behaviourTree,
			tickLog: [],
			tickCount: 0
		} as AppState);

		this._tickCount = 0;
		this._lastNodeSnapshots = new Map();
	}

	/**
	 * Creates the behaviour tree instance.
	 * @param definition The definition, as an MDSL string or a parsed JSON definition.
	 * @param agentClassDefinition The agent class definition.
	 * @returns The behaviour tree instance.
	 */
	private _createTreeInstance(definition: any, agentClassDefinition: string): BehaviourTree {
		// Create the agent object.
		const agent = this._createAgentInstance(agentClassDefinition);

		const options: BehaviourTreeOptions = {
			// We are calling step() every 100ms in this class so a delta of 0.1 should match what we expect.
			getDeltaTime: () => 0.1
		};

		return new BehaviourTree(definition, agent, options);
	}

	/**
	 * Creates an instance of an agent based on the class definition provided.
	 * Note that this executes the code that the user has written in the agent editor, which is the purpose of this tool.
	 * Only ever run code that the user has typed in or that ships with the app as an example.
	 * @param agentClassDefinition The agent class definition.
	 * @returns An instance of an agent based on the class definition provided.
	 */
	private _createAgentInstance(agentClassDefinition: string): any {
		// eslint-disable-next-line no-new-func
		const agentClassCreator = new Function("BehaviourTree", "State", "getStringValue", "getNumberValue", "getBooleanValue", "showErrorToast", "showInfoToast", `return ${agentClassDefinition};`);

		const getStringValue = (message: string) => window.prompt(message);
		const getNumberValue = (message: string) => parseFloat(window.prompt(message) as string);
		const getBooleanValue = (message: string) => window.confirm(`${message}. (Ok=true Cancel=false)`);
		const showErrorToast = (message: string) => toast.error(message);
		const showInfoToast = (message: string) => toast.info(message);

		const agentClass = agentClassCreator(BehaviourTree, State, getStringValue, getNumberValue, getBooleanValue, showErrorToast, showInfoToast);

		return new agentClass();
	}

	/**
	 * Parse the nodes and connectors.
	 * @param rootNodeDetails The root node details.
	 * @returns The parsed nodes and connectors.
	 */
	private _createCanvasElements(rootNodeDetails: NodeDetails): CanvasElements {
		let result: CanvasElements = { nodes: [], edges: [] };

		const processNodeDetails = (node: NodeDetails, parentId?: string) => {
			result.nodes.push({
				id: node.id,
				caption: node.name,
				state: node.state,
				type: node.type,
				args: node.args ?? [],
				whileGuard: node.while,
				untilGuard: node.until,
				entryCallback: node.entry,
				stepCallback: node.step,
				exitCallback: node.exit,
				variant: "default"
			} as any);

			if (parentId) {
				let variant;
				
				switch (node.state) {
					case State.RUNNING:
						variant = "active";
						break;
	
					case State.SUCCEEDED:
						variant = "succeeded";
						break;
					
					case State.FAILED:
						variant = "failed";
						break;
	
					default:
						variant = "default";
				}

				result.edges.push({
					id: `${parentId}_${node.id}`,
					from: parentId,
					to: node.id,
					variant
				});
			}

			(node.children ?? []).forEach((child) => processNodeDetails(child, node.id));
		};

		processNodeDetails(rootNodeDetails);

		return result;
	}

	private _onPlayButtonPressed(): void {
		const { behaviourTree } = this.state;

		// There is nothing to do if we have no behaviour tree instance.
		if (!behaviourTree) {
			return;
		}

		// Clear any existing interval before we reset the tree, so that no step can run against a half-reset tree.
		if (this.state.behaviourTreePlayInterval) {
			clearInterval(this.state.behaviourTreePlayInterval);
		}

		// Reset the tree.
		behaviourTree.reset();

		// Start a fresh log, using the reset tree as the baseline that the first tick is compared against.
		this._tickCount = 0;
		this._lastNodeSnapshots = snapshotNodes(behaviourTree.getTreeNodeDetails());

		/** Adds an entry to the log, dropping the oldest ones if there are too many. */
		const appendLogEntry = (entry: TickLogEntry) => this.setState((state) => ({
			tickLog: [...state.tickLog, entry].slice(-MAX_TICK_LOG_ENTRIES)
		}));

		// Create an interval to step the tree until it is finished.
		const playInterval = setInterval(() => {
			const tick = ++this._tickCount;

			// Step the behaviour tree, if anything goes wrong we will stop the tree playback.
			try {
				behaviourTree.step();
			} catch (exception: any) {
				clearInterval(playInterval);

				// Reset the tree, and show it in its reset state.
				behaviourTree.reset();

				this.setState({
					behaviourTreePlayInterval: null,
					tickCount: tick,
					canvasElements: this._createCanvasElements(behaviourTree.getTreeNodeDetails())
				});

				appendLogEntry({ tick, changes: [], error: `${exception}` });

				// Notify the user of the exception via a toast.
				toast.error(`${exception}`);

				return;
			}

			// If the tree root is in a finished state then stop the interval.
			const isFinished = !behaviourTree.isRunning();

			if (isFinished) {
				clearInterval(playInterval);
			}

			const treeNodeDetails = behaviourTree.getTreeNodeDetails();

			// Work out what this tick changed. Ticks that changed nothing (e.g. a long running action) aren't logged.
			const nodeSnapshots = snapshotNodes(treeNodeDetails);
			const changes = getTickChanges(this._lastNodeSnapshots, nodeSnapshots);

			this._lastNodeSnapshots = nodeSnapshots;

			if (changes.length > 0) {
				appendLogEntry({ tick, changes });
			}

			this.setState({
				behaviourTreePlayInterval: isFinished ? null : playInterval,
				tickCount: tick,
				canvasElements: this._createCanvasElements(treeNodeDetails)
			});
		}, 100);

		this.setState({
			behaviourTreePlayInterval: playInterval,
			tickLog: [],
			tickCount: 0
		});
	}

	private _onStopButtonPressed(): void {
		const { behaviourTree } = this.state;

		this._stopPlayback();

		behaviourTree?.reset();

		this.setState({
			canvasElements: behaviourTree ? this._createCanvasElements(behaviourTree.getTreeNodeDetails()) : { nodes: [], edges: [] }
		});
	}

	/**
	 * Stops any tree playback that is in progress.
	 */
	private _stopPlayback(): void {
		if (this.state.behaviourTreePlayInterval) {
			clearInterval(this.state.behaviourTreePlayInterval);
		}

		this.setState({ behaviourTreePlayInterval: null });
	}

	/**
	 * Works out the type of a definition, and the form of it that should be passed to mistreevous.
	 * Parsing happens once here so that callers don't have to repeat it.
	 * @param definition The definition.
	 * @returns The definition type and the parsed definition.
	 */
	private _parseDefinition(definition: string): { definitionType: DefinitionType, parsedDefinition: any } {
		if (!definition) {
			return { definitionType: DefinitionType.None, parsedDefinition: definition };
		}

		// Let's see if it's valid MDSL.
		try {
			// Try to convert our definition to JSON, assuming that it is MDSL.
			convertMDSLToJSON(definition);

			// It worked! We can assume that this definition is valid MDSL!
			return { definitionType: DefinitionType.MDSL, parsedDefinition: definition };
		} catch {
			// It wasn't MDSL.
		}

		// Let's see if it's valid JSON.
		try {
			return { definitionType: DefinitionType.JSON, parsedDefinition: JSON.parse(definition) };
		} catch {
			// It wasn't JSON.
		}

		// We don't know what this is, validation will report a suitable error.
		return { definitionType: DefinitionType.None, parsedDefinition: definition };
	}
}
