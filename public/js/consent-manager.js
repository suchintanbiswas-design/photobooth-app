/**
 * ConsentManager — handles the privacy consent modal
 * Users must acknowledge what the app does before uploading photos.
 * Consent is session-based (resets on page refresh).
 */
class ConsentManager {
  constructor() {
    this.granted = false;
    this.modal   = document.getElementById('consent-modal');
    this.acceptBtn  = document.getElementById('consent-accept-btn');
    this.declineBtn = document.getElementById('consent-decline-btn');
    this._bind();
  }

  _bind() {
    this.acceptBtn.addEventListener('click', () => this.accept());
    this.declineBtn.addEventListener('click', () => this.decline());

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isVisible()) this.decline();
    });

    // Prevent background scroll when modal is open
    const observer = new MutationObserver(() => {
      document.body.style.overflow = this.isVisible() ? 'hidden' : '';
    });
    observer.observe(this.modal, { attributes: true, attributeFilter: ['class'] });
  }

  show() {
    this.modal.classList.add('active');
    this.acceptBtn.focus();
  }

  hide() {
    this.modal.classList.remove('active');
  }

  isVisible() {
    return this.modal.classList.contains('active');
  }

  accept() {
    this.granted = true;
    this.hide();
    document.dispatchEvent(new CustomEvent('consent-granted'));
  }

  decline() {
    this.granted = false;
    this.hide();
    document.dispatchEvent(new CustomEvent('consent-declined'));
  }

  hasConsent() {
    return this.granted;
  }
}
