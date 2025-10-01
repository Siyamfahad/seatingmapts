import React from 'react';
import { SelectionSummary as SelectionSummaryType } from '../types/venue';

interface SelectionSummaryProps {
  summary: SelectionSummaryType;
  onClearSelection: () => void;
}

const SelectionSummary: React.FC<SelectionSummaryProps> = ({
  summary,
  onClearSelection,
}) => {
  const { seats, totalSeats, subtotal } = summary;

  if (totalSeats === 0) {
    return (
      <div className="selection-summary">
        <h3 className="selection-summary__title">Selection Summary</h3>
        <p className="selection-summary__empty">No seats selected</p>
      </div>
    );
  }

  return (
    <div className="selection-summary">
      <div className="selection-summary__header">
        <h3 className="selection-summary__title">
          Selection Summary ({totalSeats}/8)
        </h3>
        <button
          className="selection-summary__clear"
          onClick={onClearSelection}
          aria-label="Clear all selected seats"
        >
          Clear All
        </button>
      </div>

      <div className="selection-summary__seats">
        {seats.map((seat) => (
          <div key={seat.id} className="selection-summary__seat">
            <div className="selection-summary__seat-info">
              <span className="selection-summary__seat-location">
                {seat.sectionLabel} - Row {seat.rowIndex}, Seat {seat.col}
              </span>
              <span className="selection-summary__seat-price">
                ${seat.price}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="selection-summary__total">
        <div className="selection-summary__total-row">
          <span className="selection-summary__total-label">Subtotal</span>
          <span className="selection-summary__total-amount">${subtotal}</span>
        </div>
      </div>

      <button className="selection-summary__checkout">
        Continue to Checkout
      </button>
    </div>
  );
};

export default React.memo(SelectionSummary);
