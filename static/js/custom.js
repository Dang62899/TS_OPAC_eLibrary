// Dark Mode Toggle
let darkModeManager;

class DarkModeManager {
    constructor() {
        this.storageKey = 'theme-preference';
        this.init();
    }

    init() {
        // Load saved preference, default to light theme
        let theme = localStorage.getItem(this.storageKey);
        if (!theme) {
            // Default to light theme (not system preference)
            theme = 'light';
        }
        
        // Apply the theme immediately
        this.applyTheme(theme);
        
        // Setup button click handler - with retry if button doesn't exist yet
        this.setupButtonListener();
    }

    setupButtonListener() {
        const btn = document.getElementById('darkModeToggle');
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.toggleTheme();
            });
        } else {
            // Retry after a short delay if button doesn't exist yet
            setTimeout(() => this.setupButtonListener(), 100);
        }
    }

    applyTheme(theme) {
        // Set the data-theme attribute on html element
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(this.storageKey, theme);
        
        // Update button icon if it exists
        this.updateButtonIcon(theme);
    }

    setTheme(theme) {
        // Alias for backwards compatibility
        this.applyTheme(theme);
    }

    updateButtonIcon(theme) {
        const btn = document.getElementById('darkModeToggle');
        if (btn) {
            const icon = btn.querySelector('i');
            if (icon) {
                if (theme === 'dark') {
                    icon.className = 'bi bi-sun-fill';
                    btn.style.backgroundColor = '#fff';
                    btn.style.color = '#333';
                } else {
                    icon.className = 'bi bi-moon-fill';
                    btn.style.backgroundColor = '#e9ecef';
                    btn.style.color = '#333';
                }
            }
        }
    }

    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const newTheme = current === 'light' ? 'dark' : 'light';
        console.log(`Toggling theme from ${current} to ${newTheme}`);
        this.applyTheme(newTheme);
        
        // Fire custom event for any listeners
        window.dispatchEvent(new CustomEvent('theme-changed', { 
            detail: { theme: newTheme }
        }));
    }
}

// Initialize dark mode immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        darkModeManager = new DarkModeManager();
    });
} else {
    // DOM is already ready
    darkModeManager = new DarkModeManager();
}

// Toast Notification System
class Toast {
    static show(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toastContainer') || this.createContainer();
        
        const toast = document.createElement('div');
        toast.className = `alert alert-${type} fade-in`;
        toast.style.position = 'absolute';
        toast.style.top = '20px';
        toast.style.right = '20px';
        toast.style.minWidth = '300px';
        toast.style.zIndex = '9999';
        toast.innerHTML = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    static createContainer() {
        const container = document.createElement('div');
        container.id = 'toastContainer';
        container.style.position = 'fixed';
        document.body.appendChild(container);
        return container;
    }

    static success(message) {
        this.show(message, 'success');
    }

    static error(message) {
        this.show(message, 'danger');
    }

    static info(message) {
        this.show(message, 'info');
    }

    static warning(message) {
        this.show(message, 'warning');
    }
}

// Utility Functions
const Utils = {
    // Format number with commas
    formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },

    // Format date
    formatDate(date, format = 'MM/DD/YYYY') {
        const d = new Date(date);
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return format.replace('MM', month).replace('DD', day).replace('YYYY', year);
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Show loading state
    showLoading(element) {
        element.classList.add('loading');
        element.disabled = true;
    },

    // Hide loading state
    hideLoading(element) {
        element.classList.remove('loading');
        element.disabled = false;
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Auto-focus barcode input fields
    const barcodeInput = document.querySelector('input[name="barcode"]');
    if (barcodeInput) {
        barcodeInput.focus();
    }

    // Setup search autocomplete
    setupSearchAutocomplete();

    // Setup form validation
    setupFormValidation();

    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        const stored = localStorage.getItem('theme-preference');
        if (!stored) {
            // Re-initialize dark mode manager if no preference stored
            darkModeManager = new DarkModeManager();
        }
    });
});

// Search Autocomplete
function setupSearchAutocomplete() {
    const searchInput = document.querySelector('input[name="query"], input[name="q"]');
    if (!searchInput) return;
    const suggestionsUrl = searchInput.form?.dataset.suggestionsUrl || '/search-suggestions/';

    searchInput.addEventListener('input', Utils.debounce(async function(e) {
        const query = e.target.value.trim();
        if (query.length < 2) {
            clearSuggestions();
            return;
        }

        try {
            const url = new URL(suggestionsUrl, window.location.origin);
            url.searchParams.set('query', query);
            const response = await fetch(url);
            const data = await response.json();
            displaySuggestions(data.suggestions, searchInput);
        } catch (error) {
            console.error('Search autocomplete error:', error);
        }
    }, 300));

    document.addEventListener('click', function(e) {
        if (e.target !== searchInput && !e.target.closest('.suggestion-list')) {
            clearSuggestions();
        }
    });
}

function displaySuggestions(suggestions, input) {
    clearSuggestions();
    
    if (!suggestions.length) return;

    const list = document.createElement('ul');
    list.className = 'suggestion-list list-unstyled position-absolute bg-white border rounded shadow-sm';
    list.style.zIndex = '100';
    list.style.maxHeight = '300px';
    list.style.overflowY = 'auto';
    list.style.width = input.offsetWidth + 'px';

    suggestions.forEach(suggestion => {
        const li = document.createElement('li');
        li.className = 'p-2 cursor-pointer hover-bg-light';
        li.textContent = suggestion;
        li.addEventListener('click', () => {
            input.value = suggestion;
            input.form.submit();
        });
        list.appendChild(li);
    });

    input.parentElement.style.position = 'relative';
    input.parentElement.appendChild(list);
}

function clearSuggestions() {
    const list = document.querySelector('.suggestion-list');
    if (list) list.remove();
}

// Form Validation
function setupFormValidation() {
    const forms = document.querySelectorAll('form[novalidate]');
    
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!form.checkValidity()) {
                e.preventDefault();
                e.stopPropagation();
            }
            form.classList.add('was-validated');
        });
    });
}

// Animate count-up numbers
function animateCountUp(element, target, duration = 1000) {
    let current = 0;
    const increment = target / (duration / 16);
    const interval = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(interval);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

// Loading States Manager
class LoadingStatesManager {
    constructor() {
        this.progressBar = null;
        this.overlay = null;
        this.init();
    }

    init() {
        // Create progress bar element
        const existingBar = document.querySelector('.progress-loading');
        if (!existingBar) {
            this.progressBar = document.createElement('div');
            this.progressBar.className = 'progress-loading';
            this.progressBar.style.display = 'none';
            document.body.prepend(this.progressBar);
        } else {
            this.progressBar = existingBar;
        }

        // Create overlay element
        const existingOverlay = document.querySelector('.loading-overlay');
        if (!existingOverlay) {
            this.overlay = document.createElement('div');
            this.overlay.className = 'loading-overlay';
            this.overlay.innerHTML = `
                <div class="text-center">
                    <div class="spinner"></div>
                    <p class="mt-3 text-white">Loading...</p>
                </div>
            `;
            document.body.appendChild(this.overlay);
        } else {
            this.overlay = existingOverlay;
        }

        // Setup page transition events
        this.setupPageTransitions();
    }

    showProgress() {
        if (this.progressBar) {
            this.progressBar.style.display = 'block';
        }
    }

    hideProgress() {
        if (this.progressBar) {
            this.progressBar.style.display = 'none';
        }
    }

    showOverlay(text = 'Loading...') {
        if (this.overlay) {
            this.overlay.classList.add('active');
            const p = this.overlay.querySelector('p');
            if (p) p.textContent = text;
        }
    }

    hideOverlay() {
        if (this.overlay) {
            this.overlay.classList.remove('active');
        }
    }

    setupPageTransitions() {
        // Show loading on link clicks (except external links and anchors)
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href]');
            if (link && !link.hasAttribute('target') && !link.href.includes('#') && !link.href.includes('javascript:')) {
                const isSameOrigin = new URL(link.href, window.location.origin).origin === window.location.origin;
                if (isSameOrigin) {
                    this.showProgress();
                }
            }
        });

        // Show loading on form submits
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.method.toUpperCase() === 'POST') {
                this.showProgress();
            }
        });

        // Hide progress when page is fully loaded
        window.addEventListener('load', () => {
            setTimeout(() => this.hideProgress(), 500);
        });
    }

    // Create skeleton loader HTML
    createSkeletonCard(lines = 3) {
        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-card-wrapper fade-in';
        let html = `<div class="skeleton skeleton-title"></div>`;
        
        for (let i = 0; i < lines; i++) {
            const width = i === lines - 1 ? '60%' : '100%';
            html += `<div class="skeleton skeleton-text" style="width: ${width}"></div>`;
        }
        
        skeleton.innerHTML = html;
        return skeleton;
    }

    // Replace element with skeleton
    replaceWithSkeleton(element, count = 1) {
        const parent = element.parentNode;
        for (let i = 0; i < count; i++) {
            parent.insertBefore(this.createSkeletonCard(), element);
        }
        element.style.display = 'none';
    }

    // Replace skeleton with actual content
    replaceSkeleton(skeletonElement, contentElement) {
        skeletonElement.parentNode.replaceChild(contentElement, skeletonElement);
        contentElement.classList.add('fade-in');
    }
}

// Initialize loading states manager
let loadingManager;
document.addEventListener('DOMContentLoaded', function() {
    loadingManager = new LoadingStatesManager();
    window.loadingManager = loadingManager;
});

// Utility function to show loading on button
function showButtonLoading(button) {
    if (button) {
        button.classList.add('loading');
        button.disabled = true;
        const originalText = button.dataset.originalText || button.innerHTML;
        button.dataset.originalText = originalText;
        button.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Loading...';
    }
}

// Utility function to hide loading on button
function hideButtonLoading(button) {
    if (button) {
        button.classList.remove('loading');
        button.disabled = false;
        if (button.dataset.originalText) {
            button.innerHTML = button.dataset.originalText;
            delete button.dataset.originalText;
        }
    }
}

// Utility function to fetch with loading state
async function fetchWithLoading(url, options = {}) {
    try {
        loadingManager.showProgress();
        const response = await fetch(url, options);
        loadingManager.hideProgress();
        return response;
    } catch (error) {
        loadingManager.hideProgress();
        throw error;
    }
}

// Star Rating Display Helper
class StarRating {
    static createStars(rating, count = null) {
        let html = '<div class="star-rating">';
        const fullStars = Math.floor(rating);
        const hasHalf = rating % 1 !== 0;

        for (let i = 0; i < 5; i++) {
            if (i < fullStars) {
                html += '<span class="star">★</span>';
            } else if (i === fullStars && hasHalf) {
                html += '<span class="star">⯨</span>';
            } else {
                html += '<span class="star empty">☆</span>';
            }
        }

        html += `<span class="rating-value">${rating.toFixed(1)}</span>`;
        if (count !== null) {
            html += `<span class="rating-count">(${count})</span>`;
        }
        html += '</div>';
        return html;
    }

    static displayRating(element, rating, count = null) {
        if (element) {
            element.innerHTML = this.createStars(rating, count);
        }
    }
}

// Wishlist Manager
class WishlistManager {
    constructor() {
        this.setupWishlistButtons();
    }

    setupWishlistButtons() {
        document.querySelectorAll('.btn-wishlist').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleWishlist(button);
            });
        });
    }

    async toggleWishlist(button) {
        const publicationId = button.dataset.publicationId;
        if (!publicationId) return;

        try {
            const response = await fetch(`/catalog/publication/${publicationId}/wishlist/toggle/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCsrfToken()
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.in_wishlist) {
                    button.classList.add('in-wishlist');
                    Toast.success('Added to wishlist');
                } else {
                    button.classList.remove('in-wishlist');
                    Toast.info('Removed from wishlist');
                }
            }
        } catch (error) {
            console.error('Wishlist toggle error:', error);
            Toast.error('Error updating wishlist');
        }
    }

    getCsrfToken() {
        return document.querySelector('[name=csrfmiddlewaretoken]')?.value || 
               document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=')[1] || '';
    }
}

// Reading Progress Manager
class ReadingProgressManager {
    constructor() {
        this.setupProgressInputs();
    }

    setupProgressInputs() {
        document.querySelectorAll('[data-reading-progress]').forEach(form => {
            form.addEventListener('change', (e) => {
                this.updateProgress(e.target.form);
            });
        });
    }

    async updateProgress(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch(form.action, {
                method: 'POST',
                body: formData,
                headers: {
                    'X-CSRFToken': this.getCsrfToken()
                }
            });

            if (response.ok) {
                Toast.success('Reading progress updated');
            }
        } catch (error) {
            console.error('Progress update error:', error);
            Toast.error('Error updating progress');
        }
    }

    getCsrfToken() {
        return document.querySelector('[name=csrfmiddlewaretoken]')?.value || 
               document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=')[1] || '';
    }
}

// Quick View Modal Helper
class QuickViewModal {
    constructor() {
        this.modal = null;
        this.setupQuickViewButtons();
    }

    setupQuickViewButtons() {
        document.querySelectorAll('[data-quick-view]').forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                this.showQuickView(button.dataset.publicationId);
            });
        });

        // Close modal on background click
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.style.display = 'none';
            }
        });
    }

    async showQuickView(publicationId) {
        try {
            const response = await fetch(`/catalog/publication/${publicationId}/quick-view/`);
            const html = await response.text();
            
            if (!this.modal) {
                this.createModal();
            }

            const modalContent = this.modal.querySelector('.modal-body');
            modalContent.innerHTML = html;
            this.modal.style.display = 'block';
        } catch (error) {
            console.error('Quick view error:', error);
            Toast.error('Error loading publication details');
        }
    }

    createModal() {
        this.modal = document.createElement('div');
        this.modal.className = 'modal fade';
        this.modal.id = 'quickViewModal';
        this.modal.style.display = 'none';
        this.modal.innerHTML = `
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Publication Details</h5>
                        <button type="button" class="btn-close" onclick="document.getElementById('quickViewModal').style.display='none'"></button>
                    </div>
                    <div class="modal-body"></div>
                </div>
            </div>
        `;
        document.body.appendChild(this.modal);
    }
}

// Initialize publication card features
document.addEventListener('DOMContentLoaded', function() {
    if (document.querySelector('.btn-wishlist')) {
        new WishlistManager();
    }
    if (document.querySelector('[data-reading-progress]')) {
        new ReadingProgressManager();
    }
    if (document.querySelector('[data-quick-view]')) {
        new QuickViewModal();
    }
});

// Enhanced Notification System
class NotificationManager {
    constructor() {
        this.toastContainer = null;
        this.soundEnabled = true;
        this.soundVolume = 70;
        // WebSocket intentionally NOT included - use AJAX/polling instead
        this.init();
    }

    init() {
        this.createToastContainer();
        this.loadNotificationSettings();
        this.setupNotificationBell();
        // WebSocket disabled - system uses polling/AJAX for notifications
    }

    createToastContainer() {
        if (document.getElementById('toastContainer')) return;
        
        this.toastContainer = document.createElement('div');
        this.toastContainer.id = 'toastContainer';
        this.toastContainer.className = 'toast-container';
        document.body.appendChild(this.toastContainer);
    }

    loadNotificationSettings() {
        // Load from localStorage or defaults
        const settings = JSON.parse(localStorage.getItem('notification-settings') || '{}');
        this.soundEnabled = settings.soundEnabled !== false;
        this.soundVolume = settings.soundVolume || 70;
    }

    saveNotificationSettings() {
        localStorage.setItem('notification-settings', JSON.stringify({
            soundEnabled: this.soundEnabled,
            soundVolume: this.soundVolume
        }));
    }

    showToast(message, type = 'info', duration = 4000, title = null) {
        const toast = document.createElement('div');
        toast.className = `toast-notification ${type} fade-in`;
        
        const icon = this.getIconForType(type);
        toast.innerHTML = `
            <div class="toast-icon">${icon}</div>
            <div class="toast-content">
                ${title ? `<div class="toast-title">${title}</div>` : ''}
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">×</button>
        `;
        
        this.toastContainer.appendChild(toast);
        
        if (this.soundEnabled) {
            this.playNotificationSound();
        }
        
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    getIconForType(type) {
        const icons = {
            'success': '✓',
            'error': '✕',
            'warning': '⚠',
            'info': 'ℹ'
        };
        return icons[type] || '•';
    }

    playNotificationSound() {
        // Create audio context if Web Audio API is available
        if ('AudioContext' in window) {
            const context = new (window.AudioContext || window.webkitAudioContext)();
            const volume = this.soundVolume / 100;
            
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(context.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(volume * 0.3, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.1);
            
            oscillator.start(context.currentTime);
            oscillator.stop(context.currentTime + 0.1);
        }
    }

    setupNotificationBell() {
        const bell = document.querySelector('.notification-bell');
        if (!bell) return;

        bell.addEventListener('click', (e) => {
            e.preventDefault();
            const dropdown = document.querySelector('.notification-dropdown');
            if (dropdown) {
                dropdown.classList.toggle('hidden');
            }
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.notification-bell') && !e.target.closest('.notification-dropdown')) {
                const dropdown = document.querySelector('.notification-dropdown');
                if (dropdown) {
                    dropdown.classList.add('hidden');
                }
            }
        });

        // Mark as read when clicking notification
        document.querySelectorAll('.notification-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const notificationId = item.dataset.notificationId;
                if (notificationId) {
                    this.markAsRead(notificationId);
                }
            });
        });
    }

    async markAsRead(notificationId) {
        try {
            const response = await fetch(`/circulation/notification/${notificationId}/mark-read/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCsrfToken()
                }
            });

            if (response.ok) {
                const item = document.querySelector(`[data-notification-id="${notificationId}"]`);
                if (item) {
                    item.classList.remove('unread');
                }
                // Update badge
                this.updateNotificationBadge();
            }
        } catch (error) {
            console.error('Error marking notification as read:', error);
        }
    }

    updateNotificationBadge() {
        try {
            const badge = document.querySelector('.notification-badge');
            if (badge) {
                const count = document.querySelectorAll('.notification-item.unread').length;
                badge.textContent = count;
                if (count === 0) {
                    badge.style.display = 'none';
                }
            }
        } catch (error) {
            console.error('Error updating badge:', error);
        }
    }

    setupWebSocket() {
        // WebSocket endpoint is not configured - skipping
        // This method is kept for backward compatibility but does nothing
        // To enable WebSocket: configure Django Channels and uncomment the call in init()
        return;
    }

    handleIncomingNotification(data) {
        if (data.type === 'notification') {
            this.showToast(data.message, data.level || 'info', 5000, data.title);
            this.updateNotificationBadge();
        }
    }

    getCsrfToken() {
        return document.querySelector('[name=csrfmiddlewaretoken]')?.value || 
               document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=')[1] || '';
    }
}

// Notification Preferences Manager
class NotificationPreferencesManager {
    constructor() {
        this.setupPreferenceControls();
    }

    setupPreferenceControls() {
        // Sound toggle
        const soundToggle = document.querySelector('[data-pref="enable-sound"]');
        if (soundToggle) {
            soundToggle.addEventListener('change', (e) => this.updatePreference('enable-sound', e.target.checked));
        }

        // Volume slider
        const volumeSlider = document.querySelector('[data-pref="sound-volume"]');
        if (volumeSlider) {
            volumeSlider.addEventListener('change', (e) => this.updatePreference('sound-volume', e.target.value));
        }

        // Notification type toggles
        document.querySelectorAll('[data-pref-type]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.updatePreference(e.target.dataset.prefType, e.target.checked);
            });
        });

        // Email digest
        const digestSelect = document.querySelector('[data-pref="email-digest"]');
        if (digestSelect) {
            digestSelect.addEventListener('change', (e) => this.updatePreference('email-digest', e.target.value));
        }

        // Quiet hours toggle
        const quietHoursToggle = document.querySelector('[data-pref="quiet-hours"]');
        if (quietHoursToggle) {
            quietHoursToggle.addEventListener('change', (e) => {
                this.updatePreference('quiet-hours', e.target.checked);
                const timeInputs = document.querySelectorAll('[data-pref*="quiet-hours"]');
                timeInputs.forEach(input => input.disabled = !e.target.checked);
            });
        }
    }

    async updatePreference(prefKey, value) {
        try {
            const response = await fetch('/circulation/notification-preferences/update/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': this.getCsrfToken()
                },
                body: JSON.stringify({
                    [prefKey]: value
                })
            });

            if (response.ok) {
                Toast.success('Preference updated successfully');
            } else {
                Toast.error('Error updating preference');
            }
        } catch (error) {
            console.error('Preference update error:', error);
            Toast.error('Error updating preference');
        }
    }

    getCsrfToken() {
        return document.querySelector('[name=csrfmiddlewaretoken]')?.value || 
               document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=')[1] || '';
    }
}

// Initialize notification system
let notificationManager;
let preferencesManager;
document.addEventListener('DOMContentLoaded', function() {
    notificationManager = new NotificationManager();
    
    if (document.querySelector('.notification-preferences')) {
        preferencesManager = new NotificationPreferencesManager();
    }

    // Initialize admin dashboard if present
    if (document.querySelector('.admin-dashboard')) {
        initAdminDashboard();
    }
});

// Admin Dashboard Functions
function initAdminDashboard() {
    setupDashboardRefresh();
    setupMetricsCharts();
    setupActivityLogFilters();
}

function setupDashboardRefresh() {
    // Auto-refresh dashboard every 30 seconds
    const refreshInterval = setInterval(() => {
        refreshDashboardMetrics();
    }, 30000);

    // Allow manual refresh
    const refreshBtn = document.querySelector('[data-action="refresh-dashboard"]');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            refreshDashboardMetrics();
        });
    }
}

async function refreshDashboardMetrics() {
    try {
        const response = await fetch('/circulation/admin/dashboard-metrics/', {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                'X-CSRFToken': getCsrfToken()
            }
        });

        if (response.ok) {
            const data = await response.json();
            updateDashboardCards(data);
        }
    } catch (error) {
        console.error('Error refreshing dashboard metrics:', error);
    }
}

function updateDashboardCards(data) {
    // Update each metric card
    for (const [key, value] of Object.entries(data)) {
        const card = document.querySelector(`[data-metric="${key}"]`);
        if (card) {
            const valueElement = card.querySelector('.dashboard-card-value');
            if (valueElement) {
                valueElement.textContent = typeof value === 'number' ? value.toLocaleString() : value;
                valueElement.classList.add('pulse');
                setTimeout(() => valueElement.classList.remove('pulse'), 600);
            }
        }
    }
}

function setupMetricsCharts() {
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js not loaded');
        return;
    }

    // Activity chart
    const activityCtx = document.getElementById('activityChart');
    if (activityCtx) {
        new Chart(activityCtx, {
            type: 'line',
            data: {
                labels: generateLast7DaysLabels(),
                datasets: [{
                    label: 'Daily Activities',
                    data: [12, 19, 8, 5, 2, 3, 9],
                    borderColor: '#0d6efd',
                    backgroundColor: 'rgba(13, 110, 253, 0.1)',
                    tension: 0.4,
                    fill: true,
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: { color: getComputedStyle(document.documentElement).getPropertyValue('--color-text') }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { color: getComputedStyle(document.documentElement).getPropertyValue('--color-text-muted') }
                    },
                    x: {
                        ticks: { color: getComputedStyle(document.documentElement).getPropertyValue('--color-text-muted') }
                    }
                }
            }
        });
    }

    // System health chart
    const healthCtx = document.getElementById('healthChart');
    if (healthCtx) {
        new Chart(healthCtx, {
            type: 'doughnut',
            data: {
                labels: ['CPU', 'Memory', 'Disk'],
                datasets: [{
                    data: [45, 60, 30],
                    backgroundColor: ['#0d6efd', '#667eea', '#20c997'],
                    borderColor: getComputedStyle(document.documentElement).getPropertyValue('--color-bg'),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: getComputedStyle(document.documentElement).getPropertyValue('--color-text') }
                    }
                }
            }
        });
    }
}

function setupActivityLogFilters() {
    const filterSelects = document.querySelectorAll('.dashboard-filters select');
    filterSelects.forEach(select => {
        select.addEventListener('change', () => {
            filterActivityLog();
        });
    });
}

function filterActivityLog() {
    const actionFilter = document.querySelector('[name="action-filter"]')?.value || '';
    const statusFilter = document.querySelector('[name="status-filter"]')?.value || '';

    const rows = document.querySelectorAll('.activity-log-table tbody tr');
    rows.forEach(row => {
        let visible = true;

        if (actionFilter) {
            const action = row.querySelector('.activity-action')?.textContent.trim();
            visible = visible && action?.includes(actionFilter);
        }

        if (statusFilter) {
            const status = row.querySelector('.activity-success, .activity-error') || null;
            if (statusFilter === 'success') {
                visible = visible && status?.classList.contains('activity-success');
            } else if (statusFilter === 'error') {
                visible = visible && status?.classList.contains('activity-error');
            }
        }

        row.style.display = visible ? '' : 'none';
    });
}

function generateLast7DaysLabels() {
    const labels = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    }
    return labels;
}

function getCsrfToken() {
    return document.querySelector('[name=csrfmiddlewaretoken]')?.value || 
           document.cookie.split('; ').find(row => row.startsWith('csrftoken='))?.split('=')[1] || '';
}

// Initialize Dark Mode immediately - DISABLED FOR NOW
/*
let darkModeManager;

function initDarkMode() {
    if (!darkModeManager) {
        darkModeManager = new DarkModeManager();
    }
}

// Try to initialize immediately if DOM is ready
if (document.readyState === 'interactive' || document.readyState === 'complete') {
    initDarkMode();
} else {
    // Otherwise wait for DOM
    document.addEventListener('DOMContentLoaded', initDarkMode);
}

// Also initialize when script loads if body exists
if (document.body) {
    initDarkMode();
}
*/

