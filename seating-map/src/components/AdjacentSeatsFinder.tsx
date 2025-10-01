import React, { useState } from 'react';
import { useAdjacentSeats } from '../hooks/useAdjacentSeats';
import { useToast } from '../contexts/ToastContext';
import './AdjacentSeatsFinder.css';

interface AdjacentSeatsFinderProps {
  venue: any;
  selectedSeatIds: string[];
  onHighlightSeats: (seatIds: Set<string>) => void;
  onClearHighlight: () => void;
}

const AdjacentSeatsFinder: React.FC<AdjacentSeatsFinderProps> = ({
  venue,
  selectedSeatIds,
  onHighlightSeats,
  onClearHighlight,
}) => {
  const { showToast } = useToast();
  const [seatCount, setSeatCount] = useState(2);
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const { findAdjacentSeats } = useAdjacentSeats(
    venue,
    selectedSeatIds
  );

  const handleSearch = () => {
    if (!venue) {
      showToast('Venue data not loaded', 'error');
      return;
    }

    if (seatCount < 2 || seatCount > 8) {
      showToast('Please select between 2 and 8 seats', 'error');
      return;
    }

    setIsSearching(true);
    
    // Simulate search delay for better UX
    setTimeout(() => {
      const adjacentGroups = findAdjacentSeats(seatCount);
      setResults(adjacentGroups);
      setIsSearching(false);

      if (adjacentGroups.length === 0) {
        showToast(`No ${seatCount} adjacent seats found`, 'warning');
      } else {
        showToast(`Found ${adjacentGroups.length} group(s) of ${seatCount} adjacent seats`, 'success');
      }
    }, 500);
  };

  const handleHighlightGroup = (group: any) => {
    const seatIds = new Set<string>(group.seats.map((seat: any) => seat.id as string));
    onHighlightSeats(seatIds);
  };

  const handleClearResults = () => {
    setResults([]);
    onClearHighlight();
  };

  return (
    <div className="adjacent-seats-finder">
      <div className="finder-header">
        <h3 className="finder-title">Find Adjacent Seats</h3>
        <p className="finder-description">
          Find groups of consecutive available seats
        </p>
      </div>

      <div className="finder-controls">
        <div className="seat-count-selector">
          <label htmlFor="seat-count">Number of seats:</label>
          <div className="count-input-group">
            <button
              type="button"
              className="count-button"
              onClick={() => setSeatCount(Math.max(2, seatCount - 1))}
              disabled={seatCount <= 2}
            >
              <i className="fas fa-minus"></i>
            </button>
            <input
              id="seat-count"
              type="number"
              min="2"
              max="8"
              value={seatCount}
              onChange={(e) => setSeatCount(Math.min(8, Math.max(2, parseInt(e.target.value) || 2)))}
              className="count-input"
            />
            <button
              type="button"
              className="count-button"
              onClick={() => setSeatCount(Math.min(8, seatCount + 1))}
              disabled={seatCount >= 8}
            >
              <i className="fas fa-plus"></i>
            </button>
          </div>
        </div>

        <div className="finder-actions">
          <button
            className="search-button"
            onClick={handleSearch}
            disabled={isSearching}
          >
            {isSearching ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                <span>Searching...</span>
              </>
            ) : (
              <>
                <i className="fas fa-search"></i>
                <span>Find Seats</span>
              </>
            )}
          </button>

          {results.length > 0 && (
            <button
              className="clear-button"
              onClick={handleClearResults}
            >
              <i className="fas fa-times"></i>
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <div className="search-results">
          <div className="results-header">
            <h4>Found {results.length} group(s)</h4>
            <span className="results-subtitle">Click to highlight on map</span>
          </div>
          
          <div className="results-list">
            {results.slice(0, 5).map((group, index) => (
              <div
                key={`${group.sectionId}-${group.rowIndex}-${index}`}
                className="result-item"
                onClick={() => handleHighlightGroup(group)}
              >
                <div className="result-info">
                  <div className="result-location">
                    <i className="fas fa-map-marker-alt"></i>
                    <span>{group.sectionLabel}, Row {group.rowIndex}</span>
                  </div>
                  <div className="result-seats">
                    <i className="fas fa-chair"></i>
                    <span>
                      Seats {group.seats[0].col}-{group.seats[group.seats.length - 1].col}
                    </span>
                  </div>
                </div>
                <div className="result-price">
                  <span className="price-total">${group.totalPrice}</span>
                  <span className="price-average">${group.averagePrice}/seat</span>
                </div>
              </div>
            ))}
            
            {results.length > 5 && (
              <div className="results-overflow">
                <span>+ {results.length - 5} more groups available</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdjacentSeatsFinder;
