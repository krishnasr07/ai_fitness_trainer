import { ScrollAnimator } from './animation.js';

// Configuration
const CONFIG = {
    frameCount: 25, // Based on file list (001 to 025)
    scrollSectionSelector: '#hero',
    btnSelector: '#ai-trigger'
};

document.addEventListener('DOMContentLoaded', () => {
    // Initialize Animator
    const animator = new ScrollAnimator({
        selector: '#hero-canvas',
        frameCount: CONFIG.frameCount
    });

    const heroSection = document.querySelector(CONFIG.scrollSectionSelector);
    const aiButton = document.querySelector(CONFIG.btnSelector);

    // Scroll Loop
    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        const windowHeight = window.innerHeight;
        const heroHeight = heroSection.offsetHeight;

        // Calculate progress within hero section
        // We want the animation to complete just before we scroll past the hero section
        // Let's say animation happens over the first 80% (0.8) of the hero scroll height
        const scrollDistance = heroHeight - windowHeight;
        let progress = scrollTop / scrollDistance;

        // Update Animation
        animator.update(progress);

        // UI Interactions
        handleUI(progress);
    });

    function handleUI(progress) {
        // Fade out main text as we scroll down
        const heroContent = document.querySelector('.hero-content');
        if (heroContent) {
            heroContent.style.opacity = 1 - (progress * 2); // Fade out quickly
            heroContent.style.transform = `translateY(-${progress * 50}px)`;
        }

        // Show Button at a specific point (e.g., when the lift is "happening" or finished)
        // Let's say we show it when the lift is at the bottom/top (frame 25 is end of lift?)
        // If scrolling DOWN lowers the bar (frames 1 -> 25), then at the bottom (frame 25), we show button?
        // Prompt says: "Scrolling DOWN: Progresses forward ... Athlete lowers the barbell"
        // Wait, normally dropping the bar is easier. "Motion pauses naturally at bottom position".
        // So Frame 25 is result of scrolling down = Bottom position.

        if (progress > 0.85) {
            aiButton.classList.remove('hidden');
            // Small delay for CSS transition to trigger opacity
            setTimeout(() => aiButton.classList.add('visible'), 50);
        } else {
            aiButton.classList.remove('visible');
            // Wait for transition to finish before hiding display? optional
            // for simplicity just toggle visible class
        }
    }

    // Smooth Scroll for Button
    aiButton.addEventListener('click', () => {
        const analysisSection = document.getElementById('analysis');
        analysisSection.scrollIntoView({ behavior: 'smooth' });
    });
});
