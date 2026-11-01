# 🎭 PhotoBooth: AI Face Attribute & Expression Analysis App

[![Node.js Version](https://img.shields.io/badge/Node.js-18.x%20%7C%2020.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.18.2-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Microsoft Azure](https://img.shields.io/badge/Microsoft_Azure-Face_API_&_Blob_Storage-0078D4?logo=microsoftazure&logoColor=white)](https://azure.microsoft.com/)
[![TensorFlow / face-api.js](https://img.shields.io/badge/Client_AI-face--api.js_0.22.2-FF6F00?logo=tensorflow&logoColor=white)](https://github.com/justadudewhohacks/face-api.js)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Deployment: Vercel](https://img.shields.io/badge/Deployment-Vercel-black?logo=vercel&logoColor=white)](https://vercel.com/)

An interactive, privacy-first web application combining **client-side computer vision (face-api.js / TensorFlow.js)** and **cloud-based cognitive services (Microsoft Azure AI Face API)** to perform real-time facial attribute inspection, expression classification, and image quality diagnostics.

Built as an educational and technical demonstration aligned with the **Microsoft AI-900: Azure AI Fundamentals** curriculum, this system showcases hybrid edge/cloud computing while upholding strict **Responsible AI** and zero-persistence privacy guarantees.

---

## 📑 Table of Contents

1. [Project Overview](#-project-overview)
2. [Technology Stack](#-technology-stack)
3. [Implemented Features](#-implemented-features)
4. [System Architecture](#-system-architecture)
5. [Application Workflow](#-application-workflow)
6. [Frontend Architecture](#-frontend-architecture)
7. [Backend Architecture](#-backend-architecture)
8. [API Documentation](#-api-documentation)
9. [AI & Computer Vision Implementation](#-ai--computer-vision-implementation)
10. [Data Flow & Sequence Models](#-data-flow--sequence-models)
11. [Security, Privacy & Responsible AI](#-security-privacy--responsible-ai)
12. [Project Folder Structure](#-project-folder-structure)
13. [Installation & Setup](#-installation--setup)
14. [Deployment](#-deployment)
15. [Error Handling & Troubleshooting](#-error-handling--troubleshooting)
16. [Limitations](#-limitations)
17. [Future Scope](#-future-scope)
18. [Conclusion](#-conclusion)
19. [Contributors](#-contributors)

---

## 🌟 Project Overview

### Description
The **PhotoBooth Attribute and Emotion Analysis App** is a responsive web application that detects faces in photos (via live webcam stream or uploaded files) and presents detailed diagnostics on facial attributes, approximate age ranges, expression strength radar profiles, eyewear, head pose angles, and photo lighting quality.

### Problem Statement
Traditional computer vision applications frequently compromise user privacy by transmitting raw user photos to persistent cloud servers or biometric facial identification databases. Moreover, following Microsoft's Responsible AI governance updates in June 2023, cloud providers (including Azure Cognitive Services) deprecated facial emotion and demographic inference from general cloud APIs to prevent unethical profiling. Developers face the challenge of providing engaging, educational facial attribute analysis while strictly preventing biometric identification and avoiding persistent data storage.

### Proposed Solution
This project implements a **dual-pipeline hybrid architecture**:
1. **Client-Side Edge AI (face-api.js / TensorFlow.js):** Runs completely in the browser sandbox. It handles face bounding box detection, 68-point facial landmarks, approximate age estimation, gender probability, and a 7-factor expression breakdown without transmitting raw biometric points across the network.
2. **Cloud Cognitive Services (Azure AI Face API via Node.js/Express):** Inspects physical accessories (glasses, masks, headwear), 3-axis head pose (pitch, roll, yaw), and photographic quality metrics (blur, exposure, noise, recognition readiness) using ephemeral in-memory buffers or short-lived, immediately purged blob storage containers.
3. **Session-Enforced Consent & Ephemeral Memory Storage:** Images are held in memory (`multer.memoryStorage()`), never written to disk, and immediately scrubbed upon analysis completion.

### Main Objectives
- Demonstrate full-stack integration between browser JavaScript, Node.js middleware, and Microsoft Azure Cognitive Services.
- Showcase edge AI execution using TensorFlow.js pre-trained neural network weights.
- Illustrate compliance with the **Six Microsoft Responsible AI Principles**: Fairness, Reliability & Safety, Privacy & Security, Inclusiveness, Transparency, and Accountability.
- Provide automated fallback mechanics when cloud credentials or external networks are unavailable.

---

## 🛠 Technology Stack

| Category | Technology | Version | Purpose in this Application |
| :--- | :--- | :--- | :--- |
| **Frontend Core** | HTML5 / CSS3 / Vanilla JS | ES6+ | Semantic markup, custom dark-mode design system with CSS custom properties, and modular client-side logic without heavy frontend framework overhead. |
| **Edge Machine Learning** | [face-api.js](https://github.com/justadudewhohacks/face-api.js) | `0.22.2` | Browser-based deep learning library built on TensorFlow.js. Executes TinyFaceDetector, 68-point landmark detection, expression classification, and age/gender estimation directly on client GPU/CPU. |
| **Visualization** | [Chart.js](https://www.chartjs.org/) | CDN Latest | Generates dynamic 7-axis radar charts displaying expression percentages (Happy, Sad, Angry, Surprised, Fearful, Disgusted, Neutral). |
| **Backend Framework** | [Node.js](https://nodejs.org/) & [Express.js](https://expressjs.com/) | Express `^4.18.2` | Server runtime and minimal REST API handling static asset delivery, configuration health checks, payload validation, and secure proxying to Azure. |
| **File Handling** | [Multer](https://github.com/expressjs/multer) | `^1.4.5-lts.1` | Multipart/form-data upload parsing. Configured strictly with `multer.memoryStorage()` for volatile buffer manipulation with a 6 MB threshold. |
| **Cloud AI Service** | [Azure AI Face API](https://azure.microsoft.com/en-us/products/ai-services/ai-vision) | `v1.0` (REST) | Detects head pose, eyewear classification, accessories, occlusion, blur, exposure levels, and recognition quality attributes. |
| **Cloud Storage** | [@azure/storage-blob](https://www.npmjs.com/package/@azure/storage-blob) | `^12.17.0` | Azure SDK used to optionally upload transient block blobs when Face API requires a public URL, accompanied by immediate post-analysis deletion. |
| **HTTP Client** | [node-fetch](https://www.npmjs.com/package/node-fetch) | `^2.7.0` | Server-side HTTP client used by Express to dispatch authenticated binary and JSON requests to Azure Cognitive Services. |
| **Security & Config** | [dotenv](https://www.npmjs.com/package/dotenv) & [cors](https://www.npmjs.com/package/cors) | `^16.3.1` / `^2.8.5` | Environment variable isolation (protecting subscription keys) and Cross-Origin Resource Sharing control. |
| **Serverless Deployment** | [Vercel](https://vercel.com/) | Configuration v2 | Hosts the full-stack application as serverless Node.js lambda execution using `@vercel/node`. |

*(Note: `puppeteer` is listed in `package.json` dependencies from build/testing automation, but is not executed during core application runtime).*

---

## ✨ Implemented Features

### 1. Photo Capture & Input
- **Live Webcam Integration:** Real-time camera streaming via the browser's `navigator.mediaDevices.getUserMedia` API. Features horizontal mirroring (`scaleX(-1)`) to match user reflection, live frame capture to canvas, and seamless conversion into a `File` object.
- **Drag-and-Drop File Upload:** Custom drop zone with active drag-over visual feedback, file type checking, and keyboard accessibility (Enter/Space to trigger file picker).
- **File Browser Selection:** Native file browser support supporting JPEG, PNG, GIF, and BMP images up to 6 MB.
- **Client-Side Image Preview:** Instant rendering of selected images using `FileReader.readAsDataURL()`, with automatic bounding box alignment canvas overlays.

### 2. Client-Side Edge AI (face-api.js)
- **Face Detection:** Real-time detection using the lightweight `TinyFaceDetector` neural network model (416x416 input size, 0.45 score threshold).
- **Facial Landmark Mapping:** 68-point facial landmark coordinate mapping used for precise facial alignment and feature localization.
- **Age Estimation:** Approximates age displayed responsibly as a friendlier interval range ($\pm 5\text{ years}$, e.g., `21–31 years old`) to communicate statistical variance.
- **Gender Inference:** Binary classification with internal confidence metrics.
- **Expression Classification:** Categorizes facial muscle configuration into 7 categories (Happy, Sad, Angry, Surprised, Fearful, Disgusted, Neutral), calculating the dominant expression and percentage scores.
- **Radar Chart Visualization:** Visual rendering of expression intensity using Chart.js radar charts.
- **Canvas Bounding Box Overlays:** Custom neon bounding boxes drawn with glow effects (`ctx.shadowBlur = 15`), indexed labels, and auto-scaled canvas coordinates.

### 3. Cloud-Based Cognitive Analysis (Azure AI Face API)
- **Eyewear Classification:** Identifies `NoGlasses`, `ReadingGlasses`, `Sunglasses`, or `SwimmingGoggles`.
- **Accessories & Occlusion:** Detects presence of headwear, masks, or glasses with respective confidence ratings.
- **3D Head Pose Diagnostics:** Computes Yaw (rotation), Pitch (up/down), and Roll (tilt) angles, formatted into intuitive orientations (*"Facing forward"*, *"Turned side"*, *"Tilted"*, *"Looking up/down"*).
- **Photographic Quality Metrics:**
  - *Sharpness / Blur:* Levels mapped from `low` (Great), `medium` (Moderate), to `high`.
  - *Lighting / Exposure:* Levels categorized into `goodExposure` (Well Lit), `underExposure` (Too Dark), and `overExposure` (Too Bright).
  - *Noise Assessment:* Identifies sensor noise levels.
  - *Quality for Recognition:* Overall diagnostic rating (`low`, `medium`, `high`).

### 4. System Robustness, Privacy & Fallback Mechanics
- **Session-Based Privacy Consent Modal:** Blocks application usage until the user explicitly reviews and accepts what the system analyzes and what it guarantees not to do.
- **Dual Pipeline Fallback:** If Azure credentials are not configured or cloud communication fails, the app automatically runs in **Client-side Only Mode** without throwing fatal UI errors.
- **Zero Persistent Storage:** Images are processed in server RAM buffers (`multer.memoryStorage()`) and temporary Azure blobs are immediately deleted via `deleteBlob()` inside a `finally`-safe execution pattern.
- **Live Service Health Check:** Asynchronously checks `/api/health` on startup to render an Azure connection badge (`Azure Connected` vs `Client-side Only`).

---

## 🏛 System Architecture

The application adopts a **hybrid decoupled architecture**, dividing responsibilities between local edge processing and cloud serverless computing.

```mermaid
graph TB
    subgraph Client_Browser ["User Browser (Client-Side)"]
        User([User])
        UI["Web UI (HTML5 / Vanilla CSS)"]
        Cam["Webcam / File Drag & Drop"]
        Canvas["Preview & Canvas Overlay"]
        Radar["Chart.js Radar Chart"]
        
        subgraph Edge_AI ["Edge AI Engine"]
            FaceAPI["face-api.js (TensorFlow.js)"]
            TinyNet["TinyFaceDetector"]
            LandmarksNet["faceLandmark68Net"]
            ExprNet["faceExpressionNet"]
            AgeNet["ageGenderNet"]
        end
        
        Consent["ConsentManager"]
        App["app.js Orchestrator"]
        Renderer["ResultsRenderer"]
    end

    subgraph GitHub_CDN ["External Model Weights"]
        Weights["justadudewhohacks/face-api.js/weights"]
    end

    subgraph Backend_Node ["Backend Server (Node.js / Express / Vercel)"]
        Server["server.js"]
        Multer["Multer (MemoryStorage Buffer)"]
        HealthRoute["GET /api/health"]
        AnalyzeRoute["POST /api/analyze"]
    end

    subgraph Azure_Cloud ["Microsoft Azure Cloud Services"]
        BlobStorage["Azure Blob Storage (Optional / Ephemeral)"]
        FaceService["Azure AI Face API (v1.0 / detect)"]
    end

    %% User interactions
    User -->|Interacts| UI
    UI -->|Requests Consent| Consent
    Consent -->|Granted Event| App
    Cam -->|Provides Photo| App
    App -->|Draws Image| Canvas

    %% Client ML
    Weights -->|Loads Weights| Edge_AI
    App -->|Feeds Image Element| FaceAPI
    FaceAPI --> TinyNet & LandmarksNet & ExprNet & AgeNet
    FaceAPI -->|Returns Client Detections| App

    %% Backend Communication
    App -->|Checks Configuration| HealthRoute
    App -->|Sends Photo FormData| AnalyzeRoute
    AnalyzeRoute --> Multer
    Multer --> Server

    %% Cloud Processing
    Server -->|Uploads Transient Blob| BlobStorage
    Server -->|Direct Binary Buffer OR Blob URL| FaceService
    BlobStorage -.->|Immediate Cleanup Deletion| Server
    FaceService -->|Returns Face Attributes JSON| Server
    Server -->|Returns Azure Faces JSON| App

    %% UI Rendering
    App -->|Merges Local & Cloud Data| Renderer
    Renderer --> Canvas
    Renderer --> Radar
    Renderer --> UI
```

### Architectural Breakdown
1. **Client Tier:** No Node.js build step is required for the client; modules use native ES6 class patterns loaded sequentially. `face-api.js` loads model weights dynamically via GitHub raw CDN.
2. **Backend Proxy Tier:** The Express application serves static assets and functions as an API proxy. Azure subscription keys are stored on the server side and never exposed to the browser.
3. **Storage Strategy:** Multer uses volatile server memory. When Azure Blob Storage is active, blobs are created with auto-generated UUIDs, passed to Face API, and deleted within milliseconds after response retrieval. If Blob Storage is absent, the backend streams raw binary buffers (`application/octet-stream`) directly to Azure Face API.

---

## 🔄 Application Workflow

The step-by-step lifecycle of an analysis request is illustrated below:

```mermaid
flowchart TD
    Start([User Opens Application]) --> HealthCheck[Check /api/health in Background]
    HealthCheck --> UpdateBadge[Update UI Azure Connection Badge]
    Start --> ShowConsent[Display Privacy Consent Modal]
    
    ShowConsent --> UserChoice{User Decision}
    UserChoice -- Decline --> StayHero[Remain on Hero Screen / Inactive]
    UserChoice -- Accept --> EnableUpload[Unlock Upload & Webcam Interface]
    
    EnableUpload --> InputType{Image Input Method}
    InputType -- Webcam --> StreamCam[Open Camera & Stream to Video]
    StreamCam --> SnapCam[Capture Frame to In-Memory Blob]
    InputType -- Drag/Browse --> ReadFile[Select File via DropZone or Picker]
    
    SnapCam --> ValidateImage[Client Validation: <= 6MB & JPEG/PNG/GIF/BMP]
    ReadFile --> ValidateImage
    
    ValidateImage -- Invalid --> ShowError[Render Friendly Error Message]
    ValidateImage -- Valid --> RenderPreview[Display Image in Preview Container]
    
    RenderPreview --> UserAnalyze[User Clicks 'Analyze Photo']
    UserAnalyze --> ShowLoading[Show Progress Bar & Loading Indicator]
    
    ShowLoading --> RunClientAI[Run Client face-api.js Pipeline]
    RunClientAI --> ClientDone[Extract: Box, 68 Landmarks, Expressions, Age, Gender]
    
    ShowLoading --> CheckAzure{Is Azure Configured?}
    CheckAzure -- No --> SkipAzure[Skip Azure Request]
    CheckAzure -- Yes --> PostBackend[Send Multipart Photo to /api/analyze]
    
    PostBackend --> ServerValidate[Express Multer Memory Storage Validation]
    ServerValidate --> BlobCheck{Azure Storage Connection String Available?}
    
    BlobCheck -- Yes --> UploadBlob[Upload Temporary Block Blob to Container]
    UploadBlob --> CallAzureURL[Call Face API with Blob URL]
    CallAzureURL --> DeleteBlob[Immediately Delete Temporary Blob Client]
    
    BlobCheck -- No --> CallAzureBinary[Call Face API with Raw Octet-Stream Buffer]
    
    CallAzureURL --> AzureDone[Azure Returns: HeadPose, Glasses, Quality, Occlusion]
    CallAzureBinary --> AzureDone
    
    ClientDone & AzureDone --> MatchFaces[ResultsRenderer Matches Client & Azure Faces by Overlap/Distance]
    SkipAzure & ClientDone --> MatchFaces
    
    MatchFaces --> DrawCanvas[Render Neon Bounding Boxes on Overlay Canvas]
    MatchFaces --> RenderCards[Generate Metric Cards & Chart.js Radar Graph]
    RenderCards --> DisplayResults[Present Complete Results View]
    
    DisplayResults --> NextAction{User Action}
    NextAction -- Try Another Photo --> ResetState[Clear Canvas, Memory & Reset UI to Upload]
    ResetState --> EnableUpload
```

---

## 💻 Frontend Architecture

The frontend is structured without external bundlers, relying on modular vanilla JavaScript files located under `/public/js/`.

```
public/
├── css/
│   └── index.css                 # Custom Dark Theme design system tokens & styles
├── js/
│   ├── app.js                    # Main runtime orchestrator & event bus
│   ├── consent-manager.js        # User privacy consent modal lifecycle
│   ├── face-analysis.js          # face-api.js loader, detection & canvas drawer
│   ├── azure-analysis.js         # Backend API proxy client & health checker
│   └── results-renderer.js       # Face card DOM builder & Chart.js integration
├── index.html                    # Single-page application template
└── responsible-ai.html           # Full transparency & Responsible AI policy page
```

### Module Breakdown

#### 1. [`public/js/consent-manager.js`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/public/js/consent-manager.js)
- **Purpose:** Controls the privacy consent modal overlay, ensuring compliance before any user photos are processed.
- **Key Methods:**
  - `show()` / `hide()`: Controls CSS classes and handles accessibility focus.
  - `accept()`: Sets internal `this.granted = true`, hides modal, and dispatches custom DOM event `consent-granted`.
  - `decline()`: Sets `this.granted = false` and dispatches `consent-declined`.
  - `hasConsent()`: State query method.
- **Lifecycle & Persistence:** Consent is **session-based** (resets on page reload) to ensure privacy transparency during every session.

#### 2. [`public/js/face-analysis.js`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/public/js/face-analysis.js)
- **Purpose:** Encapsulates all browser-side deep learning inference using `face-api.js`.
- **Model Weight URI:** `https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights`.
- **Key Methods:**
  - `loadModels(onProgress)`: Sequentially loads `tinyFaceDetector`, `faceLandmark68Net`, `faceExpressionNet`, and `ageGenderNet` while reporting progress percentages.
  - `analyze(imageElement)`: Runs `detectAllFaces().withFaceLandmarks().withFaceExpressions().withAgeAndGender()` using input size 416 and score threshold 0.45.
  - `_formatDetection(d, index)`: Normalizes detection output, sorts expressions descending, extracts dominant expression, and calculates an approximate age interval ($\pm 5$ years).
  - `drawDetections(canvas, image, faces)`: Synchronizes canvas resolution to image natural dimensions and draws high-contrast neon boxes (`hsl(260 + i*40, 80%, 65%)`) with shadow blurs and face indices.

#### 3. [`public/js/azure-analysis.js`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/public/js/azure-analysis.js)
- **Purpose:** Communicates with the Express backend proxy.
- **Key Methods:**
  - `checkHealth()`: Queries `GET /api/health` and records whether `faceApi` and `blobStorage` are configured.
  - `getStatusInfo()`: Returns UI status label (`Azure Connected` vs `Client-side Only`) and color codes.
  - `analyze(imageFile)`: Packages image into a `FormData` object with key `photo` and sends a `POST` request to `/api/analyze`.

#### 4. [`public/js/results-renderer.js`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/public/js/results-renderer.js)
- **Purpose:** Constructs the dynamic results interface, combining edge AI and cloud AI attributes into unified cards.
- **Key Methods:**
  - `render(clientFaces, azureFaces)`: Coordinates multi-face rendering or triggers `_renderNoFaces()`.
  - `_matchAzureFace(clientFace, azureFaces, idx)`: Matches client-side face detections with Azure Face detections. First evaluates identical indices (both APIs process left-to-right); if mismatch occurs, it calculates the minimum Euclidean distance between bounding box centers ($\sqrt{(x_c - x_a)^2 + (y_c - y_a)^2}$).
  - `_buildFaceCard(face, azure, idx, total)`: Builds HTML card with attribute grids (Age, Expression, Glasses, Accessories, Head Pose, Confidence).
  - `_buildExpressionBars(expressions)`: Spawns a responsive Chart.js Radar chart rendering 7 expression intensity levels.
  - `_buildQualitySection(attrs)`: Evaluates photographic quality indicators (blur, exposure, noise, recognition feasibility).

#### 5. [`public/js/app.js`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/public/js/app.js)
- **Purpose:** Application controller and event coordinator.
- **Responsibilities:**
  - Media stream management (`startWebcam`, `stopWebcam`, `captureWebcam`).
  - Drag-and-drop file ingestion, file size checking (<= 6 MB), and MIME type filtering.
  - Asynchronous pipeline execution: triggers client-side AI analysis and cloud Azure analysis concurrently via `Promise.all` patterns with non-fatal fallbacks.
  - UI state switching (`upload`, `preview`, `loading`, `results`, `error`).

---

## 🖥 Backend Architecture

The backend is built with **Node.js** and **Express.js**, residing in [`server/server.js`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/server/server.js). It acts as a static server, payload validator, and secure gateway to Microsoft Azure.

```
server/
└── server.js      # Express application, Multer config, and Azure SDK client
```

### Architectural Highlights
- **Volatile In-Memory Storage:**
  ```javascript
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 6 * 1024 * 1024 }, // 6 MB Azure limit
    fileFilter: (req, file, cb) => {
      const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/bmp'];
      if (allowed.includes(file.mimetype)) cb(null, true);
      else cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and BMP are allowed.'));
    }
  });
  ```
  No uploaded photo is ever written to the local filesystem or server disk.
- **Dual-Mode Azure Communication:**
  1. *URL Mode via Blob Storage:* If `AZURE_STORAGE_CONNECTION_STRING` is supplied, `uploadToBlob()` uploads the in-memory buffer to an Azure Blob container (`photobooth-uploads`). The generated SAS/Blob URL is transmitted to Azure Face API with `Content-Type: application/json`.
  2. *Direct Binary Octet-Stream Mode:* If Azure Blob Storage is unconfigured or restricted, the server seamlessly falls back to streaming the raw in-memory buffer directly via HTTP POST with `Content-Type: application/octet-stream`.
- **Immediate Blob Cleanup Pattern:**
  ```javascript
  try {
    blob = await uploadToBlob(req.file.buffer, req.file.mimetype);
    // ... Azure Face API call ...
    if (blob) await deleteBlob(blob.client);
  } catch (err) {
    if (blob) await deleteBlob(blob.client); // Guaranteed cleanup on error
    throw err;
  }
  ```
- **Error Handling Middleware:** Captures `MulterError` (e.g. `LIMIT_FILE_SIZE` returning HTTP 400) and API transport errors, formatting clean JSON responses.

---

## 📡 API Documentation

### Application REST Endpoints

#### 1. System Health & Configuration Check
Inspects whether required Azure Cognitive Services and storage connection strings are present in the server environment.

- **Method:** `GET`
- **Endpoint:** `/api/health`
- **Headers:** None
- **Parameters:** None
- **Success Response (HTTP 200 OK):**
  ```json
  {
    "status": "ok",
    "azure": {
      "faceApi": "configured",
      "blobStorage": "configured"
    }
  }
  ```
- **Fallback Response (Azure Unconfigured - HTTP 200 OK):**
  ```json
  {
    "status": "ok",
    "azure": {
      "faceApi": "not_configured",
      "blobStorage": "not_configured"
    }
  }
  ```

---

#### 2. Analyze Photo
Receives a single image file, validates its headers and size, passes it to Azure AI Face API (via transient blob or direct octet stream), and returns detailed facial attributes.

- **Method:** `POST`
- **Endpoint:** `/api/analyze`
- **Request Format:** `multipart/form-data`
- **Form Fields:**
  - `photo` (Required): Binary image file (`image/jpeg`, `image/png`, `image/gif`, or `image/bmp`). Max size: 6 MB.
- **Success Response (HTTP 200 OK):**
  ```json
  {
    "source": "azure",
    "faceCount": 1,
    "faces": [
      {
        "faceRectangle": {
          "top": 131,
          "left": 182,
          "width": 194,
          "height": 194
        },
        "faceLandmarks": {
          "pupilLeft": { "x": 235.1, "y": 185.3 },
          "pupilRight": { "x": 322.4, "y": 184.9 }
        },
        "faceAttributes": {
          "headPose": {
            "pitch": 1.2,
            "roll": -0.8,
            "yaw": 4.5
          },
          "glasses": "NoGlasses",
          "blur": {
            "blurLevel": "low",
            "value": 0.05
          },
          "exposure": {
            "exposureLevel": "goodExposure",
            "value": 0.68
          },
          "noise": {
            "noiseLevel": "low",
            "value": 0.02
          },
          "occlusion": {
            "foreheadOccluded": false,
            "eyeOccluded": false,
            "mouthOccluded": false
          },
          "accessories": [],
          "qualityForRecognition": "high"
        }
      }
    ]
  }
  ```
- **Azure Unconfigured Response (HTTP 200 OK):**
  ```json
  {
    "source": "none",
    "message": "Azure Face API not configured — using client-side analysis only.",
    "faces": []
  }
  ```
- **Error Responses:**
  - **HTTP 400 Bad Request (Missing File):**
    ```json
    {
      "error": "No image file provided."
    }
    ```
  - **HTTP 400 Bad Request (File Too Large):**
    ```json
    {
      "error": "File too large — maximum 6 MB."
    }
    ```
  - **HTTP 400 Bad Request (Invalid Mime Type):**
    ```json
    {
      "error": "Invalid file type. Only JPEG, PNG, GIF, and BMP are allowed."
    }
    ```
  - **HTTP 500 Internal Server Error (Azure API Failure):**
    ```json
    {
      "error": "Analysis failed",
      "message": "Azure Face API error 401: Access denied due to invalid subscription key."
    }
    ```

---

### External Azure Face API Integration (Called by Backend)

The Express backend constructs an external HTTP POST request to Microsoft Cognitive Services:

- **Target URL:**
  ```
  POST {AZURE_FACE_ENDPOINT}/face/v1.0/detect
    ?returnFaceId=false
    &returnFaceLandmarks=true
    &returnFaceAttributes=headPose,glasses,occlusion,mask,blur,exposure,qualityForRecognition
    &detectionModel=detection_03
    &recognitionModel=recognition_04
  ```
- **Authentication Header:** `Ocp-Apim-Subscription-Key: {AZURE_FACE_KEY}`
- **Payload Modes:**
  - *URL Mode:* `Content-Type: application/json` with payload `{"url": "https://..."}`.
  - *Binary Mode:* `Content-Type: application/octet-stream` with raw image `Buffer`.
- **Key Parameters:**
  - `returnFaceId=false`: Enforces privacy by ensuring Azure does not retain a persistent face ID or biometric template.
  - `detectionModel=detection_03`: Specified model version supporting glasses, headPose, mask, and quality attributes.
  - `recognitionModel=recognition_04`: Recommended recognition model pair.

---

## 🧠 AI & Computer Vision Implementation

Understanding the exact division of labor between edge machine learning and cloud computer vision is critical.

### 1. Edge Processing: face-api.js (TensorFlow.js)
Because Microsoft retired demographic and emotion analysis from the public Azure Face API, this application embeds `face-api.js` directly within the browser client.

| Attribute / Feature | Neural Network Model | Description & Display Mechanics |
| :--- | :--- | :--- |
| **Face Detection** | `TinyFaceDetector` | Fast MobileNetV1-based model executing at 416x416 resolution to detect coordinates and confidence score. |
| **Facial Landmarks** | `faceLandmark68Net` | Predicts standard 68-point facial coordinates (jawline, eyebrows, nose bridge, eyes, lips). |
| **Facial Expressions** | `faceExpressionNet` | Computes distribution across 7 expressions: Happy, Sad, Angry, Surprised, Fearful, Disgusted, Neutral. Visualized via Chart.js Radar graph. |
| **Age Estimation** | `ageGenderNet` | Regresses approximate age. Normalized into a friendly 10-year window ($\pm 5$ years) to indicate statistical uncertainty. |
| **Gender Probability** | `ageGenderNet` | Predicts binary gender classification with probability metric. |

### 2. Cloud Processing: Microsoft Azure AI Face API
The backend interacts with Microsoft Azure Cognitive Services for physical attributes, environmental conditions, and camera diagnostics:

| Attribute / Feature | Field Name | Description & Display Mechanics |
| :--- | :--- | :--- |
| **Eyewear** | `glasses` | Identifies `NoGlasses`, `ReadingGlasses`, `Sunglasses`, `SwimmingGoggles`. |
| **Accessories** | `accessories` | Detects wearable accessories (`headwear`, `glasses`, `mask`) with confidence percentages. |
| **Head Pose** | `headPose` | Measures 3D physical rotation angles (Yaw, Pitch, Roll) and converts them into natural directions (e.g., *"Facing forward"*, *"Turned side"*). |
| **Sharpness / Blur** | `blur` | Categorizes image sharpness (`blurLevel`: `low` $\rightarrow$ *"Great"*, `medium` $\rightarrow$ *"Moderate"*, `high` $\rightarrow$ *"Blurry"*). |
| **Lighting / Exposure**| `exposure` | Categorizes lighting balance (`goodExposure` $\rightarrow$ *"Well Lit"*, `underExposure` $\rightarrow$ *"Too Dark"*, `overExposure` $\rightarrow$ *"Too Bright"*). |
| **Sensor Noise** | `noise` | Measures visual grain / digital noise level. |
| **Recognition Quality** | `qualityForRecognition`| Azure confidence rating (`low`, `medium`, `high`) regarding image quality for facial feature recognition. |

### ⚖️ Attribute Origin Verification Matrix

| Facial / Image Attribute | Originating System | Transmitted Over Internet? |
| :--- | :--- | :--- |
| **Facial Expressions (Emotion Radar)** | **face-api.js (Browser)** | ❌ No (Local to Device) |
| **Approximate Age Range** | **face-api.js (Browser)** | ❌ No (Local to Device) |
| **Gender Prediction** | **face-api.js (Browser)** | ❌ No (Local to Device) |
| **68 Facial Landmark Points** | **face-api.js (Browser)** | ❌ No (Local to Device) |
| **Eyewear / Glasses Type** | **Azure AI Face API** | ✅ Yes (To Backend / Azure) |
| **Wearable Accessories (Mask, Hat)** | **Azure AI Face API** | ✅ Yes (To Backend / Azure) |
| **3-Axis Head Orientation (Pose)** | **Azure AI Face API** | ✅ Yes (To Backend / Azure) |
| **Lighting, Blur & Exposure** | **Azure AI Face API** | ✅ Yes (To Backend / Azure) |

---

## 📈 Data Flow & Sequence Models

The following sequence diagram tracks the transmission of image bytes, storage handles, and JSON payloads across system boundaries:

```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant Browser as Client Browser (app.js)
    participant FaceAPI as Client AI (face-api.js)
    participant Express as Backend (server.js)
    participant Blob as Azure Blob Storage
    participant Azure as Azure AI Face API

    User->>Browser: Selects file / Captures live photo
    Browser->>Browser: Validates size (<=6MB) & MIME type
    Browser->>FaceAPI: Passes image element to analyze()
    FaceAPI-->>Browser: Returns box, landmarks, age, expressions
    
    alt Azure is Configured
        Browser->>Express: POST /api/analyze (Multipart FormData)
        Express->>Express: Validates file buffer in RAM (Multer)
        
        alt Blob Storage Configured
            Express->>Blob: uploadToBlob(buffer)
            Blob-->>Express: Returns transient blob URL
            Express->>Azure: POST /detect with {"url": blob.url}
            Azure-->>Express: Returns Face Attributes JSON
            Express->>Blob: deleteBlob() [Purges image permanently]
        else Binary Fallback Mode
            Express->>Azure: POST /detect with raw image Buffer (application/octet-stream)
            Azure-->>Express: Returns Face Attributes JSON
        end
        
        Express-->>Browser: Returns HTTP 200 { source: "azure", faces: [...] }
    else Azure Unconfigured
        Browser->>Browser: Uses client-side analysis only
    end

    Browser->>Browser: ResultsRenderer matches faces & draws canvas overlays
    Browser->>Browser: Chart.js renders 7-factor expression radar
    Browser-->>User: Displays attribute cards and photo quality breakdown
```

---

## 🔒 Security, Privacy & Responsible AI

This repository implements the guidelines established in Microsoft's **Responsible AI** standard:

### 1. Privacy & Zero-Persistence Architecture
- **No Biometric Identification:** `returnFaceId=false` is explicitly passed to Azure Face API. The app performs facial detection and attribute analysis; it cannot match individuals against databases, verify identities, or create facial recognition templates.
- **In-Memory Buffer Processing:** Multer is configured with `multer.memoryStorage()`. Images are kept in ephemeral volatile RAM and never written to the server's disk or stored in an `/uploads` directory.
- **Ephemeral Blob Lifecycle:** When Azure Blob Storage is active, blobs are created solely to generate a temporary URL for Azure Face API and are immediately deleted (`blockBlob.delete()`) in the response cycle.
- **Client Boundary Protection:** Emotion and age inference occur exclusively inside the client's browser engine using WebAssembly/WebGL via TensorFlow.js.

### 2. Explicit User Consent & Transparency
- **Session Consent Gate:** A modal overlay requires affirmative consent before camera activation or file selection is permitted.
- **Responsible Linguistic Framing:** The UI avoids clinical statements such as *"You are angry"*. Instead, it displays *"Detected Expression: Angry (68%)"* with a disclaimer that expressions measure **detected facial muscle patterns**, not authentic emotional states.
- **Dedicated Policy Documentation:** A comprehensive [`public/responsible-ai.html`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/public/responsible-ai.html) document details limitations, cultural bias caveats, and Microsoft's 6 AI principles.

### 3. Credential & Server Security
- **API Key Masking:** Azure credentials (`AZURE_FACE_KEY`, `AZURE_STORAGE_CONNECTION_STRING`) reside exclusively in server-side environment variables and are never transmitted to the browser.
- **CORS & Payload Limits:** CORS restricts unauthorized origins, while Multer strictly enforces a 6 MB payload ceiling to prevent denial-of-service via memory exhaustion.

### 4. Known Security & Privacy Limitations
- **Public Blob Container Vulnerability:** When `uploadToBlob()` is used, container creation requests `{ access: 'blob' }`. If the target Azure Storage Account disallows public blob access (the modern Azure default), container creation throws an error. The server catches this error and falls back to direct binary upload, which is more secure.
- **Session-Only Consent:** Consent is stored in JavaScript memory (`ConsentManager.granted`) and is not persisted across page reloads.

---

## 📁 Project Folder Structure

```
Photobooth app/
├── .env.example              # Safe template for required environment variables
├── .gitignore                # Specifies intentionally untracked files (node_modules, .env)
├── package.json              # Project metadata, NPM scripts, and dependencies
├── package-lock.json         # Pinned dependency dependency tree
├── vercel.json               # Serverless deployment configuration for Vercel
├── public/                   # Static frontend assets served by Express
│   ├── index.html            # Main Photobooth SPA interface & consent modal
│   ├── responsible-ai.html   # Comprehensive Responsible AI policy statement
│   ├── css/
│   │   └── index.css         # Custom dark-theme styling, typography, and animations
│   └── js/
│       ├── app.js            # Main application orchestrator & event bus
│       ├── consent-manager.js# Consent modal controller (session-based)
│       ├── face-analysis.js  # face-api.js client integration (landmarks, expressions, age)
│       ├── azure-analysis.js # REST client for backend health and analysis routes
│       └── results-renderer.js# UI builder for face cards, quality, and Chart.js radar
└── server/                   # Backend application files
    └── server.js             # Express app, Multer memory storage, and Azure integrations
```

---

## 🚀 Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.x or v20.x recommended)
- [npm](https://www.npmjs.com/) (v9.x or later)
- An active [Microsoft Azure Subscription](https://azure.microsoft.com/) (Optional: the app functions in client-only mode without Azure).

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/photobooth-attribute-emotion-app.git
cd photobooth-attribute-emotion-app
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy the sample environment file to create a `.env` file:
```bash
cp .env.example .env
```
Open `.env` in your text editor and supply your Azure credentials:
```env
# ============================================
# Photo Booth App — Azure Configuration
# ============================================

# Azure AI Face API (Obtain from Azure Portal > Face Resource > Keys and Endpoint)
AZURE_FACE_ENDPOINT=https://<your-face-resource-name>.cognitiveservices.azure.com
AZURE_FACE_KEY=<your-face-api-key>

# Azure Blob Storage (Optional: if blank, server defaults to direct binary streaming)
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=<account>;AccountKey=<key>;EndpointSuffix=core.windows.net
AZURE_STORAGE_CONTAINER_NAME=photobooth-uploads

# Server Port (Optional: defaults to 3000)
PORT=3000
```

> [!WARNING]
> Never commit your `.env` file to version control. The `.gitignore` file includes `.env` by default.

### 4. Start the Application
- **Production Mode:**
  ```bash
  npm start
  ```
- **Development Mode:**
  ```bash
  npm run dev
  ```

### 5. Access the Web Application
Open your browser and navigate to:
```
http://localhost:3000
```
- Access the configuration health status: `http://localhost:3000/api/health`
- Review the Responsible AI statement: `http://localhost:3000/responsible-ai.html`

*(Note: During initial startup, the browser fetches neural network weights (~1.2 MB) from GitHub's CDN. An internet connection is required).*

---

## ☁️ Deployment

The application includes native configuration for zero-configuration serverless deployment on **Vercel**.

### Vercel Serverless Architecture
The [`vercel.json`](file:///c:/Users/SUCHINTAN%20BISWAS/OneDrive/Desktop/Photobooth%20app/vercel.json) file routes all incoming traffic through the Express server via `@vercel/node`:
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server/server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "server/server.js"
    }
  ]
}
```

### Deploying via Vercel CLI
1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```
2. Deploy the project:
   ```bash
   vercel
   ```
3. Set your production environment variables in the Vercel dashboard:
   - `AZURE_FACE_ENDPOINT`
   - `AZURE_FACE_KEY`
   - `AZURE_STORAGE_CONNECTION_STRING` (Optional)
   - `AZURE_STORAGE_CONTAINER_NAME` (Optional)

### Deployment Considerations
- **Read-Only Serverless Filesystem:** Vercel functions execute in temporary read-only environments. The application's use of `multer.memoryStorage()` ensures compatibility because no temporary files are written to `/tmp` or disk.
- **Function Execution Timeouts:** Azure API calls and image buffering complete within 1.5–3.0 seconds, fitting comfortably within Vercel's default 10-second serverless execution ceiling.

---

## 🔧 Error Handling & Troubleshooting

| Issue / Error Symptom | Root Cause | Resolution Strategy |
| :--- | :--- | :--- |
| **Status badge reads "Client-side Only"** | `AZURE_FACE_KEY` or `AZURE_FACE_ENDPOINT` is missing or invalid in `.env`. | Verify keys in `.env` and restart Node.js. Check `/api/health` to confirm server variable status. |
| **"Could not access webcam" Alert** | Browser camera permission denied or HTTPS requirement unmet. | Grant camera permissions in browser settings. When testing remotely, ensure HTTPS is configured (browsers block `getUserMedia` on unencrypted HTTP, except on `localhost`). |
| **"File too large — maximum 6 MB"** | Uploaded image exceeds the 6 MB limit enforced by Multer and Azure Face API. | Compress or resize image before uploading. |
| **"Invalid file type" Error** | File MIME type is not JPEG, PNG, GIF, or BMP. | Upload standard web image formats. HEIC (Apple) and WebP are not accepted by the backend filter. |
| **Azure Face API 401 Unauthorized** | Expired or incorrect subscription key. | Regenerate your Face API Key in the Azure Portal and update `AZURE_FACE_KEY`. |
| **Azure Face API 404 / 400 Errors** | Invalid endpoint domain or region mismatch. | Ensure `AZURE_FACE_ENDPOINT` includes the full URI without trailing slashes (e.g., `https://<name>.cognitiveservices.azure.com`). |
| **face-api.js fails to load / hangs** | Network blocking GitHub raw CDN content (`raw.githubusercontent.com`). | Check browser network console. Ensure firewall or ad-blocker is not restricting CDN script access. |
| **Blob upload warning in server log** | Azure Storage Account rejects public blob creation (`PublicAccessNotPermitted`). | Normal behavior: the server automatically falls back to direct binary upload (`application/octet-stream`), so analysis continues uninterrupted. |

---

## ⚠️ Limitations

### Verified Technical Limitations
- **Expression Inference vs. True Emotion:** The application measures facial muscle contractions based on the Facial Action Coding System (FACS). It cannot determine actual internal emotional states.
- **Demographic Variance:** As documented in computer vision literature, age and facial expression models may demonstrate variance across diverse demographics, varying lighting conditions, and camera angles.
- **Accessory Occlusion:** Heavy sunglasses, religious headwear, or medical face masks can occlude facial landmarks, preventing the client model from calculating expressions or bounding boxes.
- **External Network Dependency:** Model weights are loaded from GitHub's raw CDN on initial load. If the client is disconnected from the internet, the client-side AI engine will fail to initialize unless locally cached.
- **Fixed File Constraints:** Files exceeding 6 MB or formatted as SVG, WebP, or HEIC are rejected.

---

## 🔮 Future Scope

The following architectural enhancements represent natural extensions for future releases:
- **Offline Model Weight Bundling:** Bundle `face-api.js` model weights directly in the `/public/models` directory, eliminating the GitHub CDN dependency for air-gapped environments.
- **PDF Diagnostic Export:** Generate a downloadable report summarizing detected attributes, facial landmarks, and lighting diagnostics.
- **WebAssembly / ONNX Runtime Migration:** Upgrade edge inference to modern ONNX Runtime Web for faster CPU/GPU execution.
- **HEIC & WebP Image Transcoding:** Add client-side canvas transcoding to automatically convert modern mobile photo formats before submission.
- **Multi-Face Comparison Analytics:** Add side-by-side comparative analytics when group photos containing multiple faces are analyzed.

---

## 📝 Conclusion

The **PhotoBooth Attribute and Emotion Analysis App** illustrates how modern web applications can balance engaging computer vision capabilities with strict ethical boundaries. By decoupling facial expression analysis (processed locally via `face-api.js`) from cloud-based environmental and accessory diagnostics (via Microsoft Azure Face API), the system achieves low latency, eliminates persistent biometric storage, and respects user privacy.

Developed within the context of the **Microsoft AI-900: Azure AI Fundamentals** learning track, this project serves as a practical, production-ready blueprint for full-stack developers integrating cloud AI with client-side edge computing.

---

## 👥 Contributors

This project was engineered and documented by:

- **Team Member 1**  
  *Role:* Architecture, Azure Cloud Integration & Backend Development  
  *GitHub:* [@placeholder-contributor-1](https://github.com)

- **Team Member 2**  
  *Role:* Frontend Engineering, Client-Side AI (face-api.js) & UI/UX  
  *GitHub:* [@placeholder-contributor-2](https://github.com)

---

## 📄 License

This project is open-source software licensed under the [MIT License](LICENSE).
