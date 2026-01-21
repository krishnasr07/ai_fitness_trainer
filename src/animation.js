export class ScrollAnimator {
  constructor(canvasParams) {
    this.canvas = document.querySelector(canvasParams.selector);
    this.context = this.canvas.getContext('2d');
    
    this.frameCount = canvasParams.frameCount;
    this.currentFrame = 0;
    this.images = [];
    this.imagesLoaded = 0;
    
    this.framePath = (index) => {
      // Formats number to 3 digits: 1 -> "001", 25 -> "025"
      const paddedIndex = String(index).padStart(3, '0');
      return `/sequence/ezgif-frame-${paddedIndex}.jpg`;
    };

    // Bind resize to `this` so we can remove listener if needed, but for now just bind
    this.handleResize = this.handleResize.bind(this);
    window.addEventListener('resize', this.handleResize);

    this.preloadImages();
    this.handleResize(); // Initial sizing
  }

  preloadImages() {
    for (let i = 1; i <= this.frameCount; i++) {
        const img = new Image();
        img.src = this.framePath(i);
        img.onload = () => {
            this.imagesLoaded++;
            if (this.imagesLoaded === this.frameCount) {
                console.log("All images loaded");
                this.render(0); // Draw first frame
            }
        };
        this.images.push(img);
    }
  }

  handleResize() {
    // Make canvas full screen high-res
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.render(this.currentFrame);
  }

  update(progress) {
    // progress is 0.0 to 1.0
    // Map to frame index
    // We strictly map specific progress points to frames
    if (this.images.length < this.frameCount) return;

    // Constrain progress
    const p = Math.max(0, Math.min(1, progress));
    
    // Map progress to Frame Index (0 to frameCount - 1)
    const frameIndex = Math.floor(p * (this.frameCount - 1));
    
    if (frameIndex !== this.currentFrame) {
        this.currentFrame = frameIndex;
        this.render(this.currentFrame);
    }
    
    return this.currentFrame;
  }

  render(frameIndex) {
    const img = this.images[frameIndex];
    if (!img) return;

    // Draw image to cover canvas (like background-size: cover)
    const canvasRatio = this.canvas.width / this.canvas.height;
    const imgRatio = img.width / img.height;
    
    let drawWidth, drawHeight, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
        // Canvas is wider than image
        drawWidth = this.canvas.width;
        drawHeight = drawWidth / imgRatio;
        offsetX = 0;
        offsetY = (this.canvas.height - drawHeight) / 2;
    } else {
        // Canvas is taller than image
        drawHeight = this.canvas.height;
        drawWidth = drawHeight * imgRatio;
        offsetY = 0;
        offsetX = (this.canvas.width - drawWidth) / 2;
    }

    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    
    // Optional: Add the "Bright White" overlay effect if needed via globalCompositeOperation
    // But for now raw image is cleaner.
  }
}
