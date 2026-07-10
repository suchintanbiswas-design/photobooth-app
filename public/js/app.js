/**
 * app.js — Main orchestrator for the Photo Booth app
 *
 * Coordinates:  ConsentManager → Upload → FaceAnalysis + AzureAnalysis → ResultsRenderer
 */
(function () {
  'use strict';

  /* ============== DOM References ============== */
  const $ = (id) => document.getElementById(id);

  const els = {
    heroSection:     $('hero-section'),
    getStartedBtn:   $('get-started-btn'),
    uploadSection:   $('upload-section'),
    dropZone:        $('drop-zone'),
    fileInput:       $('file-input'),
    browseTrigger:   $('browse-trigger'),
    
    // Webcam elements
    webcamStartBtn:  $('start-webcam-btn'),
    webcamInterface: $('webcam-interface'),
    uploadOptions:   document.querySelector('.upload-options'),
    webcamVideo:     $('webcam-video'),
    webcamCancelBtn: $('cancel-webcam-btn'),
    webcamCaptureBtn:$('capture-webcam-btn'),

    previewSection:  $('preview-section'),
    previewImage:    $('preview-image'),
    previewCanvas:   $('preview-canvas'),
    analyzeBtn:      $('analyze-btn'),
    newPhotoBtn:     $('new-photo-btn'),
    loadingSection:  $('loading-section'),
    loadingText:     $('loading-text'),
    loadingBar:      $('loading-bar'),
    resultsSection:  $('results-section'),
    resultsContainer:$('results-container'),
    resultsSummary:  $('results-summary'),
    faceBadge:       $('face-count-badge'),
    tryAgainBtn:     $('try-again-btn'),
    errorSection:    $('error-section'),
    errorMessage:    $('error-message'),
    errorRetryBtn:   $('error-retry-btn'),
    azureIndicator:  $('azure-status-indicator'),
    azureStatusText: $('azure-status-text'),
    modelBar:        $('model-loading-fill'),
  };

  /* ============== Modules ============== */
  const consent  = new ConsentManager();
  const faceAI   = new FaceAnalysis();
  const azure    = new AzureAnalysis();
  const renderer = new ResultsRenderer(els.resultsContainer, els.resultsSummary, els.faceBadge);

  let currentFile = null;
  let webcamStream = null;

  /* ============== Webcam Logic ============== */

  async function startWebcam() {
    try {
      webcamStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      els.webcamVideo.srcObject = webcamStream;
      els.uploadOptions.classList.add('hidden');
      els.webcamInterface.classList.remove('hidden');
    } catch (err) {
      console.error('Webcam error:', err);
      alert('Could not access webcam. Please ensure permissions are granted.');
    }
  }

  function stopWebcam() {
    if (webcamStream) {
      webcamStream.getTracks().forEach(track => track.stop());
      webcamStream = null;
    }
    els.webcamVideo.srcObject = null;
    els.webcamInterface.classList.add('hidden');
    els.uploadOptions.classList.remove('hidden');
  }

  function captureWebcam() {
    if (!webcamStream) return;
    
    // Draw current video frame to a temporary canvas
    const canvas = document.createElement('canvas');
    canvas.width = els.webcamVideo.videoWidth;
    canvas.height = els.webcamVideo.videoHeight;
    const ctx = canvas.getContext('2d');
    
    // Since we mirrored the video via CSS, we mirror the canvas to match what the user saw
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(els.webcamVideo, 0, 0, canvas.width, canvas.height);
    
    // Convert to file
    canvas.toBlob(blob => {
      if (blob) {
        const file = new File([blob], `webcam-${Date.now()}.jpg`, { type: 'image/jpeg' });
        stopWebcam(); // Close camera
        
        // Mock the event object that handleFileSelect expects
        handleFileSelect({ target: { files: [file] } });
      }
    }, 'image/jpeg', 0.9);
  }

  /* ============== Init ============== */
  async function init() {
    // Show consent modal
    consent.show();

    // Check Azure health in background
    azure.checkHealth().then(updateAzureStatus);

    // Start loading face-api.js models in background
    faceAI.loadModels((stepName, progress) => {
      els.modelBar.style.width = `${Math.round(progress * 100)}%`;
    }).then(() => {
      els.modelBar.style.width = '100%';
      setTimeout(() => {
        $('model-loading-bar').style.opacity = '0';
      }, 800);
    }).catch((err) => {
      console.error('Model loading failed:', err);
    });

    bindEvents();
  }

  /* ============== Event Binding ============== */
  function bindEvents() {
    // Consent
    document.addEventListener('consent-granted', () => {
      showSection('upload');
      els.heroSection.classList.add('hidden');
    });
    document.addEventListener('consent-declined', () => {
      // Keep hero visible — user can click Get Started to try again
    });

    // Get Started button
    els.getStartedBtn.addEventListener('click', () => {
      if (consent.hasConsent()) {
        showSection('upload');
        els.heroSection.classList.add('hidden');
      } else {
        consent.show();
      }
    });

    // File input
    els.browseTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      els.fileInput.click();
    });
    els.dropZone.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', handleFileSelect);

    // Drag and drop
    els.dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      els.dropZone.classList.add('drag-over');
    });
    els.dropZone.addEventListener('dragleave', () => {
      els.dropZone.classList.remove('drag-over');
    });
    els.dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      els.dropZone.classList.remove('drag-over');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        loadFile(file);
      }
    });

    // Keyboard support for drop zone
    els.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.fileInput.click();
      }
    });
    
    // Webcam bindings
    els.webcamStartBtn.addEventListener('click', startWebcam);
    els.webcamCancelBtn.addEventListener('click', stopWebcam);
    els.webcamCaptureBtn.addEventListener('click', captureWebcam);

    // Analyze
    els.analyzeBtn.addEventListener('click', runAnalysis);

    // New photo / try again
    els.newPhotoBtn.addEventListener('click', resetToUpload);
    els.tryAgainBtn.addEventListener('click', resetToUpload);
    els.errorRetryBtn.addEventListener('click', resetToUpload);
  }

  /* ============== File Handling ============== */
  function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) loadFile(file);
  }

  function loadFile(file) {
    // Validate
    const maxSize = 6 * 1024 * 1024;
    if (file.size > maxSize) {
      showError('File too large — maximum 6 MB.');
      return;
    }
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/bmp'];
    if (!validTypes.includes(file.type)) {
      showError('Invalid file type. Please upload a JPEG, PNG, GIF, or BMP image.');
      return;
    }

    currentFile = file;

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
      els.previewImage.src = e.target.result;
      els.previewImage.onload = () => {
        showSection('preview');
      };
    };
    reader.readAsDataURL(file);
  }

  /* ============== Analysis Pipeline ============== */
  async function runAnalysis() {
    if (!currentFile) return;

    showSection('loading');
    setLoading('Preparing your photo…', 10);

    try {
      let clientFaces = [];
      let azureFaces  = [];

      // Client-side analysis (face-api.js) — non-fatal if unavailable
      if (faceAI.available) {
        try {
          if (!faceAI.modelsLoaded) {
            setLoading('Loading AI models…', 20);
            await faceAI.loadModels((name, pct) => {
              setLoading(`Loading ${name}…`, 20 + pct * 30);
            });
          }
          setLoading('Analyzing facial features…', 55);
          clientFaces = await faceAI.analyze(els.previewImage);
          faceAI.drawDetections(els.previewCanvas, els.previewImage, clientFaces);
        } catch (err) {
          console.warn('Client-side analysis failed:', err.message);
        }
      }

      // Azure analysis (if available) — non-fatal
      if (azure.isAvailable()) {
        setLoading('Consulting Azure AI…', 75);
        try {
          const azureResult = await azure.analyze(currentFile);
          azureFaces = azureResult.faces || [];
        } catch (err) {
          console.warn('Azure analysis failed:', err.message);
        }
      }

      // If neither source produced results, show an informative error
      if (clientFaces.length === 0 && azureFaces.length === 0 && !faceAI.available && !azure.isAvailable()) {
        showError('No AI service available. Please check your internet connection or configure Azure credentials in .env');
        return;
      }

      setLoading('Generating your results…', 95);
      await new Promise(r => setTimeout(r, 300));

      // Render results
      renderer.render(clientFaces, azureFaces);

      showSection('results');
      els.previewSection.classList.remove('hidden');

    } catch (err) {
      console.error('Analysis failed:', err);
      showError(`Analysis failed: ${err.message}`);
    }
  }

  /* ============== UI Helpers ============== */
  function showSection(name) {
    // Hide all content sections
    els.uploadSection.classList.add('hidden');
    els.previewSection.classList.add('hidden');
    els.loadingSection.classList.add('hidden');
    els.resultsSection.classList.add('hidden');
    els.errorSection.classList.add('hidden');

    switch (name) {
      case 'upload':
        els.uploadSection.classList.remove('hidden');
        break;
      case 'preview':
        els.previewSection.classList.remove('hidden');
        break;
      case 'loading':
        els.loadingSection.classList.remove('hidden');
        break;
      case 'results':
        els.resultsSection.classList.remove('hidden');
        break;
      case 'error':
        els.errorSection.classList.remove('hidden');
        break;
    }
  }

  function setLoading(text, pct) {
    els.loadingText.textContent = text;
    els.loadingBar.style.width = `${pct}%`;
  }

  function showError(message) {
    els.errorMessage.textContent = message;
    showSection('error');
  }

  function resetToUpload() {
    currentFile = null;
    els.fileInput.value = '';
    els.previewImage.src = '';
    els.previewCanvas.getContext('2d').clearRect(
      0, 0, els.previewCanvas.width, els.previewCanvas.height
    );
    els.resultsContainer.innerHTML = '';
    els.faceBadge.classList.add('hidden');
    els.loadingBar.style.width = '0%';
    showSection('upload');
  }

  function updateAzureStatus() {
    const info = azure.getStatusInfo();
    els.azureStatusText.textContent = info.label;
    els.azureIndicator.className = 'status-dot ' + info.level;
  }

  /* ============== Boot ============== */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
