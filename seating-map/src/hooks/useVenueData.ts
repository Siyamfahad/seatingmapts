import { useState, useEffect } from 'react';
import { Venue } from '../types/venue';

export const useVenueData = () => {
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadVenueData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/venue.json');
        
        if (!response.ok) {
          throw new Error(`Failed to load venue data: ${response.status}`);
        }
        
        const data: Venue = await response.json();
        setVenue(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load venue data');
        setVenue(null);
      } finally {
        setLoading(false);
      }
    };

    loadVenueData();
  }, []);

  return { venue, loading, error };
};
