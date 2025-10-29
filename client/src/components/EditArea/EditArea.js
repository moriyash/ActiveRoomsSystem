import React, { useState, useCallback } from 'react';
import ApiService from '../../services/ApiService';
import ImageUpload from '../ImageUpload/ImageUpload';
import './EditArea.css';
import { useEffect } from 'react';

export const validateBuildingForm = (buildingName, description, uploadedImage) => {
  const errors = {};
  
  if (!buildingName || buildingName.trim() === '') {
    errors.buildingName = 'Area name is required';
  }
  
  if (!description || description.trim() === '') {
    errors.description = 'Description is required';
  }
  
  if (!uploadedImage) {
    errors.image = 'Image is required';
  }
  
  return {
    errors,
    isValid: Object.keys(errors).length === 0
  };
};

const EditArea = ({ 
  initialData = { 
    buildingName: '', 
    description: '',
    image: null
  },
  areaType,
  areaId = null,
  parentId = null,  
  onSave = () => {},
  onCancel = () => {},
  title = null,
  className = ''
}) => {
  const [buildingName, setBuildingName] = useState(initialData.buildingName);
  const [description, setDescription] = useState(initialData.description);
  const [uploadedImage, setUploadedImage] = useState(initialData.image);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const labels = areaType === "floor" 
  ? {
      title: areaId? "Edit Floor Details": "Add Floor Details",
      nameLabel: "Floor Name *",
      namePlaceholder: "Enter floor name",
      descriptionLabel: "Description *",
      descriptionPlaceholder: "Enter floor description",
      imageLabel: "Floor Image *",
      successMessage: "Floor created successfully!",
    }
  : {
      title: areaId? "Edit area Details": "Add area Details",
      nameLabel: "Area Name *",
      namePlaceholder: "Enter area name",
      descriptionLabel: "Description *",
      descriptionPlaceholder: "Enter area description",
      imageLabel: "Area Image *",
      successMessage: "Area created successfully!",
    };

  useEffect(() => {
    if (areaId) {
      const fetchArea = async () => {
        setIsLoading(true);
        try {
          const areaData = await ApiService.getAreaById(areaId);
          setBuildingName(areaData.name || '');
          setDescription(areaData.description || '');
          
          if (areaData.image_path) {
            console.log('Found existing image path:', areaData.image_path);
            
            const BACKEND_BASE = 'http://localhost:3001';  
            const FRONTEND_BASE = 'http://localhost:3000'; 
            
            let backendUrl = areaData.image_path;
            let frontendUrl = areaData.image_path;
            
            if (backendUrl.startsWith('http://') || backendUrl.startsWith('https://')) {
              console.log(' Using full URL as-is for backend');
            } else if (backendUrl.startsWith('/')) {
              backendUrl = `${BACKEND_BASE}${backendUrl}`;
              console.log(' Constructed backend URL:', backendUrl);
            } else {
              backendUrl = `${BACKEND_BASE}/${backendUrl}`;
              console.log('Constructed relative backend URL:', backendUrl);
            }
            
            if (frontendUrl.startsWith('http://') || frontendUrl.startsWith('https://')) {
              console.log('Using full URL as-is for frontend');
            } else if (frontendUrl.startsWith('/')) {
              frontendUrl = `${FRONTEND_BASE}${frontendUrl}`;
              console.log(' Constructed frontend URL:', frontendUrl);
            } else {
              frontendUrl = `${FRONTEND_BASE}/${frontendUrl}`;
              console.log(' Constructed relative frontend URL:', frontendUrl);
            }
            
            console.log('Backend URL (3001):', backendUrl);
            console.log('Frontend URL (3000):', frontendUrl);
            
            const existingImageData = {
              url: backendUrl, 
              fallbackUrl: frontendUrl, 
              backendUrl: backendUrl, 
              frontendUrl: frontendUrl,  
              originalPath: areaData.image_path, 
              name: areaData.name ? `${areaData.name}-image` : 'existing-image',
              size: 0,
              isExisting: true
            };
            
            console.log(' Setting existing image data:', existingImageData);
            setUploadedImage(existingImageData);
          } else {
            console.log(' No existing image found');
            setUploadedImage(null);
          }
        } catch (err) {
          console.error(`Failed to load ${areaType} details:`, err);
          alert(`Failed to load ${areaType} details. Please try again.`);
        } finally {
          setIsLoading(false);
        }
      };
      fetchArea();
    }
  }, [areaId, areaType]);

  const { isValid } = validateBuildingForm(buildingName, description, uploadedImage);

  const handleBlur = useCallback((fieldName) => {
    setTouched(prev => ({ ...prev, [fieldName]: true }));
    
    const validation = validateBuildingForm(buildingName, description, uploadedImage);
    setErrors(validation.errors);
  }, [buildingName, description, uploadedImage]);

  const handleBuildingNameChange = useCallback((e) => {
    setBuildingName(e.target.value);
    
    if (errors.buildingName && e.target.value.trim()) {
      setErrors(prev => ({ ...prev, buildingName: null }));
    }
  }, [errors.buildingName]);

  const handleDescriptionChange = useCallback((e) => {
    setDescription(e.target.value);
    
    if (errors.description && e.target.value.trim()) {
      setErrors(prev => ({ ...prev, description: null }));
    }
  }, [errors.description]);

  const handleImageUpload = useCallback((imageData) => {
    setUploadedImage(imageData);
    
    if (errors.image && imageData) {
      setErrors(prev => ({ ...prev, image: null }));
    }
    
    if (!imageData && touched.image) {
      setErrors(prev => ({ ...prev, image: 'Image is required' }));
    }
  }, [errors.image, touched.image]);

  const handleCancel = useCallback(() => {
    onCancel();
  }, [onCancel]);

  const handleSave = useCallback(async () => {
    const validation = validateBuildingForm(buildingName, description, uploadedImage);
    setErrors(validation.errors);
    setTouched({ buildingName: true, description: true, image: true });

    if (!validation.isValid) return;

    const areaData = {
      name: buildingName.trim(),
      area_type: areaType,
      description: description.trim(),
      inside_of: parentId || null,
    };

    try {
      if (areaId) {
        if (uploadedImage?.file) {
          await ApiService.updateAreaWithImage(areaId, areaData, uploadedImage.file);
        } else if (uploadedImage?.url && uploadedImage.isExisting) {
          areaData.image_path = uploadedImage.originalPath || uploadedImage.url;
          await ApiService.updateArea(areaId, areaData);
        } else if (uploadedImage === null) {
          areaData.image_path = null;
          await ApiService.updateArea(areaId, areaData);
        } else {
          await ApiService.updateArea(areaId, areaData);
        }
        alert(`${areaType === "floor" ? "Floor" : "Area"} updated successfully!`);
      } else {
        if (uploadedImage?.file) {
          await ApiService.createAreaWithImage(areaData, uploadedImage.file);
        } else {
          areaData.image_path = uploadedImage?.originalPath || uploadedImage?.url || null; 
          await ApiService.createArea(areaData);
        }
        alert(`${areaType === "floor" ? "Floor" : "Area"} created successfully!`);
      }

      onSave(areaData);
      onCancel();
    } catch (err) {
      console.error(`Failed to save ${areaType}:`, err);
      alert(`Failed to save ${areaType}. See console for details.`);
    }
  }, [buildingName, description, uploadedImage, areaType, parentId, areaId, onSave, onCancel]);

  const handleKeyPress = useCallback((e) => {
    if (e.key === 'Enter' && e.ctrlKey && isValid) {
      handleSave();
    }
  }, [isValid, handleSave]);

  if (isLoading) {
    return (
      <div className="edit-building-overlay">
        <div className={`edit-building ${className}`.trim()}>
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <p>Loading {areaType} details...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="edit-building-overlay">
      <div className={`edit-building ${className}`.trim()}>
        <h2 className="edit-building__title">{labels.title}</h2>
        
        <div className="edit-building__container">
          <div className="edit-building__field">
            <label htmlFor="buildingName" className="edit-building__label">
              {labels.nameLabel}
            </label>
            <input
              id="buildingName"
              type="text"
              value={buildingName}
              onChange={handleBuildingNameChange}
              onBlur={() => handleBlur('buildingName')}
              onKeyDown={handleKeyPress}
              className={`edit-building__input ${
                touched.buildingName && errors.buildingName ? 'edit-building__input--error' : ''
              }`}
              placeholder={labels.namePlaceholder}
              data-testid="building-name-input"
              maxLength={100}
            />
            {touched.buildingName && errors.buildingName && (
              <span className="edit-building__error" data-testid="building-name-error">
                {errors.buildingName}
              </span>
            )}
          </div>

          <div className="edit-building__field">
            <label htmlFor="description" className="edit-building__label">
              {labels.descriptionLabel}
            </label>
            <textarea
              id="description"
              value={description}
              onChange={handleDescriptionChange}
              onBlur={() => handleBlur('description')}
              onKeyDown={handleKeyPress}
              className={`edit-building__input edit-building__textarea ${
                touched.description && errors.description ? 'edit-building__input--error' : ''
              }`}
              placeholder={labels.descriptionPlaceholder}
              data-testid="description-input"
              maxLength={500}
              rows={4}
            />
            {touched.description && errors.description && (
              <span className="edit-building__error" data-testid="description-error">
                {errors.description}
              </span>
            )}
          </div>

          {/* Add the ImageUpload component */}
          <div className="edit-building__field">
            <label className="edit-building__label">
              {labels.imageLabel}
            </label>
            <ImageUpload
              onImageUpload={handleImageUpload}
              maxSizeInMB={5}
              acceptedFormats={['image/jpeg', 'image/png', 'image/gif', 'image/webp']}
              className="edit-building__image-upload"
              placeholder="Upload image"
              initialImage={uploadedImage}
              onBlur={() => handleBlur('image')}
            />
            {touched.image && errors.image && (
              <span className="edit-building__error" data-testid="image-error">
                {errors.image}
              </span>
            )}
          </div>

          <div className="edit-building__buttons">
            <button
              type="button"
              onClick={handleCancel}
              className="edit-building__button edit-building__button--cancel"
              data-testid="cancel-button"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!isValid}
              className="edit-building__button edit-building__button--save"
              data-testid="save-button"
              title={!isValid ? 'Please fill all required fields' : 'Save changes (Ctrl+Enter)'}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditArea;