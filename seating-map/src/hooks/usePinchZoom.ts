import { useRef, useEffect, useState, useCallback } from 'react';

interface PinchZoomState {
  scale: number;
  translateX: number;
  translateY: number;
}

interface UsePinchZoomReturn {
  containerRef: React.RefObject<HTMLDivElement>;
  scale: number;
  translateX: number;
  translateY: number;
  resetZoom: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

export const usePinchZoom = (): UsePinchZoomReturn => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<PinchZoomState>({
    scale: 1,
    translateX: 0,
    translateY: 0,
  });

  // Touch handling variables
  const touchesRef = useRef<Touch[]>([]);
  const lastDistanceRef = useRef<number>(0);
  const lastCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef<boolean>(false);
  const lastPanPointRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const getDistance = (touch1: Touch, touch2: Touch): number => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const getCenter = (touch1: Touch, touch2: Touch): { x: number; y: number } => {
    return {
      x: (touch1.clientX + touch2.clientX) / 2,
      y: (touch1.clientY + touch2.clientY) / 2,
    };
  };

  // Constrain values within bounds
  const constrainScale = (scale: number): number => {
    return Math.max(0.5, Math.min(3, scale));
  };

  const constrainTranslate = (translate: number, scale: number, dimension: number): number => {
    const maxTranslate = (dimension * (scale - 1)) / 2;
    return Math.max(-maxTranslate, Math.min(maxTranslate, translate));
  };

  // Touch event handlers
  const handleTouchStart = useCallback((e: TouchEvent) => {
    e.preventDefault();
    touchesRef.current = Array.from(e.touches);

    if (e.touches.length === 1) {
      // Single touch - start panning
      isDraggingRef.current = true;
      lastPanPointRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    } else if (e.touches.length === 2) {
      // Two touches - start pinching
      isDraggingRef.current = false;
      const distance = getDistance(e.touches[0], e.touches[1]);
      const center = getCenter(e.touches[0], e.touches[1]);
      
      lastDistanceRef.current = distance;
      lastCenterRef.current = center;
    }
  }, []);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    e.preventDefault();
    
    if (e.touches.length === 1 && isDraggingRef.current) {
      // Single touch - panning
      const touch = e.touches[0];
      const deltaX = touch.clientX - lastPanPointRef.current.x;
      const deltaY = touch.clientY - lastPanPointRef.current.y;

      setState(prevState => {
        const container = containerRef.current;
        if (!container) return prevState;

        const newTranslateX = constrainTranslate(
          prevState.translateX + deltaX,
          prevState.scale,
          container.clientWidth
        );
        const newTranslateY = constrainTranslate(
          prevState.translateY + deltaY,
          prevState.scale,
          container.clientHeight
        );

        return {
          ...prevState,
          translateX: newTranslateX,
          translateY: newTranslateY,
        };
      });

      lastPanPointRef.current = { x: touch.clientX, y: touch.clientY };
    } else if (e.touches.length === 2) {
      // Two touches - pinching
      const distance = getDistance(e.touches[0], e.touches[1]);
      const center = getCenter(e.touches[0], e.touches[1]);
      
      if (lastDistanceRef.current > 0) {
        const scaleChange = distance / lastDistanceRef.current;
        
        setState(prevState => {
          const newScale = constrainScale(prevState.scale * scaleChange);
          
          // Adjust translation to zoom towards the center of the pinch
          const container = containerRef.current;
          if (!container) return { ...prevState, scale: newScale };

          const rect = container.getBoundingClientRect();
          const centerX = center.x - rect.left - rect.width / 2;
          const centerY = center.y - rect.top - rect.height / 2;
          
          const scaleDiff = newScale - prevState.scale;
          const newTranslateX = constrainTranslate(
            prevState.translateX - (centerX * scaleDiff) / prevState.scale,
            newScale,
            container.clientWidth
          );
          const newTranslateY = constrainTranslate(
            prevState.translateY - (centerY * scaleDiff) / prevState.scale,
            newScale,
            container.clientHeight
          );

          return {
            scale: newScale,
            translateX: newTranslateX,
            translateY: newTranslateY,
          };
        });
      }

      lastDistanceRef.current = distance;
      lastCenterRef.current = center;
    }
  }, []);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    touchesRef.current = Array.from(e.touches);
    
    if (e.touches.length === 0) {
      isDraggingRef.current = false;
      lastDistanceRef.current = 0;
    } else if (e.touches.length === 1) {
      // Switch from pinch to pan
      isDraggingRef.current = true;
      lastPanPointRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      lastDistanceRef.current = 0;
    }
  }, []);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      
      const scaleChange = e.deltaY > 0 ? 0.9 : 1.1;
      
      setState(prevState => {
        const newScale = constrainScale(prevState.scale * scaleChange);
        
        const container = containerRef.current;
        if (!container) return { ...prevState, scale: newScale };

        const rect = container.getBoundingClientRect();
        const centerX = e.clientX - rect.left - rect.width / 2;
        const centerY = e.clientY - rect.top - rect.height / 2;
        
        const scaleDiff = newScale - prevState.scale;
        const newTranslateX = constrainTranslate(
          prevState.translateX - (centerX * scaleDiff) / prevState.scale,
          newScale,
          container.clientWidth
        );
        const newTranslateY = constrainTranslate(
          prevState.translateY - (centerY * scaleDiff) / prevState.scale,
          newScale,
          container.clientHeight
        );

        return {
          scale: newScale,
          translateX: newTranslateX,
          translateY: newTranslateY,
        };
      });
    }
  }, []);

  // Control functions
  const resetZoom = useCallback(() => {
    setState({ scale: 1, translateX: 0, translateY: 0 });
  }, []);

  const zoomIn = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      scale: constrainScale(prevState.scale * 1.2),
    }));
  }, []);

  const zoomOut = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      scale: constrainScale(prevState.scale * 0.8),
    }));
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Touch events
    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: false });
    
    // Mouse wheel
    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('wheel', handleWheel);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, handleWheel]);

  return {
    containerRef,
    scale: state.scale,
    translateX: state.translateX,
    translateY: state.translateY,
    resetZoom,
    zoomIn,
    zoomOut,
  };
};
