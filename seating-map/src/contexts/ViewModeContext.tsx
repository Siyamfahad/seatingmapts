import React, { createContext, useContext, useState, ReactNode } from 'react';

export type ViewMode = 'normal' | 'heatmap' | 'dark';

interface ViewModeContextType {
  viewMode: ViewMode;
  isDarkMode: boolean;
  isHeatmapMode: boolean;
  toggleHeatmap: () => void;
  toggleDarkMode: () => void;
  setViewMode: (mode: ViewMode) => void;
}

const ViewModeContext = createContext<ViewModeContextType | undefined>(undefined);

export const useViewMode = () => {
  const context = useContext(ViewModeContext);
  if (!context) {
    throw new Error('useViewMode must be used within a ViewModeProvider');
  }
  return context;
};

interface ViewModeProviderProps {
  children: ReactNode;
}

export const ViewModeProvider: React.FC<ViewModeProviderProps> = ({ children }) => {
  const [viewMode, setViewMode] = useState<ViewMode>('normal');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem('dark-mode') === 'true';
    } catch {
      return false;
    }
  });

  const isHeatmapMode = viewMode === 'heatmap';

  const toggleHeatmap = () => {
    setViewMode(prev => prev === 'heatmap' ? 'normal' : 'heatmap');
  };

  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  // Apply/remove dark mode class whenever isDarkMode changes
  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark-mode');
    } else {
      document.documentElement.classList.remove('dark-mode');
    }
  }, [isDarkMode]);

  // Save dark mode preference
  React.useEffect(() => {
    localStorage.setItem('dark-mode', isDarkMode.toString());
  }, [isDarkMode]);

  return (
    <ViewModeContext.Provider value={{
      viewMode,
      isDarkMode,
      isHeatmapMode,
      toggleHeatmap,
      toggleDarkMode,
      setViewMode,
    }}>
      {children}
    </ViewModeContext.Provider>
  );
};
