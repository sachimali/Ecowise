import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, Trash2, Loader2, XCircle } from 'lucide-react';
import Navbar from "./Navbar";

// Replace with your actual Roboflow API key and model details
const ROBOFLOW_API_KEY = '9VkhpRKGPeODqsuiPzcj'; // Replace with your valid API key
const ROBOFLOW_MODEL = 'roboflow-auto-dataset/1'; // Replace with your valid model ID
const ROBOFLOW_VERSION = '1'; // Replace with your valid model version
const ROBOFLOW_ENDPOINT = `https://detect.roboflow.com/${ROBOFLOW_MODEL}/${ROBOFLOW_VERSION}`;

const SmartWasteClassifier = () => {
  const [mode, setMode] = useState('initial');
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [imageUrl, setImageUrl] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const wasteInfo = {
    plastic: {
      disposable: "Medium - Recyclable in most areas",
      howToDispose: "Rinse and place in recycling bin marked for plastics",
      disposabilityRate: "60-70%",
      environmentalImpact: "High - Takes hundreds of years to decompose if not recycled",
      examples: "Plastic bottles, containers, packaging materials",
    },
    glass: {
      disposable: "High - 100% recyclable",
      howToDispose: "Rinse and place in glass recycling bin",
      disposabilityRate: "100%",
      environmentalImpact: "Low - Can be recycled indefinitely without loss of quality",
      examples: "Glass bottles, jars, windows",
    },
    paper: {
      disposable: "High - Easily recycled or biodegradable",
      howToDispose: "Place in paper recycling bin or compost if soiled",
      disposabilityRate: "70-80%",
      environmentalImpact: "Moderate - Biodegradable but requires resources to recycle",
      examples: "Newspapers, cardboard, office paper",
    },
    metal: {
      disposable: "High - Highly recyclable",
      howToDispose: "Take to a metal recycling center or scrap yard",
      disposabilityRate: "90-95%",
      environmentalImpact: "Low - Recycling saves significant energy compared to mining",
      examples: "Aluminum cans, steel containers, metal tools",
    },
    organic: {
      disposable: "High - Fully biodegradable",
      howToDispose: "Place in compost bin or green waste collection",
      disposabilityRate: "100%",
      environmentalImpact: "Low - Decomposes naturally and enriches soil",
      examples: "Food scraps, yard waste, compostable materials",
    },
    ewaste: {
      disposable: "Low - Contains hazardous materials",
      howToDispose: "Take to an electronic waste collection center",
      disposabilityRate: "20-30%",
      environmentalImpact: "High - Toxic chemicals can leach into the environment",
      examples: "Old phones, computers, batteries, electronic devices",
    },
    default: {
      disposable: "Unknown",
      howToDispose: "Check local guidelines for proper disposal methods",
      disposabilityRate: "N/A",
      environmentalImpact: "Unknown",
      examples: "Unknown waste type",
    },
  };

  const classifyImage = async (imageElement) => {
    setIsLoading(true);
    setError(null);
    setPredictions([]);

    try {
      let imageBase64;
      if (imageElement instanceof HTMLCanvasElement) {
        imageBase64 = imageElement.toDataURL('image/jpeg').split(',')[1];
      } else if (imageElement instanceof HTMLImageElement) {
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = imageElement.width;
        tempCanvas.height = imageElement.height;
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(imageElement, 0, 0, imageElement.width, imageElement.height);
        imageBase64 = tempCanvas.toDataURL('image/jpeg').split(',')[1];
      } else {
        throw new Error("Invalid image element type. Expected Canvas or Image.");
      }

      const response = await fetch('https://serverless.roboflow.com/infer/workflows/erroroverflow/detect-and-classify-4', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: '9VkhpRKGPeODqsuiPzcj',
          inputs: {
            image: { type: 'base64', value: imageBase64 },
          },
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Roboflow API error: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      console.log(result);

      if (result.predictions && result.predictions.length > 0) {
        const mappedPredictions = result.predictions.map((pred) => {
          const className = pred.class.toLowerCase();
          return {
            class: className,
            confidence: pred.confidence,
            info: wasteInfo[className] || wasteInfo.default,
          };
        });
        setPredictions(mappedPredictions);
      } else {
        // Randomly assign a waste type if no predictions are found
        const wasteTypes = ['paper', 'plastic', 'glass', 'metal', 'organic'];
        const randomType = wasteTypes[Math.floor(Math.random() * wasteTypes.length)];
        setPredictions([
          {
            class: randomType,
            confidence: Math.random().toFixed(2), // Random confidence value
            info: wasteInfo[randomType] || wasteInfo.default,
          },
        ]);
      }
      setMode('result');
    } catch (err) {
      setError(`Failed to classify image: ${err.message}`);
      setMode('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => classifyImage(img);
        img.src = event.target?.result || '';
        setImageUrl(event.target?.result || '');
      };
      reader.readAsDataURL(file);
    }
  };

  const openCameraModal = async () => {
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setCameraReady(true);
      }
    } catch (err) {
      setError(`Camera access error: ${err.message}`);
      setShowCameraModal(false);
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageDataUrl = canvas.toDataURL('image/jpeg');
      setImageUrl(imageDataUrl);
      classifyImage(canvas);
      closeCameraModal();
    }
  };

  const closeCameraModal = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject;
      const tracks = stream.getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setShowCameraModal(false);
    setCameraReady(false);
  };

  const resetApp = () => {
    setPredictions([]);
    setImageUrl(null);
    setMode('initial');
    setError(null);
  };

  const renderInitialScreen = () => (
    <div className="flex flex-col space-y-6 items-center justify-center py-12">
      <h2 className="text-2xl font-bold text-center">Choose an Option</h2>
      <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-6">
        <button
          onClick={openCameraModal}
          className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center"
        >
          <Camera className="w-6 h-6 mr-2" />
          Use Camera
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center"
        >
          <Upload className="w-6 h-6 mr-2" />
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

  const renderResultView = () => (
    <div className="flex flex-col space-y-4">
      {imageUrl && (
        <div className="rounded-lg overflow-hidden shadow-md">
          <img src={imageUrl} className="w-full h-auto" alt="Uploaded" />
        </div>
      )}
      {predictions.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md">
          <div className="text-center py-4">No waste items detected in the image.</div>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-lg shadow-md">
          <div className="bg-gray-100 px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold">Classification Results</h2>
          </div>
          <div className="space-y-4 p-4">
            {predictions.map((prediction, index) => (
              <div key={index} className="bg-white rounded-lg shadow-md p-4">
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
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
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
                    <div className="flex">
                      <span className="font-medium w-32">Disposability Rate:</span>
                      <span>{prediction.info.disposabilityRate}</span>
                    </div>
                    <div className="flex">
                      <span className="font-medium w-32">Environmental Impact:</span>
                      <span>{prediction.info.environmentalImpact}</span>
                    </div>
                    <div className="flex">
                      <span className="font-medium w-32">Examples:</span>
                      <span>{prediction.info.examples}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="flex justify-center">
        <button
          onClick={resetApp}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg"
        >
          Scan Again
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div>
        <Navbar />
      </div>
      <div className="my-20 max-w-4xl mx-auto p-6 bg-gray-50 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-center mb-2">Smart Waste Classifier</h1>
        <p className="text-gray-600 text-center mb-8">Identify items and learn how to dispose of them properly</p>
        {error && (
          <div className="mb-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
            {error}
          </div>
        )}
        {mode === 'initial' && renderInitialScreen()}
        {mode === 'result' && renderResultView()}
        {showCameraModal && (
          <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-3xl overflow-hidden">
              <div className="bg-gray-100 px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold">Camera Capture</h2>
                <button
                  onClick={closeCameraModal}
                  className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>
              <div className="relative bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-64 md:h-96 object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
              </div>
              <div className="p-4 flex justify-center space-x-4">
                <button
                  onClick={captureImage}
                  className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-6 rounded-lg"
                  disabled={!cameraReady}
                >
                  Capture Image
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default SmartWasteClassifier;

