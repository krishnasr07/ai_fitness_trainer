// Replaced Firebase Storage with Local Server Upload
import { auth } from "../firebase"; // Keep auth if needed for token, but server is local

/**
 * Uploads a video file to the local server for analysis.
 * 
 * @param {File} file - The .mp4 video file to upload.
 * @param {Object} analysisStats - Client-side stats (optional, might be ignored by server if it runs its own analysis).
 * @param {Function} [onProgress] - Optional callback for upload progress (simulated or XHR).
 * @returns {Promise<Object>} - The server response containing analysis results.
 */
export async function saveSessionToFirebase(file, analysisStats, onProgress) {
    // Note: Function name kept to minimize refactoring in LocalAnalyzer.jsx, 
    // but it now uploads to Local Server.

    if (!auth.currentUser) {
        // We might not strictly need this for local server, but good to keep auth check if app requires it.
        // For local-first, maybe we relax this? 
        // User said "only the database should be work", implying Auth/Firestore still relevant.
        // We'll keep the check.
        console.warn("User not authenticated, but proceeding with local upload...");
    }

    const formData = new FormData();
    formData.append('video', file);

    // If you want to send client-side stats to server, append them:
    // formData.append('clientStats', JSON.stringify(analysisStats));

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', 'http://localhost:5000/api/analyze', true);

        // Upload progress
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) {
                const percentComplete = (event.loaded / event.total) * 100;
                if (onProgress) onProgress(percentComplete);
            }
        };

        xhr.onload = function () {
            if (xhr.status === 200) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    console.log("Server Analysis Complete:", response);
                    // Map response to expected format if needed
                    resolve({
                        success: true,
                        docId: response.firestoreId, // Server saves to Firestore and returns ID
                        ...response
                    });
                } catch (e) {
                    reject(new Error("Failed to parse server response"));
                }
            } else {
                reject(new Error(`Server Error: ${xhr.statusText}`));
            }
        };

        xhr.onerror = function () {
            reject(new Error("Network Error: Could not connect to local server."));
        };

        xhr.send(formData);
    });
}

