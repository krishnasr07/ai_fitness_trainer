/* --- Firebase Initialization (Compat for file:// support) --- */
const firebaseConfig = {
    apiKey: "AIzaSyAT6wegc7Oi5BPz8kbiVriJbFkBjuLRQh8",
    authDomain: "ai-powered-fitness-mirror.firebaseapp.com",
    projectId: "ai-powered-fitness-mirror",
    storageBucket: "ai-powered-fitness-mirror.firebasestorage.app",
    messagingSenderId: "845845703956",
    appId: "1:845845703956:web:c83bb588e0845ab5372601"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
// Storage removed as per local-first requirement


/* --- ScrollAnimator Class --- */
class ScrollAnimator {
    constructor(canvasParams) {
        this.canvas = document.querySelector(canvasParams.selector);
        this.context = this.canvas.getContext('2d');

        this.frameCount = canvasParams.frameCount;
        this.currentFrame = 0;
        this.images = [];
        this.imagesLoaded = 0;

        this.framePath = (index) => {
            const paddedIndex = String(index).padStart(3, '0');
            // Using relative path for simple file structure
            return `public/sequence/ezgif-frame-${paddedIndex}.jpg`;
        };


        this.handleResize = this.handleResize.bind(this);
        window.addEventListener('resize', this.handleResize);

        this.preloadImages();
        this.handleResize();
    }

    preloadImages() {
        for (let i = 1; i <= this.frameCount; i++) {
            const img = new Image();
            img.src = this.framePath(i);
            img.onload = () => {
                this.imagesLoaded++;
                if (this.imagesLoaded === this.frameCount) {
                    this.render(0);
                }
            };
            this.images.push(img);
        }
    }

    handleResize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.render(this.currentFrame);
    }

    update(progress) {
        if (this.images.length < this.frameCount) return;
        const p = Math.max(0, Math.min(1, progress));
        const frameIndex = Math.floor(p * (this.frameCount - 1));

        if (frameIndex !== this.currentFrame) {
            this.currentFrame = frameIndex;
            this.render(this.currentFrame);
        }
    }

    render(frameIndex) {
        const img = this.images[frameIndex];
        if (!img) return;

        const canvasRatio = this.canvas.width / this.canvas.height;
        const imgRatio = img.width / img.height;

        let drawWidth, drawHeight, offsetX, offsetY;

        if (canvasRatio > imgRatio) {
            drawWidth = this.canvas.width;
            drawHeight = drawWidth / imgRatio;
            offsetX = 0;
            offsetY = (this.canvas.height - drawHeight) / 2;
        } else {
            drawHeight = this.canvas.height;
            drawWidth = drawHeight * imgRatio;
            offsetY = 0;
            offsetX = (this.canvas.width - drawWidth) / 2;
        }

        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Apply B&W filter at context level to ensure raw images are also processed if needed
        // (Though CSS filter on canvas is handling this)
        this.context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    }
}

/* --- Main Logic --- */
const CONFIG = {
    frameCount: 25,
    animationScrollDistance: 400
};

// Data Dictionary for Analysis Feedback
const ANALYSIS_DATA = {
    deadlift: {
        mistakes: [
            "Back is rounded, not straight.",
            "Hips start too high.",
            "Bar path is not vertical."
        ],
        transcript: "Keep your chest up and back neutral. Drive through your heels. Ensure the bar travels in a straight line."
    },
    overhead_press: {
        mistakes: [
            "Arching lower back excessive.",
            "Elbows flaring out.",
            "Bar not moving over head."
        ],
        transcript: "Tighten your core. Keep elbows tucked slightly. Push the head through at the top of the movement."
    },
    squat: {
        mistakes: [
            "Knees caving inward (Valgus).",
            "Not hitting proper depth.",
            "Heels lifting off ground."
        ],
        transcript: "Push your knees out. Sit back and down. Keep your weight balanced on your mid-foot."
    },
    bench_press: {
        mistakes: [
            "Elbows flared 90 degrees.",
            "Bouncing bar off chest.",
            "Wrists bent back too far."
        ],
        transcript: "Tuck elbows to 45 degrees. Control the descent. drive the bar up without bouncing."
    }
};

document.addEventListener('DOMContentLoaded', () => {
    const animator = new ScrollAnimator({
        selector: '#hero-canvas',
        frameCount: CONFIG.frameCount
    });

    const heroLayer = document.getElementById('hero-layer');
    const aboutLayer = document.getElementById('about-layer');
    const aiButton = document.getElementById('ai-trigger');

    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY; // Use scrollY instead of pageYOffset
        const animProgress = scrollTop / CONFIG.animationScrollDistance;
        animator.update(animProgress);

        if (animProgress > 0.8) {
            aiButton.classList.add('visible');
        } else {
            aiButton.classList.remove('visible');
        }

        const transitionThreshold = CONFIG.animationScrollDistance + 200;

        if (scrollTop > transitionThreshold) {
            heroLayer.style.opacity = '0';
            aboutLayer.classList.add('visible');
            aiButton.style.opacity = '0';
            aiButton.style.pointerEvents = 'none';
        } else {
            heroLayer.style.opacity = '1';
            aboutLayer.classList.remove('visible');
            if (animProgress > 0.8) {
                aiButton.style.opacity = '1';
                aiButton.style.pointerEvents = 'auto';
            }
        }
    });

    // --- AI Analysis Logic ---
    const analysisLayer = document.getElementById('analysis-layer');
    const selectionState = document.getElementById('selection-state');
    const uploadState = document.getElementById('upload-state');
    const resultsState = document.getElementById('results-state');

    const workoutCards = document.querySelectorAll('.workout-card');
    const backToSelectionBtn = document.getElementById('back-to-selection');

    const uploadInput = document.getElementById('video-upload');
    const uploadBtnTrigger = document.getElementById('upload-btn-trigger');
    const uploadProgress = document.getElementById('upload-progress');
    const progressBarFill = document.querySelector('.progress-bar .fill');
    const backToHomeBtn = document.getElementById('back-to-home');

    const mistakesList = document.getElementById('mistakes-list');
    const voiceTranscript = document.getElementById('voice-transcript');
    const analysisVideo = document.getElementById('analysis-video');
    const videoFilename = document.getElementById('video-filename');

    let currentWorkout = null;

    // 1. Enter Analysis Mode -> Selection
    aiButton.addEventListener('click', () => {
        heroLayer.style.opacity = '0';
        aboutLayer.classList.remove('visible');
        aboutLayer.style.opacity = '0';

        analysisLayer.classList.add('active');

        // Show Selection, Hide others
        selectionState.classList.remove('hidden');
        selectionState.classList.add('active');
        uploadState.classList.add('hidden');
        uploadState.classList.remove('active');
        resultsState.classList.add('hidden');
        resultsState.classList.remove('active');
    });

    // 2. Select Workout -> Upload
    workoutCards.forEach(card => {
        card.addEventListener('click', () => {
            currentWorkout = card.dataset.workout;
            console.log("Selected:", currentWorkout);

            // Transition: Selection -> Upload
            selectionState.classList.remove('active');
            setTimeout(() => {
                selectionState.classList.add('hidden');
                uploadState.classList.remove('hidden');
                setTimeout(() => {
                    uploadState.classList.add('active');
                }, 50);
            }, 500);

            // Reset upload state
            uploadProgress.classList.add('hidden');
            progressBarFill.style.width = '0%';
        });
    });

    // 3. Back: Upload -> Selection
    backToSelectionBtn.addEventListener('click', () => {
        uploadState.classList.remove('active');
        setTimeout(() => {
            uploadState.classList.add('hidden');
            selectionState.classList.remove('hidden');
            setTimeout(() => {
                selectionState.classList.add('active');
            }, 50);
        }, 500);
    });

    // 4. Trigger File Input
    uploadBtnTrigger.addEventListener('click', () => {
        uploadInput.click();
    });

    // 5. Handle File Selection & Simulation
    uploadInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            videoFilename.textContent = file.name;

            // Start Firebase Upload
            // Start Local Server Upload
            const formData = new FormData();
            formData.append('video', file);

            uploadProgress.classList.remove('hidden');
            uploadProgress.querySelector('.status-text').textContent = "Uploading to Local Server...";

            const xhr = new XMLHttpRequest();
            xhr.open('POST', 'http://localhost:5000/api/analyze', true);

            // Progress
            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    const percentComplete = (event.loaded / event.total) * 100;
                    progressBarFill.style.width = `${percentComplete}%`;
                }
            };

            xhr.onload = function () {
                if (xhr.status === 200) {
                    try {
                        const data = JSON.parse(xhr.responseText);
                        console.log("Analysis Complete:", data);

                        // Server already saved to Firestore.
                        // We can now show results directly from the response data.
                        showResults({
                            videoUrl: URL.createObjectURL(file), // Use local blob for preview since server path might not be served nicely yet
                            fileName: file.name,
                            workoutType: currentWorkout,
                            ...data // Merge server analysis data (mistakes, etc.)
                        });

                    } catch (e) {
                        console.error("Error parsing response", e);
                        alert("Server response error.");
                        uploadState.classList.remove('active');
                        uploadProgress.classList.add('hidden');
                    }
                } else {
                    console.error("Upload failed", xhr.statusText);
                    alert("Upload failed. Check if local server is running.");
                    uploadState.classList.remove('active');
                    uploadProgress.classList.add('hidden');
                }
            };

            xhr.onerror = function () {
                console.error("Network Error");
                alert("Network Error. Is 'node server.js' running?");
                uploadState.classList.remove('active');
                uploadProgress.classList.add('hidden');
            };

            xhr.send(formData);
        }
    });

    function showResults(data) {
        uploadState.classList.remove('active');
        uploadState.classList.add('hidden');

        resultsState.classList.remove('hidden');
        setTimeout(() => resultsState.classList.add('active'), 50);

        // Populate Video
        const source = document.createElement('source');
        source.src = data.videoUrl; // Use URL from Firestore
        source.type = 'video/mp4';
        analysisVideo.innerHTML = '';
        analysisVideo.appendChild(source);
        analysisVideo.load();

        videoFilename.textContent = data.fileName;

        populateResults(data); // Pass data to populate function
    }

    function populateResults(data) { // Updated to accept data
        mistakesList.innerHTML = '';

        // Use dynamic data based on selection or provided data
        const analysisData = data || ANALYSIS_DATA[currentWorkout] || ANALYSIS_DATA['deadlift']; // Fallback

        analysisData.mistakes.forEach((mistake, index) => {
            setTimeout(() => {
                const li = document.createElement('li');
                li.className = 'mistake-item';
                li.innerHTML = `<span class="icon">✕</span> <span>${mistake}</span>`;
                mistakesList.appendChild(li);
            }, index * 200 + 500);
        });

        voiceTranscript.textContent = analysisData.transcript || "Waiting for analysis...";

        analysisVideo.muted = true;
        analysisVideo.play().catch(e => console.log("Auto-play prevented", e));
    }

    // 6. Back to Home
    backToHomeBtn.addEventListener('click', () => {
        analysisLayer.classList.remove('active');

        const scrollTop = window.scrollY;
        const dist = CONFIG.animationScrollDistance;

        if (scrollTop > dist + 200) {
            aboutLayer.style.opacity = '1';
            aboutLayer.classList.add('visible');
        } else {
            heroLayer.style.opacity = '1';
        }

        analysisVideo.pause();
        analysisVideo.src = "";
        uploadInput.value = "";

        // Reset state for next time
        setTimeout(() => {
            resultsState.classList.add('hidden');
            resultsState.classList.remove('active');
            selectionState.classList.remove('hidden'); // Ready for next time
            selectionState.classList.add('active');
        }, 500);
    });
});
