import React from 'react';
import { WifiOff } from 'lucide-react';
import useNetworkStatus from '../../hooks/useNetworkStatus';

export const NetworkBanner: React.FC = () => {
  const isOnline = useNetworkStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-0 inset-x-0 z-[999] animate-slide-down">
      <div className="mx-auto max-w-xl mt-4 px-4">
        <div className="flex items-center space-x-3 px-5 py-3 rounded-2xl border border-red-500/30 bg-black/80 backdrop-blur-md shadow-lg shadow-red-950/20 text-red-400">
          <div className="p-1.5 bg-red-500/10 rounded-xl border border-red-500/20 flex-shrink-0 animate-pulse">
            <WifiOff size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-bold text-white uppercase tracking-wider">
              Secure Link Offline
            </h5>
            <p className="text-[10px] text-text-secondary font-mono mt-0.5 select-none leading-normal">
              🔒 P2P CHANNEL DISCONNECTED - Queuing local operations. Verify network link nodes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NetworkBanner;
