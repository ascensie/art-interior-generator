// State management
let currentResults = [];
let currentLightboxIndex = 0;

// DOM elements
const uploadArea = document.getElementById('uploadArea');
const artworkInput = document.getElementById('artworkInput');
const browseBtn = document.getElementById('browseBtn');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const generateBtn = document.getElementById('generateBtn');
const uploadSection = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const loadingStatus = document.getElementById('loadingStatus');
const resultsSection = document.getElementById('resultsSection');
const gallery = document.getElementById('gallery');
const downloadZipBtn = document.getElementById('downloadZipBtn');
const newArtworkBtn = document.getElementById('newArtworkBtn');
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxCounter = document.getElementById('lightboxCounter');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');

// File upload handling
browseBtn.addEventListener('click', () => {
    artworkInput.click();
});

uploadArea.addEventListener('click', (e) => {
    if (e.target !== browseBtn) {
        artworkInput.click();
    }
});

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileSelect(files[0]);
    }
});

artworkInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
    }

    fileName.textContent = file.name;
    fileInfo.style.display = 'block';
}

// Generate interiors
generateBtn.addEventListener('click', async () => {
    const file = artworkInput.files[0];
    if (!file) {
        alert('Please select an artwork file');
        return;
    }

    const formData = new FormData();
    formData.append('artwork', file);

    // Show loading state
    uploadSection.style.display = 'none';
    loadingSection.style.display = 'block';

    try {
        const statusMessages = [
            'Generating living room interior...',
            'Creating dining room setting...',
            'Designing bedroom placement...',
            'Composing home office view...'
        ];

        // Simulate progress updates
        let statusIndex = 0;
        const statusInterval = setInterval(() => {
            if (statusIndex < statusMessages.length) {
                loadingStatus.textContent = statusMessages[statusIndex];
                statusIndex++;
            }
        }, 30000); // Update every 30 seconds

        const response = await fetch('/api/generate', {
            method: 'POST',
            body: formData
        });

        clearInterval(statusInterval);

        if (!response.ok) {
            throw new Error('Generation failed');
        }

        const data = await response.json();
        currentResults = data.results;

        // Show results
        displayResults(data.results);

    } catch (error) {
        console.error('Error:', error);
        alert('Failed to generate interiors. Please try again.');
        resetToUpload();
    }
});

// Display results in gallery
function displayResults(results) {
    loadingSection.style.display = 'none';
    resultsSection.style.display = 'block';

    gallery.innerHTML = '';

    results.forEach((result, index) => {
        const item = document.createElement('div');
        item.className = 'gallery-item';
        item.innerHTML = `
            <img src="${result.url}" alt="${result.roomType}">
            <div class="gallery-item-overlay">
                <div class="gallery-item-title">${formatRoomType(result.roomType)}</div>
            </div>
        `;
        item.addEventListener('click', () => openLightbox(index));
        gallery.appendChild(item);
    });
}

function formatRoomType(roomType) {
    return roomType.split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}

// Lightbox functionality
function openLightbox(index) {
    currentLightboxIndex = index;
    updateLightbox();
    lightbox.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeLightbox() {
    lightbox.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function updateLightbox() {
    const result = currentResults[currentLightboxIndex];
    lightboxImage.src = result.url;
    lightboxCaption.textContent = formatRoomType(result.roomType);
    lightboxCounter.textContent = `${currentLightboxIndex + 1} / ${currentResults.length}`;
}

function nextImage() {
    currentLightboxIndex = (currentLightboxIndex + 1) % currentResults.length;
    updateLightbox();
}

function prevImage() {
    currentLightboxIndex = (currentLightboxIndex - 1 + currentResults.length) % currentResults.length;
    updateLightbox();
}

lightboxClose.addEventListener('click', closeLightbox);
lightboxNext.addEventListener('click', nextImage);
lightboxPrev.addEventListener('click', prevImage);

// Close lightbox on background click
lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
        closeLightbox();
    }
});

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (lightbox.style.display === 'flex') {
        if (e.key === 'Escape') {
            closeLightbox();
        } else if (e.key === 'ArrowRight') {
            nextImage();
        } else if (e.key === 'ArrowLeft') {
            prevImage();
        }
    }
});

// Download as ZIP
downloadZipBtn.addEventListener('click', async () => {
    try {
        downloadZipBtn.disabled = true;
        downloadZipBtn.textContent = 'Preparing ZIP...';

        const imageUrls = currentResults.map(r => r.url);

        const response = await fetch('/api/download-zip', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ imageUrls })
        });

        if (!response.ok) {
            throw new Error('Failed to create ZIP');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'artwork-interiors.zip';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        downloadZipBtn.disabled = false;
        downloadZipBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="7 10 12 15 17 10"></polyline>
                <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Download All as ZIP
        `;
    } catch (error) {
        console.error('Error:', error);
        alert('Failed to download ZIP. Please try again.');
        downloadZipBtn.disabled = false;
        downloadZipBtn.textContent = 'Download All as ZIP';
    }
});

// Reset to upload new artwork
newArtworkBtn.addEventListener('click', resetToUpload);

function resetToUpload() {
    resultsSection.style.display = 'none';
    loadingSection.style.display = 'none';
    uploadSection.style.display = 'block';
    fileInfo.style.display = 'none';
    artworkInput.value = '';
    currentResults = [];
}
