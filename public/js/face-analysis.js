/**
 * FaceAnalysis — client-side face detection using face-api.js (TensorFlow.js)
 *
 * Provides age estimation, expression detection, and face landmarks.
 * Runs ENTIRELY in the browser — the image never leaves the device for these
 * attributes.  This supplements Azure Face API, which has retired emotion/age.
 */
class FaceAnalysis {
  constructor() {
    this.modelsLoaded = false;
    this.loading = false;
    this.available = true; // set to false if CDN fails
    // Use the raw GitHub URL for weights since they aren't included in the npm package
    this.MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights';
  }

  /* ---- Model Loading ---- */

  async loadModels(onProgress) {
    if (this.modelsLoaded) return;
    if (this.loading) {
      // Wait for the in-flight load to finish
      await new Promise((resolve) => {
        const check = setInterval(() => {
          if (this.modelsLoaded || !this.loading) { clearInterval(check); resolve(); }
        }, 200);
      });
      return;
    }

    this.loading = true;

    // Wait for the face-api.js CDN script to finish loading
    if (window._faceApiReady) {
      const loaded = await window._faceApiReady;
      if (!loaded || typeof faceapi === 'undefined') {
        this.available = false;
        this.loading = false;
        console.warn('face-api.js is not available — client-side analysis disabled');
        throw new Error('face-api.js library failed to load from CDN.');
      }
    } else if (typeof faceapi === 'undefined') {
      this.available = false;
      this.loading = false;
      throw new Error('face-api.js is not loaded.');
    }

    const steps = [
      { name: 'Face Detector',  fn: () => faceapi.nets.tinyFaceDetector.loadFromUri(this.MODEL_URL) },
      { name: 'Landmarks',      fn: () => faceapi.nets.faceLandmark68Net.loadFromUri(this.MODEL_URL) },
      { name: 'Expressions',    fn: () => faceapi.nets.faceExpressionNet.loadFromUri(this.MODEL_URL) },
      { name: 'Age & Gender',   fn: () => faceapi.nets.ageGenderNet.loadFromUri(this.MODEL_URL) },
    ];

    for (let i = 0; i < steps.length; i++) {
      if (onProgress) onProgress(steps[i].name, (i + 1) / steps.length);
      await steps[i].fn();
    }

    this.modelsLoaded = true;
    this.loading = false;
    console.log('✅ face-api.js models loaded');
  }

  /* ---- Analysis ---- */

  async analyze(imageElement) {
    if (!this.available) throw new Error('face-api.js is not available.');
    if (!this.modelsLoaded) throw new Error('Models not loaded yet.');

    const options = new faceapi.TinyFaceDetectorOptions({
      inputSize: 416,
      scoreThreshold: 0.45
    });

    const detections = await faceapi
      .detectAllFaces(imageElement, options)
      .withFaceLandmarks()
      .withFaceExpressions()
      .withAgeAndGender();

    return detections.map((d, idx) => this._formatDetection(d, idx));
  }

  _formatDetection(d, index) {
    // Dominant expression
    const exprEntries = Object.entries(d.expressions);
    exprEntries.sort((a, b) => b[1] - a[1]);
    const dominant = exprEntries[0];

    // Age range (±5 years for friendlier display)
    const age = Math.round(d.age);
    const ageLow  = Math.max(1, age - 5);
    const ageHigh = age + 5;

    return {
      index,
      box: {
        x:      Math.round(d.detection.box.x),
        y:      Math.round(d.detection.box.y),
        width:  Math.round(d.detection.box.width),
        height: Math.round(d.detection.box.height),
      },
      age: { estimated: age, range: `${ageLow}–${ageHigh}` },
      gender: d.gender,
      genderProbability: d.genderProbability,
      expressions: Object.fromEntries(exprEntries),
      dominantExpression: { name: dominant[0], confidence: dominant[1] },
      landmarks: d.landmarks,
      score: d.detection.score,
    };
  }

  /* ---- Drawing ---- */

  drawDetections(canvas, image, faces) {
    const ctx = canvas.getContext('2d');

    // Match canvas to displayed image size
    const rect = image.getBoundingClientRect();
    canvas.width  = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.style.width  = rect.width + 'px';
    canvas.style.height = rect.height + 'px';

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    faces.forEach((face, i) => {
      const { x, y, width, height } = face.box;

      // Neon glow rectangle
      ctx.strokeStyle = `hsl(${260 + i * 40}, 80%, 65%)`;
      ctx.lineWidth   = 3;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur  = 15;
      ctx.strokeRect(x, y, width, height);
      ctx.shadowBlur  = 0;

      // Label background
      const label = `Face ${i + 1}`;
      ctx.font = 'bold 14px Inter, sans-serif';
      const textW = ctx.measureText(label).width + 12;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillRect(x, y - 26, textW, 24);

      // Label text
      ctx.fillStyle = '#fff';
      ctx.fillText(label, x + 6, y - 9);
    });
  }
}
