

const CONFIG = {
  carousel: {
    autoPlayDelay: 5000,
    transitionDuration: 500,
    swipeThreshold: 50
  },
  animations: {
    scrollThreshold: 0.1,
    scrollMargin: '0px 0px -50px 0px'
  },
  notifications: {
    duration: 5000,
    animationDuration: 300
  },
  performance: {
    throttleDelay: 16,
    debounceDelay: 300
  }
};


class AppState {
  constructor() {
    this.isScrolling = false;
    this.currentSlide = 0;
    this.autoPlayInterval = null;
    this.observers = new Map();
  }

  setScrolling(value) {
    this.isScrolling = value;
  }

  setCurrentSlide(index) {
    this.currentSlide = index;
  }

  setAutoPlayInterval(interval) {
    this.clearAutoPlay();
    this.autoPlayInterval = interval;
  }

  clearAutoPlay() {
    if (this.autoPlayInterval) {
      clearInterval(this.autoPlayInterval);
      this.autoPlayInterval = null;
    }
  }

  addObserver(name, observer) {
    this.observers.set(name, observer);
  }

  getObserver(name) {
    return this.observers.get(name);
  }

  cleanup() {
    this.clearAutoPlay();
    this.observers.forEach(observer => {
      if (observer?.disconnect) observer.disconnect();
    });
    this.observers.clear();
  }
}

const appState = new AppState();


const Utils = {
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  },

  throttle(func, limit) {
    let inThrottle;
    return function() {
      if (!inThrottle) {
        func.apply(this, arguments);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  },

  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  isValidPhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  },

  createElement(tag, attributes = {}, content = '') {
    const element = document.createElement(tag);
    Object.entries(attributes).forEach(([key, value]) => {
      if (key === 'className') {
        element.className = value;
      } else {
        element.setAttribute(key, value);
      }
    });
    if (content) element.innerHTML = content;
    return element;
  }
};


document.addEventListener('DOMContentLoaded', () => {
  try {
    initializeApplication();
  } catch (error) {
    console.error('Application initialization failed:', error);
    showNotification('Application failed to initialize', 'error');
  }
});

function initializeApplication() {
  const components = [
    initHamburgerMenu(),
    initImageCarousel(),
    initScrollAnimations(),
    initFormValidation(),
    initAccessibility(),
    initFAQAccordion(),
    initExpertModal(),
    initDownloadModal(),
    initProcessSteps(),
    initProcessImageNavigation()
  ];

  Promise.allSettled(components).then(results => {
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      console.warn(`${failures.length} component(s) failed to initialize`);
    }
  });
}


function initImageCarousel() {
  return new Promise((resolve, reject) => {
    try {
      const productGallery = document.querySelector('.product-gallery');
      if (!productGallery) {
        resolve('Carousel not found, skipping');
        return;
      }

      const carousel = new ImageCarousel(productGallery);
      carousel.init();
      resolve('Image carousel initialized');
    } catch (error) {
      reject(error);
    }
  });
}

class ImageCarousel {
  constructor(container) {
    this.container = container;
    this.slidesContainer = container.querySelector('.slides');
    this.slideImg = this.slidesContainer?.querySelector('img');
    this.thumbnails = container.querySelectorAll('.thumb');
    this.prevButton = container.querySelector('.prev');
    this.nextButton = container.querySelector('.next');
    this.currentIndex = 0;
    this.isTransitioning = false;
    this.touchStartX = 0;
    this.touchEndX = 0;

    this.slideImages = Array.from(this.thumbnails).map(thumb => {
      const img = thumb.querySelector('img');
      return img ? img.src : '';
    });

    this.nextSlide = this.nextSlide.bind(this);
    this.prevSlide = this.prevSlide.bind(this);
    this.goToSlide = this.goToSlide.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleTouchStart = this.handleTouchStart.bind(this);
    this.handleTouchEnd = this.handleTouchEnd.bind(this);
  }

  init() {
    if (this.slideImages.length === 0 || !this.slidesContainer) return;

    this.setupEventListeners();
    this.setupZoomFunctionality();
    this.startAutoPlay();
    this.updateThumbnails();
    this.updateAriaAttributes();
  }

  setupEventListeners() {

    this.prevButton?.addEventListener('click', this.prevSlide);
    this.nextButton?.addEventListener('click', this.nextSlide);

    this.thumbnails.forEach((thumb, index) => {
      thumb.addEventListener('click', () => this.goToSlide(index));
      thumb.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.goToSlide(index);
        }
      });
    });

    this.container.addEventListener('keydown', this.handleKeydown);

    this.container.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    this.container.addEventListener('touchend', this.handleTouchEnd, { passive: true });

    this.container.addEventListener('mouseenter', () => this.stopAutoPlay());
    this.container.addEventListener('mouseleave', () => this.startAutoPlay());
    this.container.addEventListener('focusin', () => this.stopAutoPlay());
    this.container.addEventListener('focusout', () => this.startAutoPlay());
  }

  setupZoomFunctionality() {
    if (!this.slidesContainer) return;

    const mainImg = this.slidesContainer.querySelector('img');
    if (!mainImg) return;

    if (window.matchMedia('(hover: none)').matches) return;

    const ZOOM_FACTOR = 2.5;
    const LENS_SIZE = 120;

    const lens = document.createElement('div');
    lens.className = 'zoom-lens';
    this.slidesContainer.appendChild(lens);

    const preview = document.createElement('div');
    preview.className = 'zoom-preview-panel';
    const previewImg = document.createElement('img');
    preview.appendChild(previewImg);
    this.container.appendChild(preview);

    const showZoom = () => {
      lens.style.display = 'block';
      preview.style.display = 'block';
      previewImg.src = mainImg.src;
    };

    const hideZoom = () => {
      lens.style.display = 'none';
      preview.style.display = 'none';
    };

    const moveZoom = (e) => {
      const rect = this.slidesContainer.getBoundingClientRect();
      let x = e.clientX - rect.left;
      let y = e.clientY - rect.top;

      x = Math.max(LENS_SIZE / 2, Math.min(rect.width - LENS_SIZE / 2, x));
      y = Math.max(LENS_SIZE / 2, Math.min(rect.height - LENS_SIZE / 2, y));

      lens.style.left = `${x - LENS_SIZE / 2}px`;
      lens.style.top  = `${y - LENS_SIZE / 2}px`;

      const pxRatio = x / rect.width;
      const pyRatio = y / rect.height;

      const previewW = preview.offsetWidth;
      const previewH = preview.offsetHeight;
      const bgW = previewW * ZOOM_FACTOR;
      const bgH = previewH * ZOOM_FACTOR;

      previewImg.style.width  = `${bgW}px`;
      previewImg.style.height = `${bgH}px`;
      previewImg.style.left   = `${-(pxRatio * bgW - previewW / 2)}px`;
      previewImg.style.top    = `${-(pyRatio * bgH - previewH / 2)}px`;
    };

    this.slidesContainer.addEventListener('mouseenter', showZoom);
    this.slidesContainer.addEventListener('mouseleave', hideZoom);
    this.slidesContainer.addEventListener('mousemove', moveZoom);

    this.zoomImg = previewImg;
  }

  nextSlide() {
    if (this.isTransitioning) return;
    this.goToSlide((this.currentIndex + 1) % this.slideImages.length);
  }

  prevSlide() {
    if (this.isTransitioning) return;
    this.goToSlide((this.currentIndex - 1 + this.slideImages.length) % this.slideImages.length);
  }

  goToSlide(index) {
    if (this.isTransitioning || index === this.currentIndex) return;

    this.isTransitioning = true;
    this.currentIndex = index;

    if (this.slideImg) {
      this.slideImg.src = this.slideImages[index];
      this.slideImg.alt = `Slide ${index + 1}`;
    }

    if (this.zoomImg) {
      this.zoomImg.src = this.slideImages[index];
    }

    this.updateThumbnails();
    this.updateAriaAttributes();

    setTimeout(() => {
      this.isTransitioning = false;
    }, CONFIG.carousel.transitionDuration);
  }

  updateThumbnails() {
    this.thumbnails.forEach((thumb, index) => {
      thumb.classList.toggle('active', index === this.currentIndex);
      thumb.setAttribute('aria-selected', index === this.currentIndex);
    });
  }

  updateAriaAttributes() {
    this.slidesContainer?.setAttribute('aria-hidden', 'false');
    if (this.prevButton) {
      this.prevButton.setAttribute('aria-label', `Go to slide ${this.currentIndex === 0 ? this.slideImages.length : this.currentIndex}`);
    }
    if (this.nextButton) {
      this.nextButton.setAttribute('aria-label', `Go to slide ${this.currentIndex + 2 > this.slideImages.length ? 1 : this.currentIndex + 2}`);
    }
  }

  handleKeydown(e) {
    const keyActions = {
      'ArrowLeft': () => this.prevSlide(),
      'ArrowRight': () => this.nextSlide(),
      'Home': () => this.goToSlide(0),
      'End': () => this.goToSlide(this.slideImages.length - 1)
    };

    if (keyActions[e.key]) {
      e.preventDefault();
      keyActions[e.key]();
    }
  }

  handleTouchStart(e) {
    this.touchStartX = e.changedTouches[0].screenX;
  }

  handleTouchEnd(e) {
    this.touchEndX = e.changedTouches[0].screenX;
    const diff = this.touchStartX - this.touchEndX;

    if (Math.abs(diff) > CONFIG.carousel.swipeThreshold) {
      diff > 0 ? this.nextSlide() : this.prevSlide();
    }
  }

  startAutoPlay() {
    this.stopAutoPlay();
    appState.setAutoPlayInterval(
      setInterval(() => this.nextSlide(), CONFIG.carousel.autoPlayDelay)
    );
  }

  stopAutoPlay() {
    appState.clearAutoPlay();
  }
}


function initScrollAnimations() {
  return new Promise((resolve, reject) => {
    try {
      if (!('IntersectionObserver' in window)) {
        resolve('IntersectionObserver not supported');
        return;
      }

      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('fade-in');
            observer.unobserve(entry.target);
          }
        });
      }, {
        threshold: CONFIG.animations.scrollThreshold,
        rootMargin: CONFIG.animations.scrollMargin
      });

      const animateElements = document.querySelectorAll(`
        .product-hero,
        .companies,
        .specs,
        .text-content,
        .applications-section,
        .process,
        .testimonials,
        .contact-form-section
      `);

      animateElements.forEach(el => observer.observe(el));
      appState.addObserver('scrollAnimations', observer);
      resolve('Scroll animations initialized');
    } catch (error) {
      reject(error);
    }
  });
}


function initFormValidation() {
  return new Promise((resolve, reject) => {
    try {
      const forms = document.querySelectorAll('form');
      if (forms.length === 0) {
        resolve('No forms found');
        return;
      }

      forms.forEach(form => {
        new FormValidator(form).init();
      });

      resolve('Form validation initialized');
    } catch (error) {
      reject(error);
    }
  });
}

class FormValidator {
  constructor(form) {
    this.form = form;
    this.inputs = form.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"]');
    this.submitButton = form.querySelector('button[type="submit"], .btn-primary');

    this.rules = {
      required: value => value.trim().length > 0,
      email: value => Utils.isValidEmail(value),
      phone: value => Utils.isValidPhone(value),
      minLength: (value, min = 2) => value.trim().length >= min
    };
  }

  init() {
    this.setupEventListeners();
    this.setupRealTimeValidation();
  }

  setupEventListeners() {
    this.form.addEventListener('submit', e => {
      e.preventDefault();
      this.handleSubmit();
    });
  }

  setupRealTimeValidation() {
    this.inputs.forEach(input => {
      input.addEventListener('blur', () => this.validateField(input));
      input.addEventListener('input', () => this.clearFieldError(input));
    });
  }

  async handleSubmit() {
    if (!this.validateForm()) {
      showNotification('Please fill in all required fields correctly', 'error');
      return;
    }

    try {
      this.setLoadingState(true);
      await new Promise(resolve => setTimeout(resolve, 1500));
      showNotification('Thank you! Your request has been submitted successfully', 'success');
      this.resetForm();
    } catch (error) {
      showNotification('Submission failed. Please try again', 'error');
    } finally {
      this.setLoadingState(false);
    }
  }

  validateForm() {
    return Array.from(this.inputs).every(input => this.validateField(input));
  }

  validateField(input) {
    const value = input.value.trim();
    const isRequired = input.hasAttribute('required') || input.placeholder.includes('*');

    this.clearFieldError(input);

    if (isRequired && !this.rules.required(value)) {
      this.setFieldError(input, 'This field is required');
      return false;
    }

    if (!value && !isRequired) return true;

    if (input.type === 'email' && !this.rules.email(value)) {
      this.setFieldError(input, 'Please enter a valid email address');
      return false;
    }

    if (input.type === 'tel' && !this.rules.phone(value)) {
      this.setFieldError(input, 'Please enter a valid phone number');
      return false;
    }

    if (!this.rules.minLength(value)) {
      this.setFieldError(input, 'Please enter at least 2 characters');
      return false;
    }

    return true;
  }

  setFieldError(input, message) {
    input.classList.add('error');
    input.setAttribute('aria-invalid', 'true');

    let errorElement = input.parentNode.querySelector('.error-message');
    if (!errorElement) {
      errorElement = Utils.createElement('div', {
        className: 'error-message',
        role: 'alert'
      });
      input.parentNode.appendChild(errorElement);
    }
    errorElement.textContent = message;
  }

  clearFieldError(input) {
    input.classList.remove('error');
    input.removeAttribute('aria-invalid');
    input.parentNode.querySelector('.error-message')?.remove();
  }

  setLoadingState(isLoading) {
    if (this.submitButton) {
      this.submitButton.disabled = isLoading;
      this.submitButton.classList.toggle('loading', isLoading);
      this.submitButton.textContent = isLoading ? 'Submitting...' : 'Submit';
    }
  }

  resetForm() {
    this.form.reset();
    this.inputs.forEach(input => this.clearFieldError(input));
  }
}


class NotificationManager {
  constructor() {
    this.notifications = new Set();
    this.container = this.createContainer();
  }

  createContainer() {
    const container = Utils.createElement('div', {
      className: 'notification-container',
      'aria-live': 'polite',
      'aria-atomic': 'true'
    });

    container.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      pointer-events: none;
    `;

    document.body.appendChild(container);
    return container;
  }

  show(message, type = 'info', duration = CONFIG.notifications.duration) {
    const notification = this.createNotification(message, type);
    this.notifications.add(notification);
    this.container.appendChild(notification);

    requestAnimationFrame(() => {
      notification.style.transform = 'translateX(0)';
      notification.style.opacity = '1';
    });

    setTimeout(() => this.remove(notification), duration);
    return notification;
  }

  createNotification(message, type) {
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6'
    };

    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    const notification = Utils.createElement('div', {
      className: `notification notification-${type}`,
      role: 'alert'
    });

    notification.style.cssText = `
      background: ${colors[type] || colors.info};
      color: white;
      padding: 16px 20px;
      border-radius: 8px;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
      margin-bottom: 12px;
      max-width: 400px;
      transform: translateX(100%);
      opacity: 0;
      transition: all ${CONFIG.notifications.animationDuration}ms ease;
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 12px;
    `;

    const icon = Utils.createElement('span', {}, icons[type] || icons.info);
    const text = Utils.createElement('span', {}, message);
    const closeBtn = Utils.createElement('button', {
      className: 'notification-close',
      'aria-label': 'Close notification'
    }, '×');

    closeBtn.style.cssText = `
      background: none;
      border: none;
      color: white;
      font-size: 20px;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: background-color 0.2s;
      margin-left: auto;
    `;

    closeBtn.addEventListener('click', () => this.remove(notification));
    closeBtn.addEventListener('mouseenter', () => {
      closeBtn.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
    });
    closeBtn.addEventListener('mouseleave', () => {
      closeBtn.style.backgroundColor = 'transparent';
    });

    notification.appendChild(icon);
    notification.appendChild(text);
    notification.appendChild(closeBtn);

    return notification;
  }

  remove(notification) {
    if (!this.notifications.has(notification)) return;

    notification.style.transform = 'translateX(100%)';
    notification.style.opacity = '0';

    setTimeout(() => {
      notification.parentNode?.removeChild(notification);
      this.notifications.delete(notification);
    }, CONFIG.notifications.animationDuration);
  }

  clearAll() {
    this.notifications.forEach(notification => this.remove(notification));
  }
}

const notificationManager = new NotificationManager();

function showNotification(message, type = 'info', duration) {
  return notificationManager.show(message, type, duration);
}


function initAccessibility() {
  return new Promise((resolve, reject) => {
    try {

      const main = document.querySelector('main');
      if (main && !main.id) main.id = 'main';

      document.querySelectorAll('button:not([aria-label]):not([aria-labelledby])').forEach(button => {
        if (!button.textContent.trim()) {
          button.setAttribute('aria-label', 'Button');
        }
      });

      document.querySelectorAll('input:not([aria-label]):not([aria-labelledby])').forEach(input => {
        if (input.placeholder) {
          input.setAttribute('aria-label', input.placeholder);
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          document.querySelector('.modal.active, .overlay.active')?.classList.remove('active');
        }
      });

      resolve('Accessibility initialized');
    } catch (error) {
      reject(error);
    }
  });
}


function initFAQAccordion() {
  return new Promise((resolve, reject) => {
    try {
      const faqSection = document.querySelector('.faq');
      if (!faqSection) {
        resolve('FAQ section not found');
        return;
      }

      const faqItems = faqSection.querySelectorAll('.faq-item');

      faqItems.forEach((item, index) => {
        const question = item.querySelector('h3');
        const answer = item.querySelector('p');

        if (!question) return;

        question.setAttribute('role', 'button');
        question.setAttribute('tabindex', '0');
        question.setAttribute('id', `faq-question-${index}`);

        const isActive = item.classList.contains('active');
        question.setAttribute('aria-expanded', isActive ? 'true' : 'false');

        if (answer) {
          answer.setAttribute('id', `faq-answer-${index}`);
          answer.setAttribute('aria-labelledby', `faq-question-${index}`);
          question.setAttribute('aria-controls', `faq-answer-${index}`);
        }

        question.addEventListener('click', () => toggleFAQ(item, faqItems));
        question.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleFAQ(item, faqItems);
          }
        });
      });

      function toggleFAQ(currentItem, allItems) {
        const isExpanded = currentItem.classList.contains('active');

        allItems.forEach(item => {
          item.classList.remove('active');
          const q = item.querySelector('h3');
          if (q) q.setAttribute('aria-expanded', 'false');
        });

        if (!isExpanded) {
          currentItem.classList.add('active');
          const q = currentItem.querySelector('h3');
          if (q) q.setAttribute('aria-expanded', 'true');
        }
      }

      resolve('FAQ accordion initialized');
    } catch (error) {
      reject(error);
    }
  });
}


const slider = document.querySelector('.testimonial-grid');
if (slider) {
  let isDown = false;
  let startX;
  let scrollLeft;

  slider.addEventListener('mousedown', (e) => {
    isDown = true;
    slider.classList.add('active');
    startX = e.pageX - slider.offsetLeft;
    scrollLeft = slider.scrollLeft;
  });

  slider.addEventListener('mouseleave', () => {
    isDown = false;
  });

  slider.addEventListener('mouseup', () => {
    isDown = false;
  });

  slider.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - slider.offsetLeft;
    const walk = (x - startX) * 2;
    slider.scrollLeft = scrollLeft - walk;
  });

  setInterval(() => {
    if (!isDown) {
      if (slider.scrollLeft + slider.offsetWidth >= slider.scrollWidth) {
        slider.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        slider.scrollBy({ left: 404, behavior: 'smooth' });
      }
    }
  }, 5000);
}


window.addEventListener('beforeunload', () => {
  appState.cleanup();
  notificationManager.clearAll();
});

window.AppUtils = {
  Utils,
  showNotification,
  appState,
  CONFIG
};


function initExpertModal() {
  return new Promise((resolve, reject) => {
    try {
      const expertBtn = document.querySelector('.btn-expert');
      const modal = document.getElementById('expertModal');
      const modalClose = document.querySelector('.modal-close');
      const expertForm = document.getElementById('expertForm');
      const submitBtn = document.querySelector('.btn-submit');

      if (!expertBtn || !modal) {
        resolve('Expert modal elements not found');
        return;
      }

      expertBtn.addEventListener('click', () => {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
      });

      if (modalClose) {
        modalClose.addEventListener('click', () => {
          closeExpertModal();
        });
      }

      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeExpertModal();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
          closeExpertModal();
        }
      });

      if (submitBtn) {
        submitBtn.addEventListener('click', (e) => {
          e.preventDefault();
          handleExpertFormSubmit();
        });
      }

      if (expertForm) {
        expertForm.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleExpertFormSubmit();
          }
        });
      }

      function closeExpertModal() {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
      }

      function handleExpertFormSubmit() {
        const fullNameInput = expertForm.querySelector('input[placeholder="Full Name"]');
        const companyNameInput = expertForm.querySelector('input[placeholder="Company Name"]');
        const emailInput = expertForm.querySelector('input[placeholder="Email Address"]');
        const phoneInput = expertForm.querySelector('.phone-number');
        const countryCodeSelect = document.getElementById('countryCode');

        const data = {
          fullName: fullNameInput.value.trim(),
          companyName: companyNameInput.value.trim(),
          email: emailInput.value.trim(),
          countryCode: countryCodeSelect.value,
          phone: phoneInput.value.trim()
        };

        if (!data.fullName) {
          showNotification('Please enter your full name', 'error');
          fullNameInput.focus();
          return;
        }

        if (!data.companyName) {
          showNotification('Please enter your company name', 'error');
          companyNameInput.focus();
          return;
        }

        if (!data.email) {
          showNotification('Please enter your email address', 'error');
          emailInput.focus();
          return;
        }

        if (!data.phone) {
          showNotification('Please enter your phone number', 'error');
          phoneInput.focus();
          return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
          showNotification('Please enter a valid email address', 'error');
          emailInput.focus();
          return;
        }

        const phoneRegex = /^\d{10}$/;
        if (!phoneRegex.test(data.phone)) {
          showNotification('Please enter a valid 10-digit phone number', 'error');
          phoneInput.focus();
          return;
        }

        showNotification('Thank you! Our expert will contact you soon.', 'success');

        expertForm.reset();
        setTimeout(() => {
          closeExpertModal();
        }, 1500);

        console.log('Expert form submitted:', data);
      }

      resolve('Expert modal initialized');
    } catch (error) {
      reject(error);
    }
  });
}


function initDownloadModal() {
  return new Promise((resolve, reject) => {
    try {
      const downloadLinks = document.querySelectorAll('.download-link');
      const downloadModal = document.getElementById('downloadModal');
      const downloadModalClose = downloadModal?.querySelector('.modal-close');
      const downloadForm = document.getElementById('downloadForm');
      const downloadSubmitBtn = downloadModal?.querySelector('.btn-submit');
      const downloadModalTitle = document.getElementById('downloadModalTitle');

      if (downloadLinks.length === 0 || !downloadModal) {
        resolve('Download modal elements not found');
        return;
      }

      let currentResourceName = '';

      downloadLinks.forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const resourceItem = link.closest('.resource-item');
          const resourceName = resourceItem?.querySelector('p')?.textContent || 'Resource';
          currentResourceName = resourceName;

          if (downloadModalTitle) {
            downloadModalTitle.textContent = `Let us email the ${resourceName} to you`;
          }
          
          downloadModal.classList.add('active');
          document.body.style.overflow = 'hidden';
        });
      });

      if (downloadModalClose) {
        downloadModalClose.addEventListener('click', () => {
          closeDownloadModal();
        });
      }

      downloadModal.addEventListener('click', (e) => {
        if (e.target === downloadModal) {
          closeDownloadModal();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && downloadModal.classList.contains('active')) {
          closeDownloadModal();
        }
      });

      if (downloadSubmitBtn) {
        downloadSubmitBtn.addEventListener('click', (e) => {
          e.preventDefault();
          handleDownloadFormSubmit();
        });
      }

      if (downloadForm) {
        downloadForm.addEventListener('keypress', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleDownloadFormSubmit();
          }
        });
      }

      function closeDownloadModal() {
        downloadModal.classList.remove('active');
        document.body.style.overflow = 'auto';
      }

      function handleDownloadFormSubmit() {
        const emailInput = document.getElementById('downloadEmail');
        const contactInput = document.getElementById('downloadContact');

        const data = {
          email: emailInput.value.trim(),
          contact: contactInput.value.trim(),
          resource: currentResourceName
        };

        if (!data.email) {
          showNotification('Please enter your email address', 'error');
          emailInput.focus();
          return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
          showNotification('Please enter a valid email address', 'error');
          emailInput.focus();
          return;
        }

        if (data.contact) {
          const phoneRegex = /^\+?[\d\s\-()]{10,}$/;
          if (!phoneRegex.test(data.contact)) {
            showNotification('Please enter a valid contact number', 'error');
            contactInput.focus();
            return;
          }
        }

        showNotification(`Thank you! ${data.resource} will be sent to ${data.email}`, 'success');

        downloadForm.reset();
        setTimeout(() => {
          closeDownloadModal();
        }, 1500);

        console.log('Download form submitted:', data);
      }

      resolve('Download modal initialized');
    } catch (error) {
      reject(error);
    }
  });
}


function initProcessSteps() {
  return new Promise((resolve, reject) => {
    try {
      const processSteps = document.querySelectorAll('.process-steps span');
      const processTitle = document.querySelector('.process-detail h3');
      const processDescription = document.querySelector('.process-detail p');
      const processList = document.querySelector('.process-features');
      const processImage = document.querySelector('.process-image-container img');

      if (processSteps.length === 0) {
        resolve('Process steps not found');
        return;
      }

      const stepContent = {
        'Raw Material': {
          title: 'High-Grade Raw Material Selection',
          description: 'Vacuum sizing tanks ensure precise outer diameter while internal pressure maintains perfect roundness and wall thickness uniformity.',
          features: ['PE100 grade material', 'Optimal molecular weight distribution'],
          image: 'assets/images/product.jpg'
        },
        'Extrusion': {
          title: 'Advanced Extrusion Technology',
          description: 'Our state-of-the-art extrusion process uses precision-engineered dies to create pipes with consistent wall thickness and dimensional accuracy.',
          features: ['High-speed extrusion capability', 'Temperature-controlled process', 'Real-time monitoring systems'],
          image: 'assets/images/HDPE Fittings & Accessories.jpg'
        },
        'Cooling': {
          title: 'Efficient Cooling System',
          description: 'Advanced cooling technology ensures uniform cooling of extruded pipes, preventing warping and maintaining structural integrity.',
          features: ['Water spray cooling', 'Controlled cooling rate', 'Prevents thermal stress'],
          image: 'assets/images/product.jpg'
        },
        'Sizing': {
          title: 'Precision Sizing Process',
          description: 'Vacuum sizing tanks ensure precise outer diameter while internal pressure maintains perfect roundness and wall thickness uniformity.',
          features: ['Vacuum sizing technology', 'Precision diameter control', 'Wall thickness uniformity'],
          image: 'assets/images/HDPE Fittings & Accessories.jpg'
        },
        'Quality Control': {
          title: 'Rigorous Quality Control',
          description: 'Every pipe undergoes comprehensive testing to ensure it meets international standards and customer specifications.',
          features: ['Dimensional verification', 'Pressure testing', 'Material certification'],
          image: 'assets/images/product.jpg'
        },
        'Marking': {
          title: 'Professional Marking',
          description: 'Pipes are marked with essential information including specifications, batch numbers, and manufacturing date for traceability.',
          features: ['Laser marking technology', 'Clear identification', 'Batch traceability'],
          image: 'assets/images/HDPE Fittings & Accessories.jpg'
        },
        'Cutting': {
          title: 'Precision Cutting',
          description: 'Automated cutting systems ensure pipes are cut to exact lengths with clean, burr-free edges.',
          features: ['Automated cutting systems', 'Precise length control', 'Clean edge finishing'],
          image: 'assets/images/product.jpg'
        },
        'Packaging': {
          title: 'Secure Packaging',
          description: 'Pipes are carefully packaged to protect them during transportation and storage while maintaining easy handling.',
          features: ['Protective wrapping', 'Secure bundling', 'Damage prevention'],
          image: 'assets/images/HDPE Fittings & Accessories.jpg'
        }
      };

      processSteps.forEach(step => {
        step.addEventListener('click', () => {
          const stepName = step.textContent.trim();
          const content = stepContent[stepName];

          if (content) {

            processSteps.forEach(s => {
              s.classList.remove('active');
            });

            step.classList.add('active');

            if (processTitle) processTitle.textContent = content.title;
            if (processDescription) processDescription.textContent = content.description;

            if (processList) {
              processList.innerHTML = '';
              content.features.forEach(feature => {
                const li = document.createElement('li');
                li.textContent = feature;
                processList.appendChild(li);
              });
            }

            if (processImage) {
              processImage.style.opacity = '0.5';
              setTimeout(() => {
                processImage.src = content.image;
                processImage.style.opacity = '1';
              }, 150);
            }
          }
        });

        step.setAttribute('role', 'button');
        step.setAttribute('tabindex', '0');
        step.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            step.click();
          }
        });
      });

      resolve('Process steps initialized');
    } catch (error) {
      reject(error);
    }
  });
}


function initLogoCarousel() {
  const logoGrid = document.querySelector('.logo-grid');
  if (!logoGrid) return;

  const content = logoGrid.innerHTML;

  logoGrid.innerHTML += content;

  let position = 0;
  const speed = 0.4;

  function animate() {
    position += speed;

    if (position >= logoGrid.scrollWidth / 2) {
      position = 0;
    }

    logoGrid.style.transform = `translateX(-${position}px)`;

    requestAnimationFrame(animate);
  }

  animate();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initLogoCarousel);
} else {
  initLogoCarousel();
}


function initHamburgerMenu() {
  return new Promise((resolve, reject) => {
    try {
      const hamburger = document.getElementById('hamburger');
      const navLinks = document.getElementById('navLinks');
      const navItems = navLinks?.querySelectorAll('li');

      if (!hamburger || !navLinks) {
        resolve('Hamburger menu elements not found');
        return;
      }

      hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        navLinks.classList.toggle('active');
      });

      navItems?.forEach(item => {
        item.addEventListener('click', () => {
          hamburger.classList.remove('active');
          navLinks.classList.remove('active');
        });
      });

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.navbar')) {
          hamburger.classList.remove('active');
          navLinks.classList.remove('active');
        }
      });

      const dropdowns = navLinks.querySelectorAll('.dropdown');
      dropdowns.forEach(dropdown => {
        const dropbtn = dropdown.querySelector('.dropbtn');
        dropbtn?.addEventListener('click', (e) => {
          e.preventDefault();
          dropdown.classList.toggle('active');
        });
      });

      window.addEventListener('resize', () => {
        if (window.innerWidth > 767) {
          hamburger.classList.remove('active');
          navLinks.classList.remove('active');
          dropdowns.forEach(d => d.classList.remove('active'));
        }
      });

      resolve('Hamburger menu initialized');
    } catch (error) {
      reject(error);
    }
  });
}


function initProcessImageNavigation() {
  return new Promise((resolve, reject) => {
    try {
      const processPrevBtn = document.getElementById('processPrevBtn');
      const processNextBtn = document.getElementById('processNextBtn');
      const processImage = document.querySelector('.process-image-container img');
      const processSteps = document.querySelectorAll('.process-steps span');
      const processDataH3 = document.querySelector('.process-data h3');
      const processDataP = document.querySelector('.process-data p');
      const processFeatures = document.querySelector('.process-features');

      if (!processPrevBtn || !processNextBtn || !processImage || processSteps.length === 0) {
        resolve('Process navigation buttons not found');
        return;
      }

      const processData = [
        {
          title: 'High-Grade Raw Material Selection',
          description: 'Vacuum sizing tanks ensure precise outer diameter while internal pressure maintains perfect roundness and wall thickness uniformity.',
          features: ['PE100 grade material', 'Optimal molecular weight distribution']
        },
        {
          title: 'Precision Extrusion Process',
          description: 'Our state-of-the-art extrusion technology ensures consistent quality and optimal material properties in every pipe.',
          features: ['Advanced extrusion equipment', 'Real-time quality monitoring']
        },
        {
          title: 'Cooling & Sizing',
          description: 'Controlled cooling and sizing ensures dimensional accuracy and perfect roundness for all pipe specifications.',
          features: ['Vacuum sizing tanks', 'Precision cooling systems']
        },
        {
          title: 'Quality Control',
          description: 'Comprehensive testing and inspection at every stage ensures only the highest quality pipes reach our customers.',
          features: ['Pressure testing', 'Dimensional verification']
        },
        {
          title: 'Marking & Identification',
          description: 'Each pipe is marked with specifications, batch numbers, and certification details for complete traceability.',
          features: ['Batch tracking', 'Certification marking']
        },
        {
          title: 'Cutting to Length',
          description: 'Precision cutting equipment ensures exact lengths according to customer specifications.',
          features: ['Precision cutting', 'Custom lengths available']
        },
        {
          title: 'Final Inspection',
          description: 'Final visual and dimensional inspection before packaging ensures product excellence.',
          features: ['Visual inspection', 'Final testing']
        },
        {
          title: 'Professional Packaging',
          description: 'Secure packaging protects pipes during transport and storage while maintaining product integrity.',
          features: ['Protective wrapping', 'Secure bundling']
        }
      ];

      const processImages = [
        'assets/images/product.jpg',
        'assets/images/HDPE Fittings & Accessories.jpg',
        'assets/images/Professional Installation Services.jpg'
      ];

      let currentImageIndex = 0;

      const updateImage = (index) => {
        if (index >= 0 && index < processData.length) {
          currentImageIndex = index;

          const imageIndex = index % processImages.length;
          processImage.src = processImages[imageIndex];
          processImage.style.transition = 'opacity 0.3s ease';

          updateProcessContent(index);

          updateActiveTab(index);
        }
      };

      const updateProcessContent = (index) => {
        if (processData[index]) {
          const data = processData[index];
          
          if (processDataH3) {
            processDataH3.textContent = data.title;
          }
          
          if (processDataP) {
            processDataP.textContent = data.description;
          }
          
          if (processFeatures) {
            processFeatures.innerHTML = data.features
              .map(feature => `<li>${feature}</li>`)
              .join('');
          }
        }
      };

      const updateActiveTab = (index) => {

        processSteps.forEach(step => step.classList.remove('active'));

        if (index < processSteps.length) {
          processSteps[index].classList.add('active');
        }
      };

      processPrevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const newIndex = (currentImageIndex - 1 + processData.length) % processData.length;
        updateImage(newIndex);
      });

      processNextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const newIndex = (currentImageIndex + 1) % processData.length;
        updateImage(newIndex);
      });

      processSteps.forEach((step, index) => {
        step.addEventListener('click', () => {
          updateImage(index);
        });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') {
          processPrevBtn.click();
        } else if (e.key === 'ArrowRight') {
          processNextBtn.click();
        }
      });

      updateImage(0);

      resolve('Process image navigation initialized');
    } catch (error) {
      reject(error);
    }
  });
}

