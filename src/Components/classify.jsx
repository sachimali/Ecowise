import React, { useState, useRef, useEffect } from 'react';

const SmartWasteClassifier = () => {
    const [mode, setMode] = useState('initial');
    const [showCameraModal, setShowCameraModal] = useState(false);
    const [imageUrl, setImageUrl] = useState(null);
    const [predictions, setPredictions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null); // Changed from [error, setError]
    const [cameraReady, setCameraReady] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recordedChunks, setRecordedChunks] = useState([]);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const fileInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);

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
            howToDispose: "Place in metals recycling bin"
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

    const classifyImage = async (imageElement) => {
        setIsLoading(true);
        setError(null);

        try {
            await new Promise(resolve => setTimeout(resolve, 1500));

            const mockCategories = ['plastic', 'glass', 'paper', 'metal', 'electronic', 'organic'];
            const mockClass = mockCategories[Math.floor(Math.random() * mockCategories.length)];
            const mockConfidence = Math.random() * 0.5 + 0.5;

            const result = {
                class: mockClass,
                confidence: mockConfidence,
                info: wasteInfo[mockClass] || wasteInfo.default
            };

            setPredictions([result]);
            setMode('result');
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

            const img = new Image();
            img.onload = () => classifyImage(img);
            img.src = url;
        }
    };

    const openCameraModal = async () => {
        setShowCameraModal(true);
        try {
            const permissionStatus = await navigator.permissions.query({ name: 'camera' });
            console.log("Camera permission status:", permissionStatus.state);
            if (permissionStatus.state === 'granted') {
                startCamera();
            } else if (permissionStatus.state === 'prompt') {
                startCamera();
            } else {
                setError('Camera permission not granted.');
                setShowCameraModal(false);
            }
        } catch (err) {
            console.error("Error checking camera permissions:", err);
            setError(`Error checking camera permissions: ${err.message}`);
            setShowCameraModal(false);
        }
    };

    const startCamera = async () => {
        setIsLoading(true);
        setCameraReady(false);
        setError(null);
        try {
            console.log("Attempting to start camera...");
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
            });
            console.log("getUserMedia successful:", stream);

            if (videoRef.current) {
                const videoElement = videoRef.current;
                videoElement.srcObject = stream;

                const onLoadedMetadata = () => {
                    videoElement.play()
                        .then(() => {
                            console.log("Camera started successfully and playing.");
                            setCameraReady(true);
                            setIsLoading(false);
                            if (!isRecording) {
                                handleStartRecording(); // Start recording automatically
                            }
                        })
                        .catch(err => {
                            console.error("Error playing video:", err);
                            setError(`Camera playback error: ${err.message}`);
                            setIsLoading(false);
                            setCameraReady(false);
                        });
                };


                videoElement.onloadedmetadata = onLoadedMetadata;
                videoElement.onerror = (event) => {
                    console.error("Video element error", event);
                    setError("Error occurred with the video element. Check camera stream.");
                    setIsLoading(false);
                    setCameraReady(false);
                }

            } else {
                console.error("videoRef.current is null");
                setError("Could not access the video element.");
                setIsLoading(false);
                setShowCameraModal(false);
            }
        } catch (err) {
            console.error("Camera access error:", err);
            setError(`Camera access error: ${err.message}.  Ensure camera is not in use by another application and permissions are granted.`);
            setIsLoading(false);
            setShowCameraModal(false);
        }
    };

    useEffect(() => {
        if (videoRef.current && videoRef.current.srcObject) {
            console.log("Video stream attached (useEffect):", videoRef.current.srcObject);
        }
    }, [showCameraModal]);

    const captureImage = () => {
        console.log("captureImage called");
        if (videoRef.current && canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;

            console.log("Video dimensions:", video.videoWidth, video.videoHeight);
            if (video.videoWidth === 0 || video.videoHeight === 0) {
                setError("Video dimensions are zero.  Ensure camera is properly initialized.");
                return;
            }
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            const context = canvas.getContext('2d');
            if (!context) {
                setError("Could not get canvas context");
                return;
            }
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            const imageDataUrl = canvas.toDataURL('image/jpeg');
            setImageUrl(imageDataUrl);

            closeCameraModal();

            classifyImage(canvas);
        } else {
            console.error("videoRef or canvasRef is null");
            setError("Could not capture image.  Check camera and app state.");
        }
    };

    const closeCameraModal = () => {
        stopCamera();
        setShowCameraModal(false);
        setCameraReady(false);
        setIsRecording(false);
        setRecordedChunks([]);
        console.log("closeCameraModal called");
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject;
            const tracks = stream.getTracks();
            tracks.forEach(track => {
                track.stop();
                console.log("Stopping track:", track.kind);
            });
            videoRef.current.srcObject = null;
            console.log("Camera stopped.");
        }
    };

    const resetApp = () => {
        stopCamera();
        setPredictions([]);
        setImageUrl(null);
        setMode('initial');
        setError(null);
        setIsRecording(false);
        setRecordedChunks([]);
    };

    useEffect(() => {
        return () => {
            stopCamera();
        };
    }, []);

    const handleStartRecording = () => {
        if (!videoRef.current || !videoRef.current.srcObject) {
            setError("No video stream available to record.");
            return;
        }

        setIsRecording(true);
        setRecordedChunks([]);
        const stream = videoRef.current.srcObject;
        mediaRecorderRef.current = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });

        mediaRecorderRef.current.ondataavailable = (event) => {
            if (event.data.size > 0) {
                setRecordedChunks(prev => [...prev, event.data]);
            }
        };

        mediaRecorderRef.current.onstop = () => {
            console.log("MediaRecorder stopped");
        };

        mediaRecorderRef.current.start();
        console.log("MediaRecorder started");
    };

    const handleStopRecording = async () => {
        setIsRecording(false);
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
        }
    };

    useEffect(() => {
        if (!isRecording && recordedChunks.length > 0) {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            setImageUrl(url);
            console.log("Recording stopped, data available:", url);
            classifyImage(canvasRef.current);
        }
    }, [isRecording, recordedChunks]);


    const CameraModal = () => {
        if (!showCameraModal) return null;

        return (
            <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg overflow-hidden shadow-xl w-full max-w-3xl">
                    <div className="p-4 bg-gray-100 border-b flex justify-between items-center">
                        <h3 className="text-lg font-medium">Camera Capture</h3>
                        <button
                            onClick={closeCameraModal}
                            className="text-gray-500 hover:text-gray-700"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </button>
                    </div>

                    <div className="relative bg-black">
                        <video
                            ref={videoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-64 md:h-96 object-cover"
                            style={{ display: 'block' }}
                        />
                        <canvas ref={canvasRef} className="hidden" />

                        {showCameraModal && isLoading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-70">
                                <div className="text-white text-center">
                                    <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-white mx-auto mb-3"></div>
                                    <p>Initializing camera...</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="p-4 bg-gray-100 border-t flex justify-center space-x-4">
                        {isRecording && (
                            <button
                                onClick={handleStopRecording}
                                className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-6 rounded-lg"
                            >
                                Stop Recording
                            </button>
                        )}
                        <button
                            onClick={captureImage}
                            className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-6 rounded-lg"
                        >
                            Capture Image
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderInitialScreen = () => (
        <div className="flex flex-col space-y-6 items-center justify-center py-12">
            <h2 className="text-2xl font-bold text-center">Choose an Option</h2>
            <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-6">
                <button
                    onClick={openCameraModal}
                    className="bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg flex items-center justify-center"
                >
                    <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 0 001.664-.89l.812-1.22A2 0 0110.07 4h3.86a2 0 011.664.89l.812 1.22A2 0 0018.07 7H19a2 0 012 2v9a2 0 01-2 2H5a2 0 01-2-2V9z"></path>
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

    const renderResultView = () => {
        return (
            <div className="flex flex-col space-y-4">
                {imageUrl && (
                    <div className="relative rounded-lg overflow-hidden">
                        <video
                            src={imageUrl}
                            controls
                            className="w-full h-auto"
                        />

                        {isLoading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-blue-300 bg-opacity-50">
                                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-500"></div>
                            </div>
                        )}
                    </div>
                )}

                {renderResults()}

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
    }

    const renderResults = () => {
        if (predictions.length === 0) return null;

        const prediction = predictions[0];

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
            {mode === 'result' && renderResultView()}
            <CameraModal />
        </div>
    );
};

export default SmartWasteClassifier;
