import React from 'react';
import { useViewMode } from '../contexts/ViewModeContext';
import './ViewModeToolbar.css';

const ViewModeToolbar: React.FC = () => {
  const { isHeatmapMode, isDarkMode, toggleHeatmap, toggleDarkMode } = useViewMode();

  return (
    <div className="view-mode-toolbar">
      <div className="toolbar-section">
        <h3 className="toolbar-title">View Options</h3>
        <div className="toolbar-controls">
          <button
            className={`toolbar-button ${isHeatmapMode ? 'active' : ''}`}
            onClick={toggleHeatmap}
            aria-label={isHeatmapMode ? 'Disable heat map' : 'Enable heat map'}
          >
            <i className="fas fa-fire"></i>
            <span>Heat Map</span>
          </button>
          
          <button
            className={`toolbar-button ${isDarkMode ? 'active' : ''}`}
            onClick={toggleDarkMode}
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <i className={isDarkMode ? 'fas fa-sun' : 'fas fa-moon'}></i>
            <span>{isDarkMode ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      {isHeatmapMode && (
        <div className="heatmap-legend">
          <h4 className="legend-title">Price Tiers</h4>
          <div className="legend-items">
            <div className="legend-item">
              <div className="legend-color tier-1"></div>
              <span>Tier 1 - $75</span>
            </div>
            <div className="legend-item">
              <div className="legend-color tier-2"></div>
              <span>Tier 2 - $125</span>
            </div>
            <div className="legend-item">
              <div className="legend-color tier-3"></div>
              <span>Tier 3 - $200</span>
            </div>
            <div className="legend-item">
              <div className="legend-color tier-4"></div>
              <span>Tier 4 - $350</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewModeToolbar;
