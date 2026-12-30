import React, { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import './index.css';
import { App } from './App';
import { createAppTheme, getInitialThemeMode, saveThemeMode, ThemeMode } from './theme';

/**
 * The root component. It owns the theme mode so that both the MUI theme and the CSS variables stay in step.
 */
const Root: React.FunctionComponent = () => {
  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);

  const theme = useMemo(() => createAppTheme(themeMode), [themeMode]);

  // The CSS variables are keyed off an attribute on the document element.
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = themeMode;
    saveThemeMode(themeMode);
  }, [themeMode]);

  const toggleThemeMode = useCallback(() => setThemeMode((mode) => (mode === 'dark' ? 'light' : 'dark')), []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App themeMode={themeMode} onToggleThemeMode={toggleThemeMode} />
    </ThemeProvider>
  );
};

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
