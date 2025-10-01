import React from 'react';
import { useVenueData } from './hooks/useVenueData';
import SeatMap from './components/SeatMap';
import { ToastProvider } from './contexts/ToastContext';
import { ViewModeProvider } from './contexts/ViewModeContext';
import { ToastContainer } from './components/Toast';
import './App.css';

const App: React.FC = () => {
  const { venue, loading, error } = useVenueData();

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Loading venue data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-error">
        <h2>Error Loading Venue</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="app-error">
        <h2>No Venue Data</h2>
        <p>Unable to load venue information.</p>
      </div>
    );
  }

  return (
    <ViewModeProvider>
      <ToastProvider>
        <div className="app">
          <SeatMap venue={venue} />
          <ToastContainer />
        </div>
      </ToastProvider>
    </ViewModeProvider>
  );
};

export default App;
