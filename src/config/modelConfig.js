// ONNX Model Configuration System
// This file contains configurations for different ONNX models used for engagement prediction

/**
 * Available ONNX models with their specific configurations.
 *
 * All of them were trained on 10 second clips at 10 fps, so 100 frames. The V4.x
 * exports accept any sequence length; 30 was only the size of the dummy input.
 */
export const AVAILABLE_MODELS = {
  'v4': {
    id: 'v4',
    name: 'Engagement Multitask V4',
    filename: 'engagement_multitask_v4.onnx',
    description: 'Advanced multi-task model for engagement prediction with enhanced accuracy',
    version: '4.0',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: true,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged', 
        2: 'Engaged',
        3: 'Highly Engaged',
        4: 'SNP'
      }
    },
    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },
    performance: {
      avgInferenceTime: '50-100ms',
      memoryUsage: 'Medium',
      accuracy: 'High'
    }
  },
  'v4_v2': {
    id: 'v4_v2',
    name: 'Engagement Multitask V4.2',
    filename: 'engagement_multitask_v4_v2.onnx',
    description: 'Enhanced multi-task model with improved training and better accuracy',
    version: '4.2',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input_x',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: true,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged',
        2: 'Engaged',
        3: 'Highly Engaged',
        4: 'SNP'
      },
      outputNames: ['regression_scores', 'classification_logits', 'attention_weights']
    },
    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },    performance: {
      avgInferenceTime: '40-80ms',
      memoryUsage: 'Medium',
      accuracy: 'Very High'
    }
  },

  'v4_v3': {
    id: 'v4_v3',
    name: 'Engagement Multitask V4.3',
    filename: 'multitask_v4_v3.onnx',
    description: 'Latest multi-task model with enhanced performance and accuracy',
    version: '4.3',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input_x',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: true,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged',
        2: 'Engaged',
        3: 'Highly Engaged',
        4: 'SNP'
      },
      outputNames: ['regression_scores', 'classification_logits', 'attention_weights']
    },
    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },    performance: {
      avgInferenceTime: '35-75ms',
      memoryUsage: 'Medium',
      accuracy: 'Excellent'    }
  },
  'v4_v7': {
    id: 'v4_v7',
    name: 'Engagement Multitask V4.7',
    filename: 'multitask_v4_7.onnx',
    description: 'Advanced multi-task model with latest optimizations and enhanced accuracy',
    version: '4.7',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input_x',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: false,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged',
        2: 'Engaged',
        3: 'Highly Engaged',
        4: 'SNP'
      },
      outputNames: ['regression_scores', 'classification_logits', 'attention_weights']
    },
    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },    performance: {
      avgInferenceTime: '25-65ms',
      memoryUsage: 'Medium',
      accuracy: 'Excellent'
    }
  },

  'v4_v66': {
    id: 'v4_v66',
    name: 'Engagement Multitask V4.66',
    filename: 'multitask_v4_66.onnx',
    description: 'Enhanced multi-task model with improved training and optimized performance',
    version: '4.66',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input_x',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: true,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged',
        2: 'Engaged',
        3: 'Highly Engaged',
        4: 'SNP'
      },
      outputNames: ['regression_scores', 'classification_logits', 'attention_weights']
    },
    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },
    performance: {
      avgInferenceTime: '22-60ms',
      memoryUsage: 'Medium',
      accuracy: 'Excellent'
    }
  },
  
  'v1': {
    id: 'v1',
    name: 'Engagement GRU V1',
    filename: 'v1.onnx',
    description: 'GRU-based model for basic engagement prediction',
    version: '1.0',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: true,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged',
        2: 'Engaged', 
        3: 'Highly Engaged',
        4: 'SNP'
      }
    },    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },
    performance: {
      avgInferenceTime: '30-70ms',
      memoryUsage: 'Low',
      accuracy: 'Medium'
    }
  },
  
  'v3_gru_attention': {
    id: 'v3_gru_attention',
    name: 'GRU with Attention V3',
    filename: 'v3_gru_attention.onnx',
    description: 'GRU-based model with attention mechanism for enhanced engagement prediction',
    version: '3.0',
    inputFormat: {
      sequenceLength: 100,
      numLandmarks: 478,
      numCoords: 3,
      tensorName: 'input',
      tensorShape: [1, 100, 478, 3],
      requiresNormalization: true,
      normalizationMethod: 'distance_based'
    },
    outputFormat: {
      tensorName: 'output',
      outputType: 'classification',
      numClasses: 5,
      classLabels: {
        0: 'Not Engaged',
        1: 'Barely Engaged',
        2: 'Engaged', 
        3: 'Highly Engaged',
        4: 'SNP'
      }
    },
    processingOptions: {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableProfiling: false
    },
    performance: {
      avgInferenceTime: '35-75ms',
      memoryUsage: 'Low-Medium',
      accuracy: 'High'
    }
  }
};

/**
 * Default model configuration
 */
export const DEFAULT_MODEL_ID = 'v4_v3';

/**
 * Current active model configuration
 * Can be changed at runtime using setActiveModel()
 */
let activeModelConfig = AVAILABLE_MODELS[DEFAULT_MODEL_ID];

/**
 * Get the currently active model configuration
 * @returns {Object} Active model configuration
 */
export const getActiveModelConfig = () => {
  return { ...activeModelConfig };
};

/**
 * Set the active model configuration
 * @param {string} modelId - ID of the model to activate
 * @returns {boolean} Success status
 */
export const setActiveModel = (modelId) => {
  if (!AVAILABLE_MODELS[modelId]) {
    console.error(`Model '${modelId}' not found. Available models:`, Object.keys(AVAILABLE_MODELS));
    return false;
  }
  
  activeModelConfig = AVAILABLE_MODELS[modelId];
  
  // Store preference in localStorage
  try {
    localStorage.setItem('focusflow_active_model', modelId);
  } catch (error) {
    console.warn('Failed to save model preference to localStorage:', error);
  }
  
  return true;
};

/**
 * Get list of available model IDs
 * @returns {string[]} Array of model IDs
 */
export const getAvailableModelIds = () => {
  return Object.keys(AVAILABLE_MODELS);
};

/**
 * Get detailed information about all available models
 * @returns {Object} Object containing all model configurations
 */
export const getAllModelConfigs = () => {
  return { ...AVAILABLE_MODELS };
};

/**
 * Get model configuration by ID
 * @param {string} modelId - ID of the model
 * @returns {Object|null} Model configuration or null if not found
 */
export const getModelConfig = (modelId) => {
  return AVAILABLE_MODELS[modelId] ? { ...AVAILABLE_MODELS[modelId] } : null;
};

/** Where a model file is served from. */
export const getModelUrl = (filename) => `${import.meta.env.BASE_URL}models/${filename}`;

/**
 * Initialize model configuration system
 * Attempts to restore previously selected model from localStorage
 */
export const initializeModelConfig = () => {
  try {
    const savedModelId = localStorage.getItem('focusflow_active_model');
    if (savedModelId && AVAILABLE_MODELS[savedModelId]) setActiveModel(savedModelId);
  } catch (error) {
    console.warn('Failed to restore model preference from localStorage:', error);
  }
};

// Auto-initialize on module load
initializeModelConfig();
