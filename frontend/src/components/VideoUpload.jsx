// // ========== frontend/src/components/VideoUpload.jsx ==========
// import React, { useState } from "react";
// import axios from "axios";
// import { useNavigate } from "react-router-dom";

// const VideoUpload = () => {
//   const navigate = useNavigate();
//   const [file, setFile] = useState(null);
//   const [uploading, setUploading] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const [analysisId, setAnalysisId] = useState(null);
//   const [status, setStatus] = useState("");
//   const [error, setError] = useState("");

//   // Handle file selection
//   const handleFileChange = (e) => {
//     const selectedFile = e.target.files[0];
//     if (selectedFile) {
//       const validTypes = [
//         "video/mp4",
//         "video/webm",
//         "video/avi",
//         "video/mov",
//         "video/mkv",
//       ];
//       if (!validTypes.includes(selectedFile.type)) {
//         setError("Please upload MP4, WebM, AVI, or MOV file");
//         return;
//       }
//       if (selectedFile.size > 500 * 1024 * 1024) {
//         setError("File size must be less than 500MB");
//         return;
//       }
//       setFile(selectedFile);
//       setError("");
//     }
//   };

//   // Handle drag and drop
//   const handleDrop = (e) => {
//     e.preventDefault();
//     const droppedFile = e.dataTransfer.files[0];
//     if (droppedFile) {
//       const validTypes = [
//         "video/mp4",
//         "video/webm",
//         "video/avi",
//         "video/mov",
//         "video/mkv",
//       ];
//       if (!validTypes.includes(droppedFile.type)) {
//         setError("Please upload MP4, WebM, AVI, or MOV file");
//         return;
//       }
//       if (droppedFile.size > 500 * 1024 * 1024) {
//         setError("File size must be less than 500MB");
//         return;
//       }
//       setFile(droppedFile);
//       setError("");
//     }
//   };

//   const handleDragOver = (e) => {
//     e.preventDefault();
//   };

//   // Upload and analyze video
//   const handleUpload = async () => {
//     if (!file) {
//       setError("Please select a video file");
//       return;
//     }

//     setUploading(true);
//     setProgress(0);
//     setStatus("Uploading video...");
//     setError("");

//     const formData = new FormData();
//     formData.append("video", file);

//     try {
//       const uploadRes = await axios.post("/api/upload-video", formData, {
//         headers: {
//           "Content-Type": "multipart/form-data",
//           Authorization: `Bearer ${localStorage.getItem("access_token")}`,
//         },
//         onUploadProgress: (progressEvent) => {
//           const percentCompleted = Math.round(
//             (progressEvent.loaded * 100) / progressEvent.total,
//           );
//           setProgress(percentCompleted);
//         },
//       });

//       const { upload_id } = uploadRes.data;
//       setStatus("Video uploaded! Starting analysis...");

//       const analysisRes = await axios.post(
//         `/api/analyze-video/${upload_id}`,
//         {},
//         {
//           headers: {
//             Authorization: `Bearer ${localStorage.getItem("access_token")}`,
//           },
//         },
//       );

//       const { analysis_id } = analysisRes.data;
//       setAnalysisId(analysis_id);

//       pollAnalysisStatus(analysis_id);
//     } catch (error) {
//       console.error("Upload error:", error);
//       setError(
//         error.response?.data?.error || "Failed to upload or analyze video",
//       );
//       setUploading(false);
//     }
//   };

//   // Poll analysis status
//   const pollAnalysisStatus = async (analysisId) => {
//     const interval = setInterval(async () => {
//       try {
//         const response = await axios.get(`/api/analysis-status/${analysisId}`, {
//           headers: {
//             Authorization: `Bearer ${localStorage.getItem("access_token")}`,
//           },
//         });

//         const { progress, status, completed } = response.data;

//         setProgress(progress);
//         setStatus(status);

//         if (completed) {
//           clearInterval(interval);
//           setUploading(false);
//           navigate(`/report/${analysisId}`);
//         }
//       } catch (error) {
//         console.error("Status check error:", error);
//         clearInterval(interval);
//         setUploading(false);
//         setError("Failed to get analysis status");
//       }
//     }, 2000);
//   };

//   // Format file size
//   const formatFileSize = (bytes) => {
//     if (bytes === 0) return "0 Bytes";
//     const k = 1024;
//     const sizes = ["Bytes", "KB", "MB", "GB"];
//     const i = Math.floor(Math.log(bytes) / Math.log(k));
//     return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
//   };

//   return (
//     <div className="min-h-screen bg-gray-50 py-8 px-4">
//       <div className="max-w-4xl mx-auto">
//         {/* Header */}
//         <div className="flex items-center justify-between mb-8">
//           <div>
//             <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
//               📹 Video Stress Analysis
//             </h1>
//             <p className="mt-1 text-gray-500">
//               Upload a recorded exam video for automated stress detection and
//               analysis
//             </p>
//           </div>
//           <button
//             onClick={() => navigate("/")}
//             className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
//           >
//             ← Back to Dashboard
//           </button>
//         </div>

//         {/* Main Card */}
//         <div className="bg-white rounded-2xl shadow-lg border border-gray-200/60 overflow-hidden">
//           <div className="p-6 border-b border-gray-200/60">
//             <div className="flex items-center gap-3">
//               <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
//                 <span className="text-lg">📹</span>
//               </div>
//               <div>
//                 <h2 className="text-sm font-semibold text-gray-900">
//                   Upload Exam Video
//                 </h2>
//                 <p className="text-xs text-gray-500">
//                   Supported formats: MP4, WebM, AVI, MOV (Max 500MB)
//                 </p>
//               </div>
//             </div>
//           </div>

//           <div className="p-6">
//             {/* Error Message */}
//             {error && (
//               <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
//                 <span className="text-red-400">⚠️</span>
//                 <span>{error}</span>
//               </div>
//             )}

//             {/* Drop Zone */}
//             <div
//               onDrop={handleDrop}
//               onDragOver={handleDragOver}
//               className={`
//                 border-2 border-dashed rounded-xl p-12 text-center
//                 transition-all duration-300 cursor-pointer
//                 ${
//                   file
//                     ? "border-indigo-500 bg-indigo-50/50"
//                     : "border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/30"
//                 }
//               `}
//             >
//               {!file ? (
//                 <>
//                   <div className="text-6xl mb-4">📤</div>
//                   <p className="text-gray-700 font-medium text-lg">
//                     Drag & drop your video here
//                   </p>
//                   <p className="text-sm text-gray-400 mt-1">
//                     or click to browse files
//                   </p>
//                   <input
//                     type="file"
//                     accept="video/*"
//                     onChange={handleFileChange}
//                     className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
//                   />
//                 </>
//               ) : (
//                 <div className="flex items-center gap-4">
//                   <div className="text-5xl">
//                     {file.type.includes("mp4")
//                       ? "🎬"
//                       : file.type.includes("webm")
//                         ? "🎥"
//                         : "📹"}
//                   </div>
//                   <div className="flex-1 text-left">
//                     <p className="font-semibold text-gray-900 text-lg">
//                       {file.name}
//                     </p>
//                     <p className="text-sm text-gray-500">
//                       {formatFileSize(file.size)}
//                     </p>
//                   </div>
//                   <button
//                     onClick={(e) => {
//                       e.stopPropagation();
//                       setFile(null);
//                     }}
//                     className="text-gray-400 hover:text-red-500 text-2xl p-2 transition-colors"
//                   >
//                     ✕
//                   </button>
//                 </div>
//               )}
//             </div>

//             {/* Upload Button */}
//             <button
//               onClick={handleUpload}
//               disabled={!file || uploading}
//               className={`
//                 w-full py-3.5 rounded-lg font-semibold mt-6
//                 transition-all duration-200 flex items-center justify-center gap-2
//                 ${
//                   !file || uploading
//                     ? "bg-gray-300 text-gray-500 cursor-not-allowed"
//                     : "bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg hover:-translate-y-0.5 text-white"
//                 }
//               `}
//             >
//               {uploading ? (
//                 <>
//                   <svg
//                     className="animate-spin h-5 w-5 text-white"
//                     xmlns="http://www.w3.org/2000/svg"
//                     fill="none"
//                     viewBox="0 0 24 24"
//                   >
//                     <circle
//                       className="opacity-25"
//                       cx="12"
//                       cy="12"
//                       r="10"
//                       stroke="currentColor"
//                       strokeWidth="4"
//                     ></circle>
//                     <path
//                       className="opacity-75"
//                       fill="currentColor"
//                       d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
//                     ></path>
//                   </svg>
//                   Processing... {progress}%
//                 </>
//               ) : (
//                 <>
//                   <span>🚀</span>
//                   Analyze Video
//                 </>
//               )}
//             </button>

//             {/* Progress Bar */}
//             {uploading && (
//               <div className="mt-4">
//                 <div className="flex items-center justify-between mb-2">
//                   <span className="text-sm text-gray-600">{status}</span>
//                   <span className="text-sm font-medium text-indigo-600">
//                     {progress}%
//                   </span>
//                 </div>
//                 <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
//                   <div
//                     className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300 ease-out"
//                     style={{ width: `${progress}%` }}
//                   />
//                 </div>
//               </div>
//             )}
//           </div>
//         </div>

//         {/* Features Grid */}
//         <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
//           {[
//             {
//               icon: "📊",
//               title: "Stress Timeline",
//               desc: "Visual stress progression over time",
//             },
//             {
//               icon: "🎭",
//               title: "Emotion Analysis",
//               desc: "Distribution of detected emotions",
//             },
//             {
//               icon: "📈",
//               title: "Peak Detection",
//               desc: "Identify high-stress moments",
//             },
//             {
//               icon: "📄",
//               title: "PDF Report",
//               desc: "Download comprehensive analysis",
//             },
//           ].map((feature, index) => (
//             <div
//               key={index}
//               className="bg-white rounded-xl p-5 text-center shadow-md border border-gray-200/60 hover:shadow-lg transition-shadow"
//             >
//               <div className="text-4xl mb-3">{feature.icon}</div>
//               <h4 className="font-semibold text-gray-900 text-sm">
//                 {feature.title}
//               </h4>
//               <p className="text-xs text-gray-500 mt-1">{feature.desc}</p>
//             </div>
//           ))}
//         </div>

//         {/* Footer */}
//         <div className="mt-6 text-center">
//           <p className="text-xs text-gray-400">
//             🔒 Your video is processed securely and not stored permanently
//           </p>
//           <p className="text-xs text-gray-400 mt-1">
//             Supported formats: MP4, WebM, AVI, MOV • Maximum size: 500MB
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default VideoUpload;
