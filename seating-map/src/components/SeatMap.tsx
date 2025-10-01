import React, { useState, useCallback } from 'react';
import { Venue, Seat } from '../types/venue';
import { useSeatSelection } from '../hooks/useSeatSelection';
import { useViewMode } from '../contexts/ViewModeContext';
import { usePinchZoom } from '../hooks/usePinchZoom';
import { useWebSocket } from '../hooks/useWebSocket';
import SeatComponent from './Seat';
import SeatDetails from './SeatDetails';
import SelectionSummary from './SelectionSummary';
import ViewModeToolbar from './ViewModeToolbar';
import AdjacentSeatsFinder from './AdjacentSeatsFinder';
import ZoomControls from './ZoomControls';
import WebSocketStatus from './WebSocketStatus';
import './SeatMap.css';
import '../styles/darkMode.css';

interface SeatMapProps {
  venue: Venue;
}

const SeatMap: React.FC<SeatMapProps> = ({ venue }) => {
  const {
    isSeatSelected,
    canSelectSeat,
    toggleSeat,
    clearSelection,
    getSelectionSummary,
  } = useSeatSelection();

  const { isHeatmapMode } = useViewMode();
  const { containerRef, scale, translateX, translateY, resetZoom, zoomIn, zoomOut } = usePinchZoom();
  
  const { isConnected, startSimulation, stopSimulation, isSimulating } = useWebSocket();
  
  const selectionSummary = getSelectionSummary();
  const selectedSeatIds = selectionSummary.seats.map(seat => seat.id);

  const [focusedSeat, setFocusedSeat] = useState<{
    seat: Seat;
    sectionId: string;
    sectionLabel: string;
    rowIndex: number;
  } | null>(null);

  const [highlightedSeats, setHighlightedSeats] = useState<Set<string>>(new Set());

  const handleSeatClick = (
    seat: Seat,
    sectionId: string,
    sectionLabel: string,
    rowIndex: number
  ) => {
    toggleSeat(seat, sectionId, sectionLabel, rowIndex);
    setFocusedSeat({ seat, sectionId, sectionLabel, rowIndex });
  };

  const handleSeatFocus = (
    seat: Seat,
    sectionId: string,
    sectionLabel: string,
    rowIndex: number
  ) => {
    setFocusedSeat({ seat, sectionId, sectionLabel, rowIndex });
  };

  const handleHighlightSeats = useCallback((seatIds: Set<string>) => {
    setHighlightedSeats(seatIds);
  }, []);

  const handleClearHighlight = useCallback(() => {
    setHighlightedSeats(new Set());
  }, []);

  const getSeatClassName = useCallback((seat: Seat) => {
    const classes = [];
    
    if (isHeatmapMode) {
      classes.push('seat--heatmap', `seat--tier-${seat.priceTier}`);
    }
    
    if (highlightedSeats.has(seat.id)) {
      classes.push('seat--highlighted');
    }
    
    return classes.join(' ');
  }, [isHeatmapMode, highlightedSeats]);

  return (
    <div className="seat-map">
      <header className="seat-map__header">
        <h1 className="seat-map__title">{venue.name}</h1>
        <p className="seat-map__subtitle">Select up to 8 seats</p>
      </header>

      <div className="seat-map__content">
        <div 
          className="seat-map__venue"
          ref={containerRef}
        >
          <div className="venue-stage">
            <div className="venue-stage__indicator">🎭 STAGE 🎭</div>
          </div>
          
          <svg
            className="seat-map__svg"
            viewBox={`0 0 ${venue.map.width} ${venue.map.height}`}
            preserveAspectRatio="xMidYMid meet"
            style={{
              transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
              transformOrigin: 'center center',
            }}
          >
            {venue.sections.map((section) =>
              section.rows.map((row) =>
                row.seats.map((seat) => (
                  <SeatComponent
                    key={seat.id}
                    seat={seat}
                    sectionId={section.id}
                    sectionLabel={section.label}
                    rowIndex={row.index}
                    isSelected={isSeatSelected(seat.id)}
                    canSelect={canSelectSeat(seat)}
                    onClick={handleSeatClick}
                    onFocus={handleSeatFocus}
                    className={getSeatClassName(seat)}
                  />
                ))
              )
            )}
          </svg>
        </div>

        <aside className="seat-map__sidebar">
          <ViewModeToolbar />

          <WebSocketStatus
            isConnected={isConnected}
            isSimulating={isSimulating}
            onStartSimulation={startSimulation}
            onStopSimulation={stopSimulation}
          />

          <AdjacentSeatsFinder
            venue={venue}
            selectedSeatIds={selectedSeatIds}
            onHighlightSeats={handleHighlightSeats}
            onClearHighlight={handleClearHighlight}
          />

          <div className="seat-legend">
            <h3 className="seat-legend__title">Seat Legend</h3>
            <div className="seat-legend__items">
              <div className="seat-legend__item">
                <i className="fas fa-chair seat-legend__icon seat-legend__icon--available"></i>
                <span className="seat-legend__label">Available</span>
                <span className="seat-legend__status">Click to select</span>
              </div>
              <div className="seat-legend__item">
                <i className="fas fa-check-circle seat-legend__icon seat-legend__icon--selected"></i>
                <span className="seat-legend__label">Selected</span>
                <span className="seat-legend__status">Click to deselect</span>
              </div>
              <div className="seat-legend__item">
                <i className="fas fa-lock seat-legend__icon seat-legend__icon--reserved"></i>
                <span className="seat-legend__label">Reserved</span>
                <span className="seat-legend__status">Not available</span>
              </div>
              <div className="seat-legend__item">
                <i className="fas fa-times-circle seat-legend__icon seat-legend__icon--sold"></i>
                <span className="seat-legend__label">Sold</span>
                <span className="seat-legend__status">Not available</span>
              </div>
              <div className="seat-legend__item">
                <i className="fas fa-clock seat-legend__icon seat-legend__icon--held"></i>
                <span className="seat-legend__label">On Hold</span>
                <span className="seat-legend__status">Not available</span>
              </div>
            </div>
          </div>

          {focusedSeat && (
            <SeatDetails
              seat={focusedSeat.seat}
              sectionId={focusedSeat.sectionId}
              sectionLabel={focusedSeat.sectionLabel}
              rowIndex={focusedSeat.rowIndex}
              isSelected={isSeatSelected(focusedSeat.seat.id)}
            />
          )}

          <SelectionSummary
            summary={getSelectionSummary()}
            onClearSelection={clearSelection}
          />
        </aside>
      </div>

      {/* Zoom Controls */}
      <ZoomControls
        scale={scale}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onReset={resetZoom}
      />
    </div>
  );
};

export default SeatMap;
