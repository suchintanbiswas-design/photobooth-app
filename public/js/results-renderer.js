/**
 * ResultsRenderer — turns raw detection data into fun, friendly result cards.
 *
 * Key design decisions:
 *   • Expressions are labelled as "detected expression" not "emotion"
 *     (because facial-muscle patterns ≠ actual emotional state).
 *   • Age is shown as a range, never a single number.
 *   • Results use emoji and playful language for a photo-booth vibe.
 */
class ResultsRenderer {
  constructor(container, summaryEl, badgeEl) {
    this.container = container;   // #results-container
    this.summary   = summaryEl;   // #results-summary
    this.badge     = badgeEl;     // #face-count-badge
  }

  /* ============== Public API ============== */

  render(clientFaces, azureFaces) {
    this.container.innerHTML = '';

    const faceCount = clientFaces.length;

    // No faces
    if (faceCount === 0) {
      this._renderNoFaces();
      return;
    }

    // Summary
    this.summary.textContent = faceCount === 1
      ? "Analysis complete: 1 face detected"
      : `Analysis complete: ${faceCount} faces detected`;

    this.badge.textContent = `${faceCount} Face${faceCount > 1 ? 's' : ''}`;
    this.badge.classList.remove('hidden');

    // Render each face
    clientFaces.forEach((face, idx) => {
      const azureData = this._matchAzureFace(face, azureFaces, idx);
      const card = this._buildFaceCard(face, azureData, idx, faceCount);
      this.container.appendChild(card);
    });
  }

  /* ============== No-Faces Card ============== */

  _renderNoFaces() {
    this.summary.textContent = '';
    this.badge.classList.add('hidden');

    const card = document.createElement('div');
    card.className = 'glass-card message-card fade-in';
    card.innerHTML = `
      <span class="message-icon">🔍</span>
      <p class="message-title">No faces detected</p>
      <p class="message-text">
        We couldn't spot any faces in this photo. Try a clearer, well-lit shot
        where faces are visible and facing the camera.
      </p>
    `;
    this.container.appendChild(card);
  }

  /* ============== Face Card Builder ============== */

  _buildFaceCard(face, azure, idx, total) {
    const card = document.createElement('div');
    card.className = 'result-card';
    card.style.animationDelay = `${idx * 0.1}s`;

    // Header
    const header = document.createElement('div');
    header.className = 'result-card-header';
    header.innerHTML = `
      <span class="face-number">${idx + 1}</span>
      <span class="face-label">${total === 1 ? 'Your Results' : 'Face ' + (idx + 1)}</span>
    `;
    card.appendChild(header);

    // Attributes grid
    const grid = document.createElement('div');
    grid.className = 'attributes-grid';

    // -- Age (from face-api.js) --
    grid.appendChild(this._attr('🎂', 'Approx. Age Range', this._funAge(face.age)));

    // -- Dominant Expression (from face-api.js) --
    const expr = face.dominantExpression;
    grid.appendChild(this._attr(
      this._expressionEmoji(expr.name),
      'Detected Expression',
      this._funExpression(expr.name, expr.confidence)
    ));

    // -- Azure attributes (if available) --
    if (azure) {
      const attrs = azure.faceAttributes || {};

      // Glasses
      if (attrs.glasses) {
        grid.appendChild(this._attr('👓', 'Eyewear', this._funGlasses(attrs.glasses)));
      }

      // Accessories
      if (attrs.accessories && attrs.accessories.length > 0) {
        const accList = attrs.accessories.map(a => this._funAccessory(a)).join(', ');
        grid.appendChild(this._attr('⯐', 'Accessories', accList));
      } else if (attrs.glasses === 'NoGlasses') {
        grid.appendChild(this._attr('⯐', 'Accessories', 'None'));
      }

      // Head Pose
      if (attrs.headPose) {
        grid.appendChild(this._attr('🔄', 'Head Pose', this._funHeadPose(attrs.headPose)));
      }
    }

    // Detection confidence
    grid.appendChild(this._attr(
      '✓', 'Confidence',
      `${Math.round(face.score * 100)}%`
    ));

    card.appendChild(grid);

    // -- Expression Breakdown Bars --
    card.appendChild(this._buildExpressionBars(face.expressions));

    // -- Photo Quality (Azure) --
    if (azure && azure.faceAttributes) {
      card.appendChild(this._buildQualitySection(azure.faceAttributes));
    }

    return card;
  }

  /* ============== Attribute Helpers ============== */

  _attr(emoji, label, value) {
    const el = document.createElement('div');
    el.className = 'attribute-item';
    el.innerHTML = `
      <span class="attribute-icon">${emoji}</span>
      <div class="attribute-content">
        <span class="attribute-label">${label}</span>
        <span class="attribute-value">${value}</span>
      </div>
    `;
    return el;
  }

  /* ---- Descriptions ---- */

  _funAge(age) {
    return `${age.range} years old`;
  }

  _funExpression(name, confidence) {
    const pct = Math.round(confidence * 100);
    const map = {
      happy:     `Happy (${pct}%)`,
      sad:       `Sad (${pct}%)`,
      angry:     `Angry (${pct}%)`,
      surprised: `Surprised (${pct}%)`,
      fearful:   `Fearful (${pct}%)`,
      disgusted: `Disgusted (${pct}%)`,
      neutral:   `Neutral (${pct}%)`,
    };
    return map[name] || `${name} (${pct}%)`;
  }

  _expressionEmoji(name) {
    return '•';
  }

  _funGlasses(type) {
    const map = {
      NoGlasses:       'None',
      ReadingGlasses:  'Reading Glasses',
      Sunglasses:      'Sunglasses',
      SwimmingGoggles: 'Swimming Goggles',
    };
    return map[type] || type;
  }

  _funAccessory(acc) {
    const map = {
      headwear: 'Headwear',
      glasses:  'Glasses',
      mask:     'Mask',
    };
    const label = map[acc.type] || acc.type;
    return `${label} (${Math.round(acc.confidence * 100)}%)`;
  }

  _funHeadPose(pose) {
    const yaw   = Math.abs(pose.yaw);
    const roll  = Math.abs(pose.roll);
    const pitch = Math.abs(pose.pitch);

    if (yaw > 20)  return 'Turned side';
    if (roll > 15) return 'Tilted';
    if (pitch > 15) return pose.pitch > 0 ? 'Looking up' : 'Looking down';
    return 'Facing forward';
  }

  _buildExpressionBars(expressions) {
    const section = document.createElement('div');
    section.className = 'expression-chart-container';
    section.innerHTML = `<p class="expression-chart-title">Expression Radar</p>
                         <div class="radar-wrapper"><canvas class="expression-radar"></canvas></div>`;

    // Map data for Chart.js
    const labels = ['Happy', 'Sad', 'Angry', 'Surprised', 'Fearful', 'Disgusted', 'Neutral'];
    const data = [
      expressions.happy,
      expressions.sad,
      expressions.angry,
      expressions.surprised,
      expressions.fearful,
      expressions.disgusted,
      expressions.neutral
    ].map(val => Math.round(val * 100));

    // Initialize Chart.js asynchronously after the element is added to DOM
    setTimeout(() => {
      const canvas = section.querySelector('.expression-radar');
      if (canvas && typeof Chart !== 'undefined') {
        new Chart(canvas, {
          type: 'radar',
          data: {
            labels: labels,
            datasets: [{
              label: 'Expression Strength (%)',
              data: data,
              backgroundColor: 'rgba(245, 158, 11, 0.3)', // var(--clr-accent) with opacity
              borderColor: 'rgba(245, 158, 11, 1)',
              pointBackgroundColor: 'rgba(245, 158, 11, 1)',
              pointBorderColor: '#fff',
              pointHoverBackgroundColor: '#fff',
              pointHoverBorderColor: 'rgba(245, 158, 11, 1)',
              borderWidth: 2,
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
              r: {
                angleLines: { color: 'rgba(255, 255, 255, 0.1)' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' },
                pointLabels: {
                  color: '#a0a3b5', // var(--clr-text-secondary)
                  font: { family: 'Inter', size: 12, weight: 600 }
                },
                ticks: { display: false, min: 0, max: 100 }
              }
            },
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: 'rgba(30, 32, 48, 0.9)', // var(--clr-bg-card)
                titleFont: { family: 'Inter', size: 13 },
                bodyFont: { family: 'Inter', size: 14, weight: 'bold' },
                padding: 10,
                displayColors: false,
                callbacks: {
                  label: function(context) {
                    return context.raw + '%';
                  }
                }
              }
            }
          }
        });
      }
    }, 50); // slight delay to ensure the canvas is in the DOM

    return section;
  }

  /* ============== Photo Quality (Azure) ============== */

  _buildQualitySection(attrs) {
    const section = document.createElement('div');
    section.className = 'quality-section';
    section.innerHTML = `<p class="quality-title">Photo Quality</p>`;

    const grid = document.createElement('div');
    grid.className = 'quality-grid';

    // Blur
    if (attrs.blur) {
      grid.appendChild(this._qualityItem('Sharpness', this._levelLabel(attrs.blur.blurLevel, true)));
    }
    // Exposure
    if (attrs.exposure) {
      grid.appendChild(this._qualityItem('Lighting', this._exposureLabel(attrs.exposure.exposureLevel)));
    }
    // Noise
    if (attrs.noise) {
      grid.appendChild(this._qualityItem('Noise', this._levelLabel(attrs.noise.noiseLevel, true)));
    }
    // Quality for recognition
    if (attrs.qualityForRecognition) {
      grid.appendChild(this._qualityItem('Overall', this._qualityLabel(attrs.qualityForRecognition)));
    }

    section.appendChild(grid);
    return section;
  }

  _qualityItem(label, { text, cls }) {
    const el = document.createElement('div');
    el.className = 'quality-item';
    el.innerHTML = `
      <div class="q-label">${label}</div>
      <div class="q-value ${cls}">${text}</div>
    `;
    return el;
  }

  _levelLabel(level, invertGood) {
    // For blur/noise: "low" is good
    const map = {
      low:    { text: invertGood ? 'Great' : 'Low',   cls: invertGood ? 'q-good' : 'q-bad' },
      medium: { text: 'Moderate',                     cls: 'q-medium' },
      high:   { text: invertGood ? 'High' : 'High',   cls: invertGood ? 'q-bad' : 'q-good' },
    };
    return map[level] || { text: level, cls: '' };
  }

  _exposureLabel(level) {
    const map = {
      underExposure: { text: 'Too Dark',   cls: 'q-bad' },
      goodExposure:  { text: 'Well Lit',   cls: 'q-good' },
      overExposure:  { text: 'Too Bright', cls: 'q-bad' },
    };
    return map[level] || { text: level, cls: '' };
  }

  _qualityLabel(level) {
    const map = {
      low:    { text: 'Low',    cls: 'q-bad' },
      medium: { text: 'Medium', cls: 'q-medium' },
      high:   { text: 'High',   cls: 'q-good' },
    };
    return map[level] || { text: level, cls: '' };
  }

  /* ============== Azure ↔ Client Face Matching ============== */

  _matchAzureFace(clientFace, azureFaces, idx) {
    if (!azureFaces || azureFaces.length === 0) return null;

    // Simple index-based match (both APIs process left-to-right)
    // For better accuracy, match by bounding-box overlap
    if (azureFaces[idx]) return azureFaces[idx];

    // Fallback: find closest by bounding box center
    const cx = clientFace.box.x + clientFace.box.width / 2;
    const cy = clientFace.box.y + clientFace.box.height / 2;

    let best = null, bestDist = Infinity;
    for (const af of azureFaces) {
      const r  = af.faceRectangle;
      const ax = r.left + r.width / 2;
      const ay = r.top + r.height / 2;
      const d  = Math.hypot(cx - ax, cy - ay);
      if (d < bestDist) { bestDist = d; best = af; }
    }
    return best;
  }
}
