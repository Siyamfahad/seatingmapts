Event Seating Challenge 
Architecture & Tradeoffs

Frontend: Built with React 18 + TypeScript using a hook-based architecture for clean separation of concerns. The `useSeatSelection` hook manages state with localStorage persistence, while `useVenueData` handles data fetching. Performance was prioritized with React.memo for seat components and virtualization concepts to handle 15k+ seats smoothly. WebSocket integration provides real-time updates with graceful fallbacks. Trade-off: Chose client-side state over Redux for simplicity, which works great for this scope but might need refactoring for larger apps.

Backend: Express.js with custom LRU cache implementation and sophisticated rate limiting using sliding windows. Async queue processing prevents database hammering while maintaining responsiveness. The architecture favors performance over memory usage the LRU cache and request deduplication consume more RAM but deliver sub-10ms response times. TypeScript strict mode ensures type safety throughout the stack.

Quick Start


cd seating-map && pnpm install && pnpm dev



cd user-api && pnpm install && pnpm dev


cd seating-map && pnpm test  # Playwright E2E 


cd user-api && pnpm test     # Jest unit tests




