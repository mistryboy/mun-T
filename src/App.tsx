import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes';
import { usePresence } from './hooks/usePresence';
import NetworkBanner from './components/ui/NetworkBanner';

function App() {
  // Activate automatic presence heartbeat and connection state updates
  usePresence();

  return (
    <BrowserRouter>
      <NetworkBanner />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
