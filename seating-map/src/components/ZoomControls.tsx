import React from 'react';
import './ZoomControls.css';

interface ZoomControlsProps {
  scale: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

const ZoomControls: React.FC<ZoomControlsProps> = ({
  scale,
  onZoomIn,
  onZoomOut,
  onReset,
}) => {
  const scalePercentage = Math.round(scale * 100);

  return (
    <div className="zoom-controls">
      <div className="zoom-info">
        <span className="zoom-percentage">{scalePercentage}%</span>
      </div>
      
      <div className="zoom-buttons">
        <button
          className="zoom-button"
          onClick={onZoomOut}
          disabled={scale <= 0.5}
          aria-label="Zoom out"
          title="Zoom out (Ctrl + Mouse wheel)"
        >
          <i className="fas fa-minus"></i>
        </button>
        
        <button
          className="zoom-button reset-button"
          onClick={onReset}
          aria-label="Reset zoom"
          title="Reset zoom to 100%"
        >
          <i className="fas fa-expand-arrows-alt"></i>
        </button>
        
        <button
          className="zoom-button"
          onClick={onZoomIn}
          disabled={scale >= 3}
          aria-label="Zoom in"
          title="Zoom in (Ctrl + Mouse wheel)"
        >
          <i className="fas fa-plus"></i>
        </button>
      </div>

      <div className="zoom-instructions">
        <div className="instruction-item">
          <i className="fas fa-mouse"></i>
          <span>Ctrl + Wheel to zoom</span>
        </div>
        <div className="instruction-item">
          <i className="fas fa-hand-paper"></i>
          <span>Pinch to zoom on mobile</span>
        </div>
        <div className="instruction-item">
          <i className="fas fa-arrows-alt"></i>
          <span>Drag to pan</span>
        </div>
      </div>
    </div>
  );
};

export default ZoomControls;
