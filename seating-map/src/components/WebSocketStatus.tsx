import React from 'react';
import './WebSocketStatus.css';

interface WebSocketStatusProps {
  isConnected: boolean;
  isSimulating: boolean;
  onStartSimulation: () => void;
  onStopSimulation: () => void;
}

const WebSocketStatus: React.FC<WebSocketStatusProps> = ({
  isConnected,
  isSimulating,
  onStartSimulation,
  onStopSimulation,
}) => {
  return (
    <div className="websocket-status">
      <div className="websocket-header">
        <h3 className="websocket-title">Live Updates Demo</h3>
        <div className={`connection-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
          <div className="connection-dot"></div>
          <span className="connection-text">
            {isConnected ? 'Server Connected' : 'Simulation Mode'}
          </span>
        </div>
      </div>

      <div className="websocket-description">
        <p>
          {isConnected 
            ? 'Connected to WebSocket server for real-time updates' 
            : '💡 Demo Feature: Client-side simulation (no backend WebSocket server needed)'
          }
        </p>
      </div>

      <div className="simulation-controls">
        <h4 className="simulation-title">Interactive Demo</h4>
        <p className="simulation-description">
          {isConnected 
            ? 'Control real-time seat updates from server'
            : 'Experience live seat changes with client-side simulation'
          }
        </p>
        
        <div className="simulation-buttons">
          {!isSimulating ? (
            <button
              className="simulation-button start-button"
              onClick={onStartSimulation}
            >
              <i className="fas fa-play"></i>
              <span>Start Simulation</span>
            </button>
          ) : (
            <button
              className="simulation-button stop-button"
              onClick={onStopSimulation}
            >
              <i className="fas fa-stop"></i>
              <span>Stop Simulation</span>
            </button>
          )}
        </div>

        {isSimulating && (
          <div className="simulation-status">
            <div className="simulation-indicator">
              <div className="pulse-dot"></div>
              <span>Simulating updates every 5 seconds</span>
            </div>
          </div>
        )}
      </div>

      <div className="websocket-info">
        <div className="info-item">
          <i className="fas fa-info-circle"></i>
          <span>Updates appear as toast notifications</span>
        </div>
        <div className="info-item">
          <i className="fas fa-sync-alt"></i>
          <span>Seat colors update automatically</span>
        </div>
      </div>
    </div>
  );
};

export default WebSocketStatus;
