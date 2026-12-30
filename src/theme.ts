import { createTheme, Theme } from '@mui/material/styles';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'mistreevous-visualiser-theme';

const FONT_FAMILY = '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

/**
 * Gets the theme mode to start with: the user's saved choice, otherwise the system preference.
 */
export function getInitialThemeMode(): ThemeMode {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);

        if (saved === 'light' || saved === 'dark') {
            return saved;
        }
    } catch {
        // Storage can be unavailable (e.g. blocked by the browser), in which case we just use the system preference.
    }

    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Saves the theme mode choice.
 */
export function saveThemeMode(mode: ThemeMode): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
        // Not being able to remember the choice isn't a problem worth reporting.
    }
}

/**
 * Creates the MUI theme for a theme mode. The colours here match the CSS variables defined in index.css.
 */
export function createAppTheme(mode: ThemeMode): Theme {
    const isDark = mode === 'dark';

    return createTheme({
        palette: {
            mode,
            primary: { main: '#3b82f6' },
            background: {
                default: isDark ? '#131416' : '#f4f5f7',
                paper: isDark ? '#1d1f21' : '#ffffff'
            },
            divider: isDark ? '#2c2f36' : '#e3e6ec'
        },
        shape: { borderRadius: 8 },
        typography: {
            fontFamily: FONT_FAMILY,
            button: { textTransform: 'none', fontWeight: 600 }
        },
        components: {
            MuiTab: {
                styleOverrides: {
                    root: { textTransform: 'none', fontWeight: 600, minHeight: 40 }
                }
            },
            MuiTabs: {
                styleOverrides: {
                    root: { minHeight: 40 }
                }
            },
            MuiButton: {
                defaultProps: { disableElevation: true }
            },
            MuiTooltip: {
                defaultProps: { arrow: true }
            }
        }
    });
}
