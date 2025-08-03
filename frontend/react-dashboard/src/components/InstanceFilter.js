import React from 'react';
import { FiServer, FiGlobe, FiWifi } from 'react-icons/fi';

const InstanceFilter = ({ 
  availableInstances, 
  selectedInstance, 
  onInstanceChange, 
  isLevel3Monitoring,
  totalInstances,
  currentInstance = null,
  isCompact = false
}) => {
  if (!isLevel3Monitoring) {
    return null;
  }

  // Find the current/latest instance
  const latestInstance = availableInstances.length > 0 ? availableInstances[0] : null;
  const isCurrentInstanceLive = currentInstance && latestInstance && currentInstance.id === latestInstance.id;

  if (isCompact) {
    // Compact version for header
    return (
      <div className="instance-filter-compact">
        <div className="instance-selector-compact">
          <select 
            value={selectedInstance} 
            onChange={(e) => onInstanceChange(e.target.value)}
            className="instance-select-compact"
          >
            <option value="all">
              🌐 All ({totalInstances})
            </option>
            {availableInstances.map((instance) => (
              <option key={instance.id} value={instance.id}>
                {instance.name}
              </option>
            ))}
          </select>
          
          {/* Live indicator for current instance */}
          {latestInstance && (
            <div className="live-indicator">
              <div className={`live-dot ${isCurrentInstanceLive ? 'live' : 'offline'}`}></div>
              <span className="live-text">
                {isCurrentInstanceLive ? 'LIVE' : 'OFFLINE'}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="instance-filter">
      <div className="instance-filter-header">
        <FiServer className="instance-icon" />
        <span className="instance-title">Instance Filter</span>
        <span className="instance-count">({totalInstances} instances)</span>
      </div>
      
      <div className="instance-selector">
        <select 
          value={selectedInstance} 
          onChange={(e) => onInstanceChange(e.target.value)}
          className="instance-select"
        >
          <option value="all">
            <FiGlobe /> All Instances ({totalInstances})
          </option>
          {availableInstances.map((instance) => (
            <option key={instance.id} value={instance.id}>
              {instance.name} ({instance.projectName})
            </option>
          ))}
        </select>
        
        <div className="instance-info">
          {selectedInstance === 'all' ? (
            <div className="instance-status all">
              <FiGlobe />
              <span>Showing logs from all instances</span>
            </div>
          ) : (
            <div className="instance-status specific">
              <FiServer />
              <span>Filtered to specific instance</span>
            </div>
          )}
        </div>

        {/* Live indicator for current instance */}
        {latestInstance && (
          <div className="live-indicator-full">
            <div className={`live-dot ${isCurrentInstanceLive ? 'live' : 'offline'}`}></div>
            <span className="live-text">
              {isCurrentInstanceLive ? 'LIVE' : 'OFFLINE'}
            </span>
            <span className="current-instance">
              Current: {latestInstance.name}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstanceFilter; 