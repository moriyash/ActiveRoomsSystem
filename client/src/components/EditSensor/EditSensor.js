import React, { useState, useEffect, useCallback } from 'react';
import ApiService from '../../services/ApiService';
import './EditSensor.css';

const EditSensor = ({
  sensorId = null,
  floorId = null,
  floorImage = null,
  initialPosition = null,
  onSave = () => {},
  onCancel = () => {},
  className = ''
}) => {
  const [sensorName, setSensorName] = useState('');
  const [status, setStatus] = useState('inactive');
  const [maxCapacity, setMaxCapacity] = useState(30);
  const [currentCount, setCurrentCount] = useState(0);
  const [position, setPosition] = useState(initialPosition || { x: 50, y: 50 });
  const [isPlacementMode, setIsPlacementMode] = useState(!sensorId && !initialPosition);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (sensorId) {
      loadSensorData();
    }
  }, [sensorId]);

  const loadSensorData = async () => {
    setIsLoading(true);
    try {
      const sensor = await ApiService.getSensorById(sensorId);
      setSensorName(sensor.name || '');
      setStatus(sensor.status || 'inactive');
      
      if (sensor.coordinates) {
        const coords = typeof sensor.coordinates === 'string' 
          ? JSON.parse(sensor.coordinates) 
          : sensor.coordinates;
        
        setPosition({
          x: coords.x || 50,
          y: coords.y || 50
        });
        setMaxCapacity(coords.maxCapacity || 30);
        setCurrentCount(coords.count || 0);
      }
    } catch (error) {
      console.error('Failed to load sensor data:', error);
      alert('Failed to load sensor details');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!sensorName.trim()) {
      newErrors.sensorName = 'Sensor name is required';
    }
    
    if (maxCapacity < 1) {
      newErrors.maxCapacity = 'Max capacity must be at least 1';
    }
    
    if (currentCount < 0) {
      newErrors.currentCount = 'Current count cannot be negative';
    }
    
    if (currentCount > maxCapacity) {
      newErrors.currentCount = 'Current count cannot exceed max capacity';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBlur = useCallback((fieldName) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
    validateForm();
  }, [sensorName, maxCapacity, currentCount]);

  const handleMapClick = (e) => {
    if (!isPlacementMode) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    
    setPosition({ x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(95, y)) });
  };

  const confirmPlacement = () => {
    setIsPlacementMode(false);
  };

  const repositionSensor = () => {
    setIsPlacementMode(true);
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const sensorData = {
      area_id: floorId,
      name: sensorName.trim(),
      status: status,
      coordinates: {
        x: position.x,
        y: position.y,
        maxCapacity: parseInt(maxCapacity),
        count: parseInt(currentCount)
      }
    };

    try {
      if (sensorId) {
        await ApiService.updateSensor(sensorId, sensorData);
        alert('Sensor updated successfully!');
      } else {
        await ApiService.createSensor(sensorData);
        alert('Sensor created successfully!');
      }
      
      onSave(sensorData);
      onCancel();
    } catch (error) {
      console.error('Failed to save sensor:', error);
      alert('Failed to save sensor. Please try again.');
    }
  };

  if (isLoading) {
    return (
      <div className="edit-sensor-overlay">
        <div className="edit-sensor">
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <p>Loading sensor details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="edit-sensor-overlay">
      <div className={`edit-sensor ${className}`.trim()}>
        <h2 className="edit-sensor__title">
          {sensorId ? 'Edit Sensor' : 'Add New Sensor'}
        </h2>
        
        <div className="edit-sensor__container">
          {/* Sensor Details Form */}
          <div className="edit-sensor__form">
            <div className="edit-sensor__field">
              <label htmlFor="sensorName" className="edit-sensor__label">
                Sensor Name *
              </label>
              <input
                id="sensorName"
                type="text"
                value={sensorName}
                onChange={(e) => setSensorName(e.target.value)}
                onBlur={() => handleBlur('sensorName')}
                className={`edit-sensor__input ${
                  touched.sensorName && errors.sensorName ? 'edit-sensor__input--error' : ''
                }`}
                placeholder="Enter sensor name"
                maxLength={100}
              />
              {touched.sensorName && errors.sensorName && (
                <span className="edit-sensor__error">{errors.sensorName}</span>
              )}
            </div>

            <div className="edit-sensor__field">
              <label htmlFor="status" className="edit-sensor__label">
                Status *
              </label>
              <select
                id="status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="edit-sensor__input"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="error">Error</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>

            <div className="edit-sensor__field-row">
              <div className="edit-sensor__field">
                <label htmlFor="maxCapacity" className="edit-sensor__label">
                  Max Capacity *
                </label>
                <input
                  id="maxCapacity"
                  type="number"
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(parseInt(e.target.value) || 0)}
                  onBlur={() => handleBlur('maxCapacity')}
                  className={`edit-sensor__input ${
                    touched.maxCapacity && errors.maxCapacity ? 'edit-sensor__input--error' : ''
                  }`}
                  min="1"
                  max="999"
                />
                {touched.maxCapacity && errors.maxCapacity && (
                  <span className="edit-sensor__error">{errors.maxCapacity}</span>
                )}
              </div>

              <div className="edit-sensor__field">
                <label htmlFor="currentCount" className="edit-sensor__label">
                  Current Count
                </label>
                <input
                  id="currentCount"
                  type="number"
                  value={currentCount}
                  onChange={(e) => setCurrentCount(parseInt(e.target.value) || 0)}
                  onBlur={() => handleBlur('currentCount')}
                  className={`edit-sensor__input ${
                    touched.currentCount && errors.currentCount ? 'edit-sensor__input--error' : ''
                  }`}
                  min="0"
                  max={maxCapacity}
                />
                {touched.currentCount && errors.currentCount && (
                  <span className="edit-sensor__error">{errors.currentCount}</span>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Map Placement */}
          <div className="edit-sensor__map-section">
            <h3 className="edit-sensor__map-title">
              {isPlacementMode ? 'Click on map to place sensor' : 'Sensor Position'}
            </h3>
            
            <div className="edit-sensor__map-container">
              {floorImage ? (
                <div 
                  className={`edit-sensor__map ${isPlacementMode ? 'placement-mode' : ''}`}
                  onClick={handleMapClick}
                >
                  <img 
                    src={floorImage ? `http://localhost:3001/api/areas${floorImage}` : ''} 
                    alt="Floor map" 
                    className="edit-sensor__map-image"
                    draggable={false}
/>
                  
                  {/* Sensor Position Indicator */}
                  <div 
                    className={`sensor-position-indicator ${isPlacementMode ? 'placement' : 'placed'}`}
                    style={{
                      left: `${position.x}%`,
                      top: `${position.y}%`,
                    }}
                  >
                    <div className="sensor-icon">↑</div>
                    {!isPlacementMode && (
                      <div className="sensor-info">
                        <span>{sensorName || 'New Sensor'}</span>
                      </div>
                    )}
                  </div>

                  {isPlacementMode && (
                    <div className="placement-overlay">
                      <p>Click anywhere on the map to position the sensor</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="edit-sensor__map-placeholder">
                  <p>No floor image available</p>
                </div>
              )}
            </div>

            <div className="edit-sensor__map-actions">
              {isPlacementMode ? (
                <button
                  type="button"
                  onClick={confirmPlacement}
                  className="edit-sensor__button edit-sensor__button--confirm"
                  disabled={!position.x || !position.y}
                >
                  Confirm Position
                </button>
              ) : (
                <button
                  type="button"
                  onClick={repositionSensor}
                  className="edit-sensor__button edit-sensor__button--reposition"
                >
                  Change Position
                </button>
              )}
            </div>

            <div className="position-info">
              <small>Position: {position.x.toFixed(1)}%, {position.y.toFixed(1)}%</small>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="edit-sensor__buttons">
            <button
              type="button"
              onClick={onCancel}
              className="edit-sensor__button edit-sensor__button--cancel"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isPlacementMode || Object.keys(errors).length > 0}
              className="edit-sensor__button edit-sensor__button--save"
            >
              {sensorId ? 'Update Sensor' : 'Create Sensor'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditSensor;