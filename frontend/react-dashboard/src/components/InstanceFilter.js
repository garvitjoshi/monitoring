import React from 'react';
import { FiServer, FiGlobe } from 'react-icons/fi';

const InstanceFilter = ({ 
  availableInstances, 
  selectedInstance, 
  onInstanceChange, 
  isLevel3Monitoring,
  totalInstances 
}) => {
  if (!isLevel3Monitoring) {
    return null;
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
      </div>
    </div>
  );
};

export default InstanceFilter; 