import React, { useState, useRef } from 'react';

const RoboflowClassifier = () => {
  // Replace with your actual Roboflow API key and model name
  const ROBOFLOW_API_KEY = "9VkhpRKGPeODqsuiPzcj";
  const ROBOFLOW_MODEL = "YOUR_MODEL_NAME";
  const ROBOFLOW_VERSION = "1"; // Replace with your model version
  
  const [image, setImage] = useState(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      setImageUrl(URL.createObjectURL(file));
      setPredictions([]);
      setError(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.match('image.*')) {
      setImage(file);
      setImageUrl(URL.createObjectURL(file));
      setPredictions([]);
      setError(null);
    }
  };

  const classifyImage = async () => {
    if (!image) {
      setError("Please upload an image first");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Create form data for the API request
      const formData = new FormData();
      formData.append('file', image);

      // Make the API request to Roboflow
      const response = await fetch(
        `https://detect.roboflow.com/${ROBOFLOW_MODEL}/${ROBOFLOW_VERSION}?api_key=${ROBOFLOW_API_KEY}`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(`Error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      setPredictions(result.predictions || []);
    } catch (err) {
      setError(`Failed to classify image: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 rounded-lg shadow-md">
      <h1 className="text-3xl font-bold text-center mb-8">ML Image Classifier</h1>

      <div 
        className="border-2 border-dashed border-gray-300 rounded-lg p-6 mb-6 text-center cursor-pointer"
        onClick={() => fileInputRef.current.click()}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input 
          type="file" 
          ref={fileInputRef}
          onChange={handleImageChange} 
          accept="image/*" 
          className="hidden" 
        />
        
        {imageUrl ? (
          <div className="mb-4">
            <img 
              src={imageUrl} 
              alt="Preview" 
              className="max-h-64 mx-auto rounded-md"
            />
          </div>
        ) : (
          <div className="py-8">
            <p className="text-gray-500">Drag and drop an image here, or click to select a file</p>
          </div>
        )}
      </div>

      <div className="text-center">
        <button
          onClick={classifyImage}
          disabled={!image || isLoading}
          className={`px-6 py-2 rounded-md ${
            !image || isLoading 
              ? 'bg-gray-300 cursor-not-allowed' 
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {isLoading ? 'Classifying...' : 'Classify Image'}
        </button>
      </div>

      {error && (
        <div className="mt-6 p-4 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {predictions.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold mb-4">Results:</h2>
          <div className="bg-white rounded-md shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Class
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Confidence
                  </th>
                  {predictions[0].bbox && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Bounding Box
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {predictions.map((pred, index) => (
                  <tr key={index}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {pred.class}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {(pred.confidence * 100).toFixed(2)}%
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-blue-600 h-2.5 rounded-full" 
                          style={{ width: `${pred.confidence * 100}%` }}
                        ></div>
                      </div>
                    </td>
                    {pred.bbox && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        x: {pred.bbox.x.toFixed(2)}, y: {pred.bbox.y.toFixed(2)},
                        <br />
                        w: {pred.bbox.width.toFixed(2)}, h: {pred.bbox.height.toFixed(2)}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoboflowClassifier;