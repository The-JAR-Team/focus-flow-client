// Runs the engagement models in the browser with ONNX Runtime (WebAssembly).
import {
  AVAILABLE_MODELS, getActiveModelConfig, getModelUrl, setActiveModel,
} from '../config/modelConfig';
import { landmarksToTensor } from '../lib/landmarks';
// The package does not export these files, and its own lookup finds nothing in a
// production build, so point to them directly.
import loaderUrl from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs?url';
import wasmUrl from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm?url';

// One shared load: { config, promise, ready }. Models are 15 MB each, so callers
// asking at the same time must not each download their own.
let loading = null;

const loadSession = () => {
  if (!loading) {
    const config = getActiveModelConfig();
    const current = { config, ready: false };
    current.promise = (async () => {
      const ort = await import('onnxruntime-web/wasm'); // large, and only needed here
      ort.env.wasm.wasmPaths = { mjs: loaderUrl, wasm: wasmUrl };
      const session = await ort.InferenceSession.create(getModelUrl(config.filename), {
        executionProviders: config.processingOptions.executionProviders,
        graphOptimizationLevel: config.processingOptions.graphOptimizationLevel,
      });
      current.ready = true;
      return { ort, session };
    })();
    current.promise.catch(() => {
      if (loading === current) loading = null; // allow a retry
    });
    loading = current;
  }
  return loading;
};

/** Load the active model if needed. Resolves to whether it is usable. */
export const initializeOnnxModel = async () => {
  try {
    await loadSession().promise;
    return true;
  } catch (error) {
    console.error('Failed to load the engagement model:', error);
    return false;
  }
};

/**
 * Map a continuous regression score to a discrete class
 * @param {number} score - Engagement score (0.0 to 1.0)
 * @param {Object} classLabels - Custom class labels mapping (optional)
 * @returns {Object} - Class details including index and name
 */
export const mapScoreToClassDetails = (score, classLabels = null) => {
  const details = { index: -1, name: "Prediction Failed", score };
  
  if (score === null || score === undefined) {
    return details;
  }
  
  // Use provided class labels or fallback to default
  const labelMap = classLabels || {
    0: 'Not Engaged',
    1: 'Barely Engaged',
    2: 'Engaged',
    3: 'Highly Engaged',
    4: 'SNP'
  };
  
  let classIndex = -1;
  
  if (!(0.0 <= score && score <= 1.0)) {
    details.name = "Invalid Score Range";
  } else if (0.0 <= score && score < 0.175) {
    classIndex = 4;  // SNP
  } else if (0.175 <= score && score < 0.40) {
    classIndex = 0;  // Not Engaged
  } else if (0.40 <= score && score < 0.60) {
    classIndex = 1;  // Barely Engaged
  } else if (0.60 <= score && score < 0.825) {
    classIndex = 2;  // Engaged
  } else if (0.825 <= score && score <= 1.0) {
    classIndex = 3;  // Highly Engaged
  } else {
    classIndex = -1;
    details.name = "Score Mapping Error";
  }
  
  if (classIndex !== -1) {
    details.index = classIndex;
    details.name = labelMap[classIndex] || "Unknown Index";
  }
  
  return details;
};

/**
 * Process classification logits to get class details
 * @param {Array} logits - Raw logits from model
 * @returns {Object} - Classification details
 */
export const mapClassificationLogitsToClassDetails = (logits, classLabels = null) => {
  const details = { 
    index: -1, 
    name: "Classification Failed", 
    raw_logits: null 
  };
  
  if (!logits || !Array.isArray(logits)) {
    return details;
  }
  
  // Use provided class labels or fallback to default
  const labelMap = classLabels || {
    0: 'Not Engaged',
    1: 'Barely Engaged',
    2: 'Engaged',
    3: 'Highly Engaged',
    4: 'SNP'
  };
  
  details.raw_logits = logits;
  
  // Apply softmax to get probabilities
  const maxLogit = Math.max(...logits);
  const expLogits = logits.map(l => Math.exp(l - maxLogit));
  const sumExp = expLogits.reduce((sum, val) => sum + val, 0);
  const probabilities = expLogits.map(exp => exp / sumExp);
  
  // Find the class with highest probability
  let maxProb = -Infinity;
  let classIndex = -1;
  
  for (let i = 0; i < probabilities.length; i++) {
    if (probabilities[i] > maxProb) {
      maxProb = probabilities[i];
      classIndex = i;
    }
  }
  
  const className = labelMap[classIndex] || "Unknown Index";
  
  details.index = classIndex;
  details.name = className;
  details.probabilities = probabilities;
  
  return details;
};

/**
 * Predict engagement for a window of face landmark frames.
 * @param {Array} frames - Landmark frames, oldest first
 * @returns {Promise<Object|null>} { score, name, index, ... } or null on failure
 */
export const predictEngagement = async (frames) => {
  try {
    const { config, promise } = loadSession();
    const { ort, session } = await promise;
    const { sequenceLength, tensorShape, requiresNormalization } = config.inputFormat;
    const { classLabels } = config.outputFormat;
    const startedAt = performance.now();

    const input = new ort.Tensor(
      'float32', landmarksToTensor(frames, sequenceLength, requiresNormalization), tensorShape,
    );
    const results = await session.run({ [session.inputNames[0]]: input });
    const model = { model_used: config.name, model_id: config.id, durationMs: performance.now() - startedAt };
    const first = results[session.outputNames[0]].data;

    // Classification only: the first output holds one logit per class.
    if (session.outputNames.length < 2 && first.length > 1) {
      const details = mapClassificationLogitsToClassDetails(Array.from(first), classLabels);
      return {
        score: Math.max(...details.probabilities), name: details.name, index: details.index, ...model,
      };
    }

    // Otherwise the first output is the regression score.
    const score = Math.max(0, Math.min(1, first[0]));
    const { name, index } = mapScoreToClassDetails(score, classLabels);
    const prediction = { score, name, index, raw_regression_score: first[0], ...model };
    if (session.outputNames.length >= 2) {
      const logits = Array.from(results[session.outputNames[1]].data);
      const details = mapClassificationLogitsToClassDetails(logits, classLabels);
      prediction.classification_head_name = details.name;
      prediction.classification_head_index = details.index;
    }
    return prediction;
  } catch (error) {
    console.error('Engagement prediction failed:', error);
    return null;
  }
};

export const getCurrentModelInfo = () => getActiveModelConfig();
export const getAvailableModels = () => Object.values(AVAILABLE_MODELS);
export const isModelLoaded = () => Boolean(loading?.ready);

/** Choose another model. It loads the next time a prediction is needed. */
export const switchModel = (modelId) => {
  if (!setActiveModel(modelId)) return false;
  loading = null;
  return true;
};

export const reloadCurrentModel = () => {
  loading = null;
  return initializeOnnxModel();
};
