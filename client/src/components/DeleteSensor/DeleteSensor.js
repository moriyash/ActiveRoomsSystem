import React from 'react';

const DeleteSensor = ({ 
  sensor, 
  onConfirm, 
  onCancel 
}) => {
  if (!sensor) return null;

  return (
    <div className="popup-overlay">
      <div className="popup-content delete-building">
        <h2>Delete Sensor</h2>
        <p>
          Are you sure you want to delete <strong>{sensor.name}</strong>?
        </p>

        <div className="delete-building__buttons">
          <button
            className="delete-building__button delete-building__button--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className="delete-building__button delete-building__button--delete"
            onClick={() => onConfirm(sensor)}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteSensor;