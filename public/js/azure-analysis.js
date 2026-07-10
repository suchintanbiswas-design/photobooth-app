/**
 * AzureAnalysis — communicates with the Express backend that proxies
 * Azure Face API calls.  Falls back gracefully when Azure isn't configured.
 */
class AzureAnalysis {
  constructor(baseUrl = '') {
    this.baseUrl   = baseUrl;
    this.available = null;   // null = unknown, true/false after health check
    this.status    = {};     // { faceApi, blobStorage }
  }

  /* ---- Health Check ---- */

  async checkHealth() {
    try {
      const res  = await fetch(`${this.baseUrl}/api/health`);
      const data = await res.json();
      this.status    = data.azure || {};
      this.available = this.status.faceApi === 'configured';
      return this.available;
    } catch {
      this.available = false;
      return false;
    }
  }

  isAvailable() {
    return this.available === true;
  }

  getStatusInfo() {
    if (this.available === null) return { label: 'Checking…', level: 'unknown' };
    if (this.available)          return { label: 'Azure Connected', level: 'connected' };
    return { label: 'Client-side Only', level: 'disconnected' };
  }

  /* ---- Analyze ---- */

  async analyze(imageFile) {
    if (!this.available) {
      return { source: 'none', faces: [], message: 'Azure not configured.' };
    }

    const formData = new FormData();
    formData.append('photo', imageFile);

    const res = await fetch(`${this.baseUrl}/api/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(err.error || err.message || `Server error ${res.status}`);
    }

    return res.json();
  }
}
