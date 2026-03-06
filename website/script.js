// ============================================
// SmartMed Website JavaScript
// Interactive features and animations
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all components
    initMobileMenu();
    initSmoothScroll();
    initNavbarScroll();
    initScrollAnimations();
    initFloatingBadges();
});

// ============================================
// Mobile Menu
// ============================================
function initMobileMenu() {
    const menuBtn = document.querySelector('.mobile-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');
    const overlay = document.querySelector('.mobile-menu-overlay');
    const mobileLinks = document.querySelectorAll('.mobile-nav-links a');
    
    if (!menuBtn || !mobileMenu) return;
    
    // Toggle menu
    menuBtn.addEventListener('click', function() {
        const isActive = mobileMenu.classList.contains('active');
        
        if (isActive) {
            closeMenu();
        } else {
            openMenu();
        }
    });
    
    // Close on overlay click
    if (overlay) {
        overlay.addEventListener('click', closeMenu);
    }
    
    // Close on link click
    mobileLinks.forEach(link => {
        link.addEventListener('click', closeMenu);
    });
    
    function openMenu() {
        mobileMenu.classList.add('active');
        overlay?.classList.add('active');
        menuBtn.innerHTML = '<i class="fas fa-times"></i>';
        document.body.style.overflow = 'hidden';
    }
    
    function closeMenu() {
        mobileMenu.classList.remove('active');
        overlay?.classList.remove('active');
        menuBtn.innerHTML = '<i class="fas fa-bars"></i>';
        document.body.style.overflow = '';
    }
}

// ============================================
// Smooth Scrolling
// ============================================
function initSmoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');
    
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            const target = document.querySelector(href);
            if (!target) return;
            
            e.preventDefault();
            
            const navHeight = document.querySelector('.navbar')?.offsetHeight || 72;
            const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        });
    });
}

// ============================================
// Navbar Scroll Effect
// ============================================
function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    
    let lastScroll = 0;
    
    window.addEventListener('scroll', function() {
        const currentScroll = window.pageYOffset;
        
        // Add shadow on scroll
        if (currentScroll > 10) {
            navbar.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.boxShadow = 'none';
        }
        
        // Hide/show on scroll direction (optional - uncomment to enable)
        /*
        if (currentScroll > lastScroll && currentScroll > 100) {
            navbar.style.transform = 'translateY(-100%)';
        } else {
            navbar.style.transform = 'translateY(0)';
        }
        */
        
        lastScroll = currentScroll;
    });
}

// ============================================
// Scroll Animations
// ============================================
function initScrollAnimations() {
    // Elements to animate on scroll
    const animatedElements = document.querySelectorAll(
        '.feature-card, .step, .team-card, .app-feature, .bom-row:not(.header)'
    );
    
    // Create observer
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                // Add staggered delay based on sibling index
                const delay = index * 0.1;
                entry.target.style.transitionDelay = `${delay}s`;
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });
    
    // Add initial styles and observe
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
    
    // Add animate-in styles
    const style = document.createElement('style');
    style.textContent = `
        .animate-in {
            opacity: 1 !important;
            transform: translateY(0) !important;
        }
    `;
    document.head.appendChild(style);
}

// ============================================
// Floating Badges Animation
// ============================================
function initFloatingBadges() {
    const badges = document.querySelectorAll('.floating-badge');
    
    badges.forEach((badge, index) => {
        // Random movement
        let angle = index * 120; // Start at different angles
        
        setInterval(() => {
            angle += 1;
            const x = Math.sin(angle * Math.PI / 180) * 5;
            const y = Math.cos(angle * Math.PI / 180) * 5;
            badge.style.transform = `translate(${x}px, ${y}px)`;
        }, 50);
    });
}

// ============================================
// Download Counter Animation
// ============================================
function animateCounter(element, target, duration = 2000) {
    const start = 0;
    const increment = target / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.floor(current);
        }
    }, 16);
}

// Animate stats when in view
const statNumbers = document.querySelectorAll('.stat-number');
const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const target = entry.target;
            const value = target.textContent;
            
            // Only animate numeric values
            if (/^\d+/.test(value)) {
                const numericValue = parseInt(value);
                target.textContent = '0';
                animateCounter(target, numericValue);
            }
            
            statsObserver.unobserve(target);
        }
    });
}, { threshold: 0.5 });

statNumbers.forEach(stat => {
    statsObserver.observe(stat);
});

// ============================================
// Phone Mockup Animation
// ============================================
function initPhoneMockup() {
    const phone = document.querySelector('.phone-mockup');
    if (!phone) return;
    
    // Subtle tilt effect on mouse move
    document.addEventListener('mousemove', (e) => {
        const rect = phone.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const deltaX = (e.clientX - centerX) / window.innerWidth;
        const deltaY = (e.clientY - centerY) / window.innerHeight;
        
        const rotateY = deltaX * 10;
        const rotateX = -deltaY * 10;
        
        phone.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
    });
    
    // Reset on mouse leave
    document.addEventListener('mouseleave', () => {
        phone.style.transform = 'perspective(1000px) rotateX(0) rotateY(0)';
    });
}

// Initialize phone mockup animation
setTimeout(initPhoneMockup, 500);

// ============================================
// Download Button Click Handler
// ============================================
document.querySelectorAll('a[href$=".apk"]').forEach(btn => {
    btn.addEventListener('click', function(e) {
        // Track download (you can integrate with analytics here)
        console.log('SmartMed APK download started');
        
        // Show notification
        showNotification('Download started! Check your downloads folder.');
    });
});

// ============================================
// Notification System
// ============================================
function showNotification(message, type = 'success') {
    // Remove existing notification
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Styles
    notification.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        background: ${type === 'success' ? '#34C759' : '#007AFF'};
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        gap: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    
    // Add animation keyframes
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease forwards';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ============================================
// Form Validation (for future contact form)
// ============================================
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// ============================================
// Lazy Loading for Images
// ============================================
function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                imageObserver.unobserve(img);
            }
        });
    });
    
    images.forEach(img => imageObserver.observe(img));
}

initLazyLoading();

// ============================================
// Print-friendly QR Code Generation
// ============================================
function generateQRCode(text, size = 200) {
    // This is a placeholder - in production, use a QR code library like qrcode.js
    console.log(`QR Code would be generated for: ${text} at size ${size}x${size}`);
}

// ============================================
// Console Easter Egg
// ============================================
console.log('%c🏥 SmartMed', 'font-size: 24px; font-weight: bold; color: #007AFF;');
console.log('%cSmart Medication Management System', 'font-size: 14px; color: #86868B;');
console.log('%cBuilt with ❤️ by the SmartMed Research Team', 'font-size: 12px; color: #86868B;');
console.log('%c© 2024 SmartMed Project - For Academic Research', 'font-size: 10px; color: #86868B;');
