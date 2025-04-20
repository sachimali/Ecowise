import React, { useState, useRef, useEffect } from 'react';

const SmartWasteClassifier = () => {
  const [mode, setMode] = useState('initial'); // 'initial', 'camera', 'upload'
  const [imageUrl, setImageUrl] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [predictions, setPredictions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [intervalId, setIntervalId] = useState(null);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  
  // Waste disposal information database
  const wasteInfo = {
    plastic: {
      disposable: "Medium - Recyclable in most areas",
      howToDispose: "Rinse and place in recycling bin marked for plastics"
    },
    glass: {
      disposable: "High - 100% recyclable",
      howToDispose: "Rinse and place in glass recycling bin"
    },
    paper: {
      disposable: "High - Easily recycled or biodegradable",
      howToDispose: "Place in paper recycling bin or compost if soiled"
    },
    metal: {
      disposable: "High - Highly recyclable",
      howToDispose: "Rinse and place in metals recycling bin"
    },
    electronic: {
      disposable: "Low - Contains hazardous materials",
      howToDispose: "Take to electronic waste collection center"
    },
    organic: {
      disposable: "High - Fully biodegradable",
      howToDispose: "Place in compost bin or green waste"
    },
    default: {
      disposable: "Unknown",
      howToDispose: "Check local guidelines for proper disposal methods"
    }
  };

  // Mock classification function - In real app, replace with actual ML model call
  const classifyImage = async (imageElement) => {
    setIsLoading(true);
    setError(null);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Mock classification results - in a real app, this would come from your ML model
      const mockCategories = ['plastic', 'glass', 'paper', 'metal', 'electronic', 'organic'];
      const mockClass = mockCategories[Math.floor(Math.random() * mockCategories.length)];
      const mockConfidence = Math.random() * 0.5 + 0.5; // Random between 0.5 and 1.0
      
      const result = {
        class: mockClass,
        confidence: mockConfidence,
        info: wasteInfo[mockClass] || wasteInfo.default
      };
      
      setPredictions([result]);
    } catch (err) {
      setError(`Failed to classify image: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setImageUrl(url);
      setMode('upload');
      
      // Create image element for classification
      const img = new Image();
      img.onload = () => classifyImage(img);
      img.src = url;
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
        setMode('camera');
        
        // Start periodic classification when camera is on
        const id = setInterval(() => {
          if (videoRef.current && canvasRef.current && isStreaming) {
            const context = canvasRef.current.getContext('2d');
            canvasRef.current.width = videoRef.current.videoWidth;
            canvasRef.current.height = videoRef.current.videoHeight;
            context.drawImage(videoRef.current, 0, 0);
            
            // Use the canvas as the source for classification
            classifyImage(canvasRef.current);
          }
        }, 3000); // Classify every 3 seconds
        
        setIntervalId(id);
      }
    } catch (err) {
      setError(`Camera access error: ${err.message}`);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setIsStreaming(false);
      
      if (intervalId) {
        clearInterval(intervalId);
        setIntervalId(null);
      }
    }
  };

  const resetApp = () => {
    stopCamera();
    setPredictions([]);
    setImageUrl(null);
    setMode('initial');
    setError(null);
  };

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [intervalId]);

  const renderInitialScreen = () => (
    <div className="flex flex-col space-y-6 items-center justify-center py-12">
      <h2 className="text-2xl font-bold text-center">Choose an Option</h2>
      <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-6">
        <button
          onClick={startCamera}
          className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center"
        >
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path>
          </svg>
          Use Camera
        </button>
        <button
          onClick={() => fileInputRef.current.click()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center"
        >
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path>
          </svg>
          Upload Image
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />
        </button>
      </div>
    </div>
  );

  const renderCameraView = () => (
    <div className="flex flex-col space-y-4">
      <div className="relative rounded-lg overflow-hidden bg-black">
        <video 
          ref={videoRef}
          autoPlay 
          playsInline
          className="w-full h-auto"
        />
        <canvas ref={canvasRef} className="hidden" />
        
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-500"></div>
          </div>
        )}
      </div>
      
      <div className="flex justify-center">
        <button
          onClick={resetApp}
          className="bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg"
        >
          Back
        </button>
      </div>
    </div>
  );

  const renderUploadView = () => (
    <div className="flex flex-col space-y-4">
      {imageUrl && (
        <div className="relative rounded-lg overflow-hidden">
          <img 
            src={imageUrl} 
            alt="Uploaded" 
            className="w-full h-auto"
          />
          
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
              <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-500"></div>
            </div>
          )}
        </div>
      )}
      
      <div className="flex justify-center">
        <button
          onClick={resetApp}
          className="bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg"
        >
          Back
        </button>
      </div>
    </div>
  );

  const renderResults = () => {
    if (predictions.length === 0) return null;
    
    const prediction = predictions[0]; // Get the top prediction
    
    return (
      <div className="mt-6 bg-white rounded-lg shadow-md overflow-hidden">
        <div className="bg-gray-50 px-4 py-3 border-b">
          <h3 className="text-lg font-medium text-gray-900">Classification Results</h3>
        </div>
        
        <div className="px-4 py-4">
          <div className="flex items-center mb-4">
            <div className="font-bold text-xl capitalize mr-3">{prediction.class}</div>
            <div className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">
              {(prediction.confidence * 100).toFixed(0)}% confidence
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
            <div 
              className="bg-blue-600 h-2 rounded-full" 
              style={{ width: `${prediction.confidence * 100}%` }}
            ></div>
          </div>
          
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
            <h4 className="font-medium text-green-800 mb-2">Disposal Information</h4>
            <div className="space-y-2 text-sm">
              <div className="flex">
                <span className="font-medium w-32">Disposability:</span>
                <span>{prediction.info.disposable}</span>
              </div>
              <div className="flex">
                <span className="font-medium w-32">How to dispose:</span>
                <span>{prediction.info.howToDispose}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 rounded-lg shadow-md">
      <h1 className="text-3xl font-bold text-center mb-2">Smart Waste Classifier</h1>
      <p className="text-gray-600 text-center mb-8">Identify items and learn how to dispose of them properly</p>
      
      {error && (
        <div className="mb-6 p-4 bg-red-100 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      {mode === 'initial' && renderInitialScreen()}
      {mode === 'camera' && renderCameraView()}
      {mode === 'upload' && renderUploadView()}
      
      {renderResults()}
    </div>
  );
};

export default SmartWasteClassifier;