import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext'; // Import useAuth
import ApiService from '../../services/ApiService';
import './CampusMapView.css';
import EditArea from '../EditArea/EditArea';
import DeleteArea from '../DeleteArea/DeleteArea';
import EditSensor from '../EditSensor/EditSensor';
import DeleteSensor from '../DeleteSensor/DeleteSensor';
import ImageWithFallback from '../ImageWithFallback/ImageWithFallback';

const CampusMapView = () => {
  // Get user info from AuthContext
  const { user, isAuthenticated, logout } = useAuth();
  
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [sensorsStatus, setSensorsStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showEditArea, setShowEditArea] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [areaToDelete, setAreaToDelete] = useState(null);
  const [parentId, setParentId] = useState(null);
  const [areaId, setAreaId] = useState(null);

  const [showEditSensor, setShowEditSensor] = useState(false);
  const [isDeleteSensorOpen, setIsDeleteSensorOpen] = useState(false);
  const [sensorToDelete, setSensorToDelete] = useState(null);
  const [sensorToEdit, setSensorToEdit] = useState(null);

  const navigate = useNavigate();

  // Check if user is admin
  const isAdmin = user?.user_type === 'admin';
  const isMaintainer = user?.user_type === 'maintainer';
  const isRegularUser = user?.user_type === 'user';

  const menuItems = [
    {
      title: 'Help',
      action: () => navigate('help')
    },
    {
      title: 'Staff',
      action: () => navigate('/staff')
    },
    {
      title: 'Contact',
      action: () => navigate('/contact')
    },
    {
      title: 'Settings',
      action: () => navigate('/settings')
    },
    // Only show Admin menu for admin users
    ...(isAdmin ? [{
      title: 'Admin',
      action: () => navigate('/adminpanel')
    }] : []),
    {
      title: 'Home',
      action: () => navigate('/')
    },
  ];

  useEffect(() => {
    loadCampusData();
  }, []);

  const loadCampusData = async (keepSelection = false) => {
    try {
      setLoading(true);
      setError(null);
      
      const buildingsData = await ApiService.getAllBuildings();
      console.log('Buildings data received:', buildingsData);
      
      if (buildingsData && buildingsData.length > 0) {
        setBuildings(buildingsData);
        
        if (keepSelection && selectedBuilding && selectedFloor) {
          const updatedBuilding = buildingsData.find(b => b.id === selectedBuilding.id);
          if (updatedBuilding) {
            setSelectedBuilding(updatedBuilding);
            const updatedFloor = updatedBuilding.floors?.find(f => f.id === selectedFloor.id);
            if (updatedFloor) {
              setSelectedFloor(updatedFloor);
            }
          }
        }
        
        setError(null);
      } else {
        setError(null);
        setBuildings([]);
      }
    } catch (err) {
      console.error('Error loading campus data:', err);
      if (err.message.includes('fetch') || err.message.includes('network') || err.message.includes('Failed to')) {
        setError('Server error');
      } else {
        console.warn('Non-critical error loading campus data:', err);
        setBuildings([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBuildingClick = (building) => {
    setSelectedBuilding(building);
    if (building.floors && building.floors.length > 0) {
      setSelectedFloor(building.floors[0]);
    }
  };

  const handleFloorSelect = (floor) => {
    setSelectedFloor(floor);
  };

  const handleSensorClick = (sensor) => {
    alert(`${sensor.name}\n status: ${sensor.occupied ? 'active' : ' inactive'}\n count : ${sensor.count}/${sensor.maxCapacity}`);
  };

  const handleBackToBuildings = () => {
    setSelectedBuilding(null);
    setSelectedFloor(null);
  };

  const handleConfirmDelete = async (area) => {
    try {
      await ApiService.deleteArea(area.id);

      if (area.parentId) {
        setBuildings(prev =>
          prev.map(b =>
            b.id === area.parentId
              ? { ...b, floors: b.floors.filter(f => f.id !== area.id) }
              : b
          )
        );
        if (selectedFloor?.id === area.id) {
          setSelectedFloor(null);
        }
      } else {
        setBuildings(prev => prev.filter(b => b.id !== area.id));
      }
    } catch (err) {
      console.error("Error deleting area:", err);
    } finally {
      setIsDeleteOpen(false);
      setAreaToDelete(null);
    }
  };

  const handleDeleteBuildingClick = (building) => {
    setAreaToDelete(building);
    setIsDeleteOpen(true);
  };

  const handleDeleteFloorClick = (floorId, buildingId) => {
    setAreaToDelete({ id: floorId, parentId: buildingId });
    setIsDeleteOpen(true);
  };

  const handleAddBuildingClick = () => {
    setAreaId(null);
    setParentId(null);
    setShowEditArea(true);
  };

  const handleAddFloorClick = (ParentId) => {
    setAreaId(null);
    setParentId(ParentId);
    setShowEditArea(true);
  };

  const handleEditBuildingClick = (AreaId) => {
    setAreaId(AreaId);
    setParentId(null);
    setShowEditArea(true);
  };

  const handleEditFloorClick = (AreaId, ParentId) => {
    setAreaId(AreaId);
    setParentId(ParentId);
    setShowEditArea(true);
  };

  const handleAddSensorClick = () => {
    if (!selectedFloor) {
      alert('Please select a floor first');
      return;
    }
    setSensorToEdit(null);
    setShowEditSensor(true);
  };

  const handleEditSensorClick = (sensor) => {
    setSensorToEdit(sensor);
    setShowEditSensor(true);
  };

  const handleDeleteSensorClick = (sensor) => {
    setSensorToDelete(sensor);
    setIsDeleteSensorOpen(true);
  };

  const handleConfirmSensorDelete = async (sensor) => {
    try {
      await ApiService.deleteSensor(sensor.id);
      
      setBuildings(prev =>
        prev.map(building =>
          building.id === selectedBuilding.id
            ? {
                ...building,
                floors: building.floors.map(floor =>
                  floor.id === selectedFloor.id
                    ? {
                        ...floor,
                        sensors: floor.sensors.filter(s => s.id !== sensor.id)
                      }
                    : floor
                )
              }
            : building
        )
      );
      
      if (selectedFloor) {
        setSelectedFloor(prev => ({
          ...prev,
          sensors: prev.sensors.filter(s => s.id !== sensor.id)
        }));
      }
      
      alert('Sensor deleted successfully');
    } catch (error) {
      console.error('Error deleting sensor:', error);
      alert('Failed to delete sensor');
    } finally {
      setIsDeleteSensorOpen(false);
      setSensorToDelete(null);
    }
  };

  const handleAreaSave = async (data) => {
    console.log(parentId ? "Saved floor:" : "Saved building:", data);
    
    if (!parentId) {
      await loadCampusData(false);
      setSelectedBuilding(null);
      setSelectedFloor(null);
    } else {
      await loadCampusData(true);
    }
    
    setShowEditArea(false);
    setParentId(null);
    setAreaId(null);
  };

  const handleSensorSave = () => {
    loadCampusData(true);
    setShowEditSensor(false);
    setSensorToEdit(null);
  };

  const handleLogout = () => {
    logout();
  };

  if (showEditSensor) {
    return (
      <div className="popup-overlay">
        <div className="popup-content">
          <EditSensor
            sensorId={sensorToEdit?.id || null}
            floorId={selectedFloor?.id}
            floorImage={selectedFloor?.floorImageUrl}
            initialPosition={sensorToEdit ? { x: sensorToEdit.x, y: sensorToEdit.y } : null}
            onSave={handleSensorSave}
            onCancel={() => {
              setShowEditSensor(false);
              setSensorToEdit(null);
            }}
          />
        </div>
      </div>
    );
  }

  if (isDeleteSensorOpen && sensorToDelete) {
    return (
      <div>
        <DeleteSensor
          sensor={sensorToDelete}
          onConfirm={handleConfirmSensorDelete}
          onCancel={() => {
            setIsDeleteSensorOpen(false);
            setSensorToDelete(null);
          }}
        />
      </div>
    );
  }
  
  if (isDeleteOpen) {
    return (
      <div>
        <div className="popup-overlay">
          <div className="popup-content">
            <DeleteArea
              building={areaToDelete}
              onConfirm={handleConfirmDelete}
              onCancel={() => setIsDeleteOpen(false)}
            />
          </div>
        </div>
      </div>
    );
  }
  
  if (loading) {
    return (
      <div className="campus-map-view">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>loading information...</p>
        </div>
      </div>
    );
  }

  if (showEditArea) {
    return (
      <div className="popup-overlay">
        <div className="popup-content">
          <EditArea
            areaType={parentId ? "floor" : "building"}
            parentId={parentId}
            areaId={areaId}
            onSave={handleAreaSave}
            onCancel={() => {
              setShowEditArea(false);
              setParentId(null);
            }}
          />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="campus-map-view">
        <div className="error-container">
          <p className="error-message">{error}</p>
          <button onClick={loadCampusData} className="retry-button">
            try again
          </button>
        </div>
      </div>
    );
  }

  if (!buildings || buildings.length === 0) {
    return (
      <div className="campus-map-view">
        <header className="campus-header">
          <div className="header-container">
            <div className="header-actions">
  {(isAuthenticated && (user?.user_type === 'admin' || user?.user_type === 'maintainer')) ? (
    <div className="user-info">
      <button className="user-profile" onClick={handleLogout}>
        <span>{user?.username || 'User'} ({user?.user_type})</span>
        <span style={{ marginLeft: '10px' }}>Logout</span>
      </button>
    </div>
  ) : (
    <button className="user-profile" onClick={() => navigate('/login')}>
      <span>Login</span>
    </button>
  )}
</div>
            
            <nav className="main-navigation">
              {menuItems.map((item, index) => (
                <button
                  key={index}
                  className={`nav-item ${item.isActive ? 'active' : ''}`}
                  onClick={item.action}
                >
                  <span className="nav-title">{item.title}</span>
                </button>
              ))}
            </nav>
            
            <div className="logo-section">
              <div className="logo">
                <span className="logo-text">SMART CAMPUS</span>
                <img 
                  src="/assets/images/hit-logo.webp" 
                  alt="HIT Logo" 
                  className="logo-hit"
                />
              </div>
            </div>
          </div>
        </header>

        <div className="main-content">
          <div className="buildings-section">
            <div className="section-header">
              <h1>No buildings available</h1>
              <p>No buildings were found in the system. Please contact the administrator.</p>
            </div>

            <button onClick={loadCampusData} className="retry-button">
              refresh data
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="campus-map-view">
      <header className="campus-header">
        <div className="header-container">
          <div className="header-actions">
  {(isAuthenticated && (user?.user_type === 'admin' || user?.user_type === 'maintainer')) ? (
    <div className="user-info">
      <button className="user-profile" onClick={handleLogout}>
        <span>{user?.username || 'User'} ({user?.user_type})</span>
        <span style={{ marginLeft: '10px' }}>Logout</span>
      </button>
    </div>
  ) : (
    <button className="user-profile" onClick={() => navigate('/login')}>
      <span>Login</span>
    </button>
  )}
</div>
          
          <nav className="main-navigation">
            {menuItems.map((item, index) => (
              <button
                key={index}
                className={`nav-item ${item.isActive ? 'active' : ''}`}
                onClick={item.action}
              >
                <span className="nav-title">{item.title}</span>
              </button>
            ))}
          </nav>
          
          <div className="logo-section">
            <div className="logo">
              <span className="logo-text">SMART CAMPUS</span>
              <img 
                src="/assets/images/hit-logo.webp" 
                alt="HIT Logo" 
                className="logo-hit"
              />
            </div>
          </div>
        </div>
      </header>

      <div className="main-content">
        {!selectedBuilding ? (
          <div className="buildings-section">
            <div className="section-header">
              <div className="section-text">
                <h1>Choose an area</h1>
                <p>Select an area to see activities</p>
              </div>
              <div className="section-action">
                {/* Only show Add button for admin and maintainer */}
                {(isAdmin) && (
                  <p align="right">
                    <button className="add-building-btn" onClick={handleAddBuildingClick}>
                      Add area
                    </button>
                  </p>
                )}
              </div>
            </div>
            
            <div className="buildings-grid">
              {buildings.map((building) => (
                <div 
                  key={building.id} 
                  className="building-card"
                  onClick={() => handleBuildingClick(building)}
                >
                  <div className="building-image">
                    <ImageWithFallback
                      src={building.imageUrl}
                      alt={building.name}
                      className="building-image"
                      onErrorFallback={() => console.error("Failed to load building image:", building.imageUrl)}
                    />
                    <div className="image-placeholder" style={{display: 'none'}}>
                      <span>area picture</span>
                    </div>
                  </div>
                  
                  <div className="building-info">
                    <div className="building-text">
                      <h3>{building.name}</h3>
                      <p>{building.description}</p>
                      <div className="building-stats">
                        <span>floors: {building.floors ? building.floors.length : 0}</span>
                        <span>rooms: {building.floors ? building.floors.reduce((total, floor) => total + (floor.sensors ? floor.sensors.length : 0), 0) : 0}</span>
                      </div>
                    </div>
                    {/* Only show Edit/Delete for admin and maintainer */}
                    {(isAdmin) && (
                      <div className="building-actions">
                        <button className="add-delete-btn" onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteBuildingClick(building);
                        }}>Delete</button>
                        <button className="add-edit-btn" onClick={(e) => {
                          e.stopPropagation();
                          handleEditBuildingClick(building.id);
                        }}>Edit</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="floor-section">
            <div className="floor-header">
              <button className="back-button" onClick={handleBackToBuildings}>
                return
              </button>
              <div className="floor-title">
                <h1>{selectedBuilding.name}</h1>
                <p>{selectedBuilding.description}</p>
              </div>
            </div>

            <>
              <div className="floor-tabs">
                {selectedBuilding.floors && selectedBuilding.floors.map((floor) => (
                  <button
                    key={floor.id}
                    className={`floor-tab ${selectedFloor?.id === floor.id ? 'active' : ''}`}
                    onClick={() => handleFloorSelect(floor)}
                  >
                    {floor.name}
                  </button>
                ))}
                {/* Only show Add Floor for admin and maintainer */}
                {(isAdmin || isMaintainer) && (
                  <button className="floor-tab" onClick={() => handleAddFloorClick(selectedBuilding.id)}>
                    Add floor
                  </button>
                )}
              </div>

              {selectedFloor ? (
                <div className="floor-map-container">
                  <div className="floor-map">
                    <ImageWithFallback
                      src={selectedFloor.floorImageUrl}
                      alt={`${selectedFloor.name} של ${selectedBuilding.name}`}
                      className="floor-image"
                      onErrorFallback={() => console.error("Failed to load floor image:", selectedFloor.floorImageUrl)}
                    />
                    <div className="floor-image-placeholder" style={{display: 'none'}}>
                      <span>floor picture</span>
                    </div>
                    
                    <div className="sensors-overlay">
                      {selectedFloor.sensors && selectedFloor.sensors.map((sensor) => (
                        <div
                          key={sensor.id}
                          className="sensor-container"
                          style={{ left: `${sensor.x}%`, top: `${sensor.y}%` }}
                        >
                          <button
                            className={`sensor-button ${sensor.occupied ? 'occupied' : 'empty'}`}
                            onClick={() => handleSensorClick(sensor)}
                          >
                            <div className="sensor-count">{sensor.count}</div>
                            <div className="sensor-tooltip">
                              <div className="tooltip-content">
                                <strong>{sensor.name}</strong>
                                <div>status: {sensor.occupied ? 'active' : 'inactive'}</div>
                                <div>people: {sensor.count}/{sensor.maxCapacity}</div>
                              </div>
                            </div>
                          </button>
                          
                          {/* Only show sensor management for admin and maintainer */}
                          {(isAdmin || isMaintainer) && (
                            <div className="sensor-management">
                              <button 
                                className="sensor-edit-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditSensorClick(sensor);
                                }}
                                title="Edit sensor"
                              >
                                Edit
                              </button>
                              <button 
                                className="sensor-delete-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteSensorClick(sensor);
                                }}
                                title="Delete sensor"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="floor-stats">
                    <div className="stat-card">
                      <span className="stat-number">{selectedFloor.sensors ? selectedFloor.sensors.length : 0}</span>
                      <span className="stat-label">rooms</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-number">{selectedFloor.sensors ? selectedFloor.sensors.filter(s => s.occupied).length : 0}</span>
                      <span className="stat-label">active</span>
                    </div>
                    <div className="stat-card">
                      <span className="stat-number">{selectedFloor.sensors ? selectedFloor.sensors.reduce((total, s) => total + (s.count || 0), 0) : 0}</span>
                      <span className="stat-label">total</span>
                    </div>
                    
                    {/* Only show floor actions for admin and maintainer */}
                    {(isAdmin || isMaintainer) && (
                      <>
                        <div className="floor-actions">
                          <button className="add-delete-btn" onClick={(e) => {handleDeleteFloorClick(selectedFloor.id, selectedBuilding.id);}}>Delete</button>
                          <button className="add-edit-btn" onClick={(e) => {handleEditFloorClick(selectedFloor.id, selectedBuilding.id);}}>Edit</button>
                        </div>

                        <div className="sensor-actions">
                          <button className="add-sensor-btn" onClick={handleAddSensorClick}>
                            Add Sensor
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="floor-map-container">
                  <div className="floor-map">
                    <div className="floor-image-placeholder" style={{display: 'flex'}}>
                      <span>Select a floor or add new floor</span>
                    </div>
                  </div>
                </div>
              )}
            </>
          </div>
        )}
      </div>
    </div>
  );
};

export default CampusMapView;