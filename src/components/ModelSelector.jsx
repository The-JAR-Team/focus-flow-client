import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import {
  getAvailableModels, getCurrentModelInfo, isModelLoaded, reloadCurrentModel, switchModel,
} from '../services/engagementOnnxService';

const ModelSelector = () => {
  const [model, setModel] = useState(getCurrentModelInfo);
  const [isLoaded, setIsLoaded] = useState(isModelLoaded);
  const [isLoading, setIsLoading] = useState(false);

  // The page around this may load the model on its own.
  useEffect(() => {
    if (isLoaded) return undefined;
    const timer = setInterval(() => setIsLoaded(isModelLoaded()), 1000);
    return () => clearInterval(timer);
  }, [isLoaded]);

  const load = async () => {
    setIsLoading(true);
    const loaded = await reloadCurrentModel();
    setIsLoaded(loaded);
    setIsLoading(false);
    if (!loaded) toast.error('The model could not be loaded.');
  };

  const choose = (modelId) => {
    if (!switchModel(modelId)) return;
    setModel(getCurrentModelInfo());
    load();
  };

  return (
    <div className="model">
      <div className="model-current">
        <div>
          <strong>{model.name}</strong>
          <p className="muted">{isLoading ? 'Loading' : isLoaded ? 'Loaded' : 'Loads when needed'}</p>
        </div>
        <button type="button" className="button small" onClick={load} disabled={isLoading}>
          {isLoaded ? 'Reload' : 'Load now'}
        </button>
      </div>

      <details>
        <summary>Choose another model</summary>
        <div className="model-list">
          {getAvailableModels().map((option) => (
            <button
              key={option.id}
              type="button"
              className="choice"
              aria-pressed={option.id === model.id}
              onClick={() => { if (option.id !== model.id) choose(option.id); }}
              disabled={isLoading}
            >
              <span>
                <span>{option.name}</span>
                <span className="muted">{option.description}</span>
                <span className="muted">
                  {option.performance.accuracy} accuracy · {option.performance.avgInferenceTime} · {option.performance.memoryUsage} memory use
                </span>
              </span>
            </button>
          ))}
        </div>
      </details>
    </div>
  );
};

export default ModelSelector;
