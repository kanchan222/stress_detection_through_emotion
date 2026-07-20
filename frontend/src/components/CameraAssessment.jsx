import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Webcam from "react-webcam";
import {
  submitCameraAssessment,
  submitStreamAssessment,
} from "../services/api";

const CameraAssessment = () => {
  const navigate = useNavigate();
  const webcamRef = useRef(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [stressLevel, setStressLevel] = useState(null);
  const [frames, setFrames] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [expandedEmotion, setExpandedEmotion] = useState(null);
  const initialCameraSupported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);
  const [cameraReady, setCameraReady] = useState(initialCameraSupported);
  const [cameraStatus, setCameraStatus] = useState(
    initialCameraSupported
      ? "Waiting for camera access"
      : "Camera access is not supported in this browser",
  );
  const [cameraKey, setCameraKey] = useState(0);
  const [cameraRequesting, setCameraRequesting] = useState(false);
  const streamInterval = useRef(null);
  const startTime = useRef(null);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [sessionSeconds, setSessionSeconds] = useState(0);

  // Update current time every second
  useEffect(() => {
    const clockTimer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(clockTimer);
  }, []);

  // Update session duration every second
  useEffect(() => {
    const sessionTimer = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(sessionTimer);
  }, []);

  const formatDuration = (totalSeconds) => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  };

  const requestCameraAccess = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraReady(false);
      setCameraStatus("Camera access is not supported in this browser");
      setError(
        "Your browser does not support camera access. Please try Chrome or Edge.",
      );
      return false;
    }

    const isSecureContext =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";

    if (!isSecureContext) {
      setCameraReady(false);
      setCameraStatus("Camera must be used over localhost or HTTPS");
      setError("Please open this app on localhost or HTTPS to use the camera.");
      return false;
    }

    setCameraRequesting(true);
    setError("");
    setCameraStatus("Requesting camera access...");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: 640,
          height: 480,
        },
        audio: false,
      });

      stream.getTracks().forEach((track) => track.stop());
      setCameraReady(true);
      setCameraStatus("Camera ready");
      setCameraKey((prev) => prev + 1);
      return true;
    } catch (err) {
      setCameraReady(false);
      setCameraStatus("Camera access denied");
      const message =
        err?.name === "NotAllowedError"
          ? "Camera access was denied. Please allow camera access and try again."
          : "Unable to start the camera. Please check your browser settings and try again.";
      setError(message);
      return false;
    } finally {
      setCameraRequesting(false);
    }
  };

  const getEmotionDetailsFallback = (emotionsData) => {
    if (!emotionsData) return [];
    if (emotionsData.all_details && emotionsData.all_details.length > 0) {
      return emotionsData.all_details;
    }

    const all = emotionsData.all || {};
    const emotion_scores = {
      angry: 80,
      fear: 75,
      sad: 65,
      disgust: 55,
      surprise: 40,
      neutral: 25,
      happy: 10,
    };
    const emotion_icons = {
      happy: "😊",
      sad: "😢",
      angry: "😠",
      surprise: "😮",
      fear: "😨",
      disgust: "🤢",
      neutral: "😐",
    };
    const emotion_colors = {
      happy: "#4CAF50",
      sad: "#2196F3",
      angry: "#F44336",
      surprise: "#FF9800",
      fear: "#9C27B0",
      disgust: "#795548",
      neutral: "#9E9E9E",
    };
    const emotion_descriptions = {
      happy: "You appear to be in a positive, relaxed emotional state.",
      sad: "Sadness or low mood detected. You might be feeling down or reflective.",
      angry: "Anger or frustration detected.",
      surprise: "Surprise or sudden stimulation detected.",
      fear: "Fear or anxiety detected.",
      disgust: "Disgust or discomfort detected.",
      neutral:
        "Neutral emotional state detected. This indicates a calm, balanced state.",
    };
    const emotion_recommendations = {
      happy: "Maintain your healthy routine. Continue practicing good habits!",
      sad: "Talk to friends, listen to music, and take a short walk. Consider journaling your feelings.",
      fear: "Practice deep breathing and relaxation exercises. Try the 4-7-8 breathing technique.",
      angry:
        "Take a break and perform breathing exercises. Count to 10 before reacting.",
      disgust:
        "Take a moment to reflect. Step away from the situation if needed.",
      surprise:
        "Take a moment to process. Practice grounding techniques if overwhelmed.",
      neutral:
        "Continue maintaining your balanced state. Practice mindfulness to stay centered.",
    };

    return Object.keys(emotion_icons)
      .map((emotion) => {
        const prob =
          all[emotion] !== undefined
            ? all[emotion]
            : emotion === emotionsData.dominant
              ? emotionsData.confidence
              : 0.05;
        const stressScore = emotion_scores[emotion] || 30;
        let stressLevel = "Low";
        if (stressScore >= 65) stressLevel = "Severe";
        else if (stressScore >= 45) stressLevel = "High";
        else if (stressScore >= 25) stressLevel = "Moderate";

        return {
          name: emotion,
          label: emotion.charAt(0).toUpperCase() + emotion.slice(1),
          probability: prob,
          probability_percent: prob * 100,
          stress_score: stressScore,
          stress_level: stressLevel,
          icon: emotion_icons[emotion],
          color: emotion_colors[emotion],
          description: emotion_descriptions[emotion],
          recommendation: emotion_recommendations[emotion],
        };
      })
      .sort((a, b) => b.probability - a.probability);
  };

  const captureFrame = async () => {
    if (!cameraReady) {
      const granted = await requestCameraAccess();
      if (!granted) {
        return null;
      }
    }

    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (!imageSrc) {
        setError(
          "Unable to capture a frame from the camera. Please try again.",
        );
        return null;
      }
      return imageSrc;
    }

    setError("Camera is unavailable. Please refresh the page and try again.");
    return null;
  };

  const handleSingleCapture = async () => {
    setIsCapturing(true);
    setLoading(true);
    setError("");
    setResult(null);
    setShowResults(false);
    startTime.current = Date.now();

    if (!cameraReady) {
      const granted = await requestCameraAccess();
      if (!granted) {
        setIsCapturing(false);
        setLoading(false);
        return;
      }
    }

    try {
      const image = await captureFrame();
      if (!image) {
        setError("Failed to capture image");
        setIsCapturing(false);
        setLoading(false);
        return;
      }

      const response = await submitCameraAssessment({ image });
      if (response.success) {
        setResult(response.data);
        setStressLevel(response.data.stress_level);
        setFaceDetected(true);
        setShowResults(true);
      } else {
        setError(response.error || "Analysis failed");
      }
    } catch (err) {
      setError(err?.error || err?.message || "An error occurred");
    } finally {
      setIsCapturing(false);
      setLoading(false);
    }
  };

  const startStreaming = async () => {
    setIsStreaming(true);
    setLoading(true);
    setError("");
    setResult(null);
    setShowResults(false);
    setFrames([]);
    startTime.current = Date.now();

    if (!cameraReady) {
      const granted = await requestCameraAccess();
      if (!granted) {
        setLoading(false);
        setIsStreaming(false);
        return;
      }
    }

    let capturedFrames = [];
    let captureCount = 0;
    const maxFrames = 10;

    streamInterval.current = setInterval(async () => {
      if (captureCount >= maxFrames) {
        try {
          const response = await submitStreamAssessment({
            frames: capturedFrames,
          });
          if (response.success) {
            setResult(response.data);
            setStressLevel(response.data.stress_level);
            setFaceDetected(true);
            setShowResults(true);
          }
        } catch (err) {
          setError(err?.error || err?.message || "Stream analysis failed");
        }
        setLoading(false);
        setIsStreaming(false);
        clearInterval(streamInterval.current);
        return;
      }

      const image = await captureFrame();
      if (image) {
        capturedFrames.push(image);
        setFrames((prev) => [...prev, image]);
        captureCount++;
      }
    }, 500);
  };

  const stopStreaming = () => {
    if (streamInterval.current) {
      clearInterval(streamInterval.current);
      setIsStreaming(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (streamInterval.current) {
        clearInterval(streamInterval.current);
      }
    };
  }, []);

  const getStressLevelBg = (level) => {
    const colors = {
      Low: "bg-emerald-50 text-emerald-700 border-emerald-200",
      Moderate: "bg-amber-50 text-amber-700 border-amber-200",
      High: "bg-rose-50 text-rose-700 border-rose-200",
      Severe: "bg-red-50 text-red-800 border-red-200",
    };
    return colors[level] || "bg-gray-50 text-gray-700 border-gray-200";
  };

  const getStressLevelIcon = (level) => {
    const icons = {
      Low: "😊",
      Moderate: "😐",
      High: "😰",
      Severe: "😫",
    };
    return icons[level] || "❓";
  };

  const getScoreColor = (score) => {
    if (score < 25) return "text-emerald-600";
    if (score < 45) return "text-amber-600";
    if (score < 65) return "text-rose-600";
    return "text-red-700";
  };

  const getScoreRingColor = (score) => {
    if (score < 25) return "stroke-emerald-500";
    if (score < 45) return "stroke-amber-500";
    if (score < 65) return "stroke-rose-500";
    return "stroke-red-700";
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-white to-indigo-50/30 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
                Stress & Emotion Analysis
              </h1>
              <p className="mt-1 text-slate-500">
                Real-time facial expression analysis powered by AI
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1.5"></span>
                Live
              </span>
              <button
                onClick={() => navigate("/")}
                className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
              >
                ← Back to Dashboard
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Camera Section - 3 columns */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200/60 overflow-hidden">
              <div className="p-5 border-b border-slate-200/60">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center">
                      <span className="text-sm">📷</span>
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        Camera Feed
                      </h2>
                      <p className="text-xs text-slate-500">{cameraStatus}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isStreaming && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                        <span className="w-1.5 h-1.5 bg-rose-500 rounded-full mr-1.5 animate-pulse"></span>
                        Recording
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                        faceDetected
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-50 text-slate-500 border-slate-200"
                      }`}
                    >
                      {faceDetected ? "✓ Face Detected" : "Detecting..."}
                    </span>
                  </div>
                </div>
              </div>

              <div className="relative bg-slate-900 overflow-hidden">
                {/* HUD Overlay for Live Stats */}
                <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap gap-2 items-center justify-between pointer-events-none">
                  {/* Left stats: Time & Duration */}
                  <div className="flex gap-2">
                    <div className="bg-slate-900/85 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-lg text-white text-[11px] font-mono flex items-center gap-1.5 shadow-lg">
                      <span className="text-indigo-400">🕒</span>
                      {currentTime.toLocaleTimeString()}
                    </div>
                    <div className="bg-slate-900/85 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-lg text-white text-[11px] font-mono flex items-center gap-1.5 shadow-lg">
                      <span className="text-emerald-400">⏱️</span>
                      Duration: {formatDuration(sessionSeconds)}
                    </div>
                  </div>

                  {/* Right stats: Overall Stress Status */}
                  <div className="bg-slate-900/85 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-lg text-white text-[11px] font-semibold flex items-center gap-1.5 shadow-lg">
                    <span>Stress Status:</span>
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        result?.stress_status === "STRESSED"
                          ? "text-rose-400 font-bold"
                          : result?.stress_status === "NOT STRESSED"
                            ? "text-emerald-400 font-bold"
                            : "text-slate-400"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          result?.stress_status === "STRESSED"
                            ? "bg-rose-500 animate-pulse"
                            : result?.stress_status === "NOT STRESSED"
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                        }`}
                      />
                      {result?.stress_status || "INITIALIZING"}
                    </span>
                  </div>
                </div>

                <Webcam
                  key={cameraKey}
                  ref={webcamRef}
                  audio={false}
                  screenshotFormat="image/jpeg"
                  screenshotQuality={0.92}
                  playsInline
                  onUserMedia={() => {
                    setCameraReady(true);
                    setCameraStatus("Camera ready");
                    setError("");
                  }}
                  onUserMediaError={() => {
                    setCameraReady(false);
                    setCameraStatus("Camera access denied");
                    setError(
                      "Camera access was denied. Please allow camera access and try again.",
                    );
                  }}
                  videoConstraints={{
                    width: 640,
                    height: 480,
                    facingMode: "user",
                  }}
                  className="w-full h-auto"
                />

                {!faceDetected && !loading && !result && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="relative">
                      <div className="w-40 h-40 border-2 border-white/20 rounded-full animate-pulse"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-white/40 text-sm font-medium">
                          Face Detection
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {stressLevel && (
                  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
                    <div
                      className={`px-4 py-2 rounded-full text-sm font-semibold shadow-lg backdrop-blur-sm flex items-center gap-2 border ${
                        stressLevel === "Low"
                          ? "bg-emerald-500/90 text-white border-emerald-400"
                          : stressLevel === "Moderate"
                            ? "bg-amber-500/90 text-white border-amber-400"
                            : stressLevel === "High"
                              ? "bg-rose-500/90 text-white border-rose-400"
                              : "bg-red-700/90 text-white border-red-600"
                      }`}
                    >
                      <span>{getStressLevelIcon(stressLevel)}</span>
                      Stress: {stressLevel}
                    </div>
                  </div>
                )}

                {loading && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                    <div className="text-center">
                      <div className="relative">
                        <div className="w-14 h-14 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                      </div>
                      <p className="mt-3 text-white/90 text-sm font-medium">
                        {isStreaming ? "Analyzing stream..." : "Processing..."}
                      </p>
                      <p className="text-white/50 text-xs mt-1">
                        {isStreaming ? "Capturing frames" : "Please wait"}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="p-4 bg-slate-50/50 border-t border-slate-200/60">
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSingleCapture}
                    disabled={loading || isStreaming || isCapturing}
                    className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow flex items-center justify-center gap-2"
                  >
                    {loading && !isStreaming ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <span>📸</span>
                    )}
                    {loading && !isStreaming
                      ? "Analyzing..."
                      : isCapturing
                        ? "Capturing..."
                        : "Capture & Analyze"}
                  </button>

                  <button
                    onClick={startStreaming}
                    disabled={loading || isStreaming}
                    className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-800 disabled:bg-slate-500 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow flex items-center justify-center gap-2"
                  >
                    {isStreaming ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <span>▶</span>
                    )}
                    {isStreaming ? "Analyzing..." : "Start Stream"}
                  </button>

                  {isStreaming && (
                    <button
                      onClick={stopStreaming}
                      className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium rounded-lg transition-all duration-200 shadow-sm hover:shadow flex items-center justify-center gap-2"
                    >
                      <span>■</span> Stop
                    </button>
                  )}
                </div>

                {error && (
                  <div className="mt-3 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-lg text-sm flex items-start gap-2">
                    <span className="text-rose-400">⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                {!cameraReady && (
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={requestCameraAccess}
                      disabled={cameraRequesting}
                      className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      {cameraRequesting ? "Requesting..." : "Enable Camera"}
                    </button>
                  </div>
                )}

                {frames.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-slate-600">
                        Captured Frames ({frames.length})
                      </span>
                      <span className="text-xs text-slate-400">
                        {isStreaming ? "Recording..." : "Complete"}
                      </span>
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {frames.slice(-5).map((frame, index) => (
                        <img
                          key={index}
                          src={frame}
                          alt={`Frame ${index + 1}`}
                          className="w-16 h-12 object-cover rounded-md border border-slate-200 hover:border-indigo-400 transition-colors"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Results Section - 2 columns */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200/60 h-full min-h-125">
              {showResults && result ? (
                <div className="p-5 space-y-4 max-h-150 overflow-y-auto custom-scrollbar">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 flex items-center justify-center text-xs">
                        📊
                      </span>
                      Analysis Results
                    </h3>
                    <span className="text-xs text-slate-400">
                      {new Date().toLocaleTimeString()}
                    </span>
                  </div>

                  {/* Stress Score */}
                  <div className="bg-linear-to-br from-slate-50 to-slate-100/50 rounded-xl p-5 text-center border border-slate-200/60">
                    <div className="relative inline-block">
                      <svg className="w-28 h-28 transform -rotate-90">
                        <circle
                          className="text-slate-200"
                          strokeWidth="6"
                          stroke="currentColor"
                          fill="transparent"
                          r="50"
                          cx="56"
                          cy="56"
                        />
                        <circle
                          className={`${getScoreRingColor(result.stress_score)} transition-all duration-1000`}
                          strokeWidth="6"
                          strokeDasharray={2 * Math.PI * 50}
                          strokeDashoffset={
                            2 * Math.PI * 50 * (1 - result.stress_score / 100)
                          }
                          strokeLinecap="round"
                          stroke="currentColor"
                          fill="transparent"
                          r="50"
                          cx="56"
                          cy="56"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span
                          className={`text-2xl font-bold ${getScoreColor(result.stress_score)}`}
                        >
                          {result.stress_score}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          Stress Score
                        </span>
                      </div>
                    </div>
                    <div className="mt-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${getStressLevelBg(result.stress_level)}`}
                      >
                        {getStressLevelIcon(result.stress_level)}
                        {result.stress_level}
                      </span>
                    </div>
                  </div>

                  {/* Emotion Analysis */}
                  {result.emotions && (
                    <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-200/60">
                      <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <span>🎭</span> 7 Emotions & Stress Breakdown
                      </h4>

                      <div className="text-center mb-5 bg-white p-3 rounded-lg border border-slate-100 shadow-sm">
                        <span className="text-xs text-slate-400 font-medium block uppercase tracking-wider mb-1">
                          Dominant State
                        </span>
                        <div
                          className="text-4xl mb-1"
                          style={{
                            color: result.emotions.dominant_color || "#94A3B8",
                          }}
                        >
                          {result.emotions.dominant_icon || "❓"}
                        </div>
                        <p className="text-base font-bold text-slate-900">
                          {result.emotions.dominant?.charAt(0).toUpperCase() +
                            result.emotions.dominant?.slice(1) || "Neutral"}
                        </p>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          Confidence:{" "}
                          {(result.emotions.confidence * 100).toFixed(1)}%
                        </p>
                      </div>

                      <div className="space-y-3">
                        {getEmotionDetailsFallback(result.emotions).map(
                          (emotionData) => {
                            const isExpanded =
                              expandedEmotion === emotionData.name;
                            return (
                              <div
                                key={emotionData.name}
                                className={`bg-white rounded-lg border transition-all duration-200 ${
                                  isExpanded
                                    ? "border-indigo-400 ring-2 ring-indigo-50 shadow-md"
                                    : "border-slate-100 hover:border-slate-200 shadow-sm"
                                }`}
                              >
                                {/* Main Emotion Row */}
                                <div
                                  onClick={() =>
                                    setExpandedEmotion(
                                      isExpanded ? null : emotionData.name,
                                    )
                                  }
                                  className="p-3 flex items-center justify-between cursor-pointer select-none"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className="w-8 h-8 rounded-full flex items-center justify-center text-lg"
                                      style={{
                                        backgroundColor: `${emotionData.color}15`,
                                        color: emotionData.color,
                                      }}
                                    >
                                      {emotionData.icon}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-slate-900">
                                          {emotionData.label}
                                        </span>
                                        <span className="text-[10px] font-medium text-slate-500">
                                          (
                                          {(
                                            emotionData.probability * 100
                                          ).toFixed(0)}
                                          %)
                                        </span>
                                      </div>
                                      <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                                        <div
                                          className="h-full rounded-full transition-all duration-500"
                                          style={{
                                            width: `${emotionData.probability * 100}%`,
                                            backgroundColor: emotionData.color,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-slate-400 text-[10px]">
                                      {isExpanded ? "▲" : "▼"}
                                    </span>
                                  </div>
                                </div>

                                {/* Expanded Details */}
                                {isExpanded && (
                                  <div className="px-3 pb-3 pt-2 border-t border-slate-50 bg-slate-50/30 rounded-b-lg space-y-2">
                                    <div>
                                      <p className="text-[11px] font-semibold text-slate-700">
                                        Emotion Detail:
                                      </p>
                                      <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">
                                        {emotionData.description}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-[11px] font-semibold text-indigo-700 flex items-center gap-1">
                                        <span>💡</span> Recommended Action:
                                      </p>
                                      <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5 font-medium">
                                        {emotionData.recommendation}
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                  {/* Metric Scores */}
                  {result.metric_scores && (
                    <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-200/60">
                      <h4 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                        <span>📊</span> Stress Metrics
                      </h4>
                      <div className="space-y-2">
                        {Object.entries(result.metric_scores)
                          .slice(0, 4)
                          .map(([key, value]) => (
                            <div
                              key={key}
                              className="flex items-center justify-between"
                            >
                              <span className="text-xs text-slate-600 capitalize">
                                {key.replace(/_/g, " ")}
                              </span>
                              <div className="flex items-center gap-2">
                                <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-1000 ${
                                      value < 0.3
                                        ? "bg-emerald-500"
                                        : value < 0.6
                                          ? "bg-amber-500"
                                          : "bg-rose-500"
                                    }`}
                                    style={{ width: `${value * 100}%` }}
                                  />
                                </div>
                                <span className="text-[10px] font-medium text-slate-600 w-8 text-right">
                                  {Math.round(value * 100)}%
                                </span>
                              </div>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={handleSingleCapture}
                      className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>🔄</span> New Analysis
                    </button>
                    <button
                      onClick={() => navigate("/")}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>📊</span> Dashboard
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-8">
                  <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-indigo-100 to-indigo-50 flex items-center justify-center mb-4">
                    <span className="text-3xl">📸</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-700">
                    Ready for Analysis
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 max-w-xs">
                    Capture an image or start streaming to analyze stress and
                    emotions
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 justify-center">
                    <span className="px-2.5 py-1 bg-slate-100 rounded-full text-[10px] text-slate-600">
                      Face Detection
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 rounded-full text-[10px] text-slate-600">
                      Emotion AI
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 rounded-full text-[10px] text-slate-600">
                      Real-time
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-400">
            Your privacy is important. All analysis is processed in real-time
            and not stored.
          </p>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
};

export default CameraAssessment;
