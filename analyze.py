import cv2
import mediapipe as mp
import numpy as np
import sys
import json
import argparse

# --- Configuration ---
mp_pose = mp.solutions.pose
pose = mp_pose.Pose(min_detection_confidence=0.5, min_tracking_confidence=0.5)

def calculate_angle(a, b, c):
    """Calculates angle between a, b, c (b is vertex)."""
    a = np.array(a)
    b = np.array(b)
    c = np.array(c)
    
    radians = np.arctan2(c[1] - b[1], c[0] - b[0]) - np.arctan2(a[1] - b[1], a[0] - b[0])
    angle = np.abs(radians * 180.0 / np.pi)
    
    if angle > 180.0:
        angle = 360 - angle
        
    return angle

def analyze_video(video_path):
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(json.dumps({"error": "Could not open video file"}))
        return

    # Variables for logic
    counter = 0
    stage = "up" # 'up' or 'down'
    mistakes = set()
    
    # State tracking for the current rep
    current_rep_min_angle = 180
    
    # Thresholds
    SQUAT_DEPTH_THRESHOLD = 110  # Degrees (Goes below this to count as a rep mainly)
    STAND_THRESHOLD = 160        # Degrees to reset to 'up'
    GOOD_DEPTH_LIMIT = 100       # Must go below this for "Good Depth" logic
    
    # 2. Knee Valgus threshold (knees caving in)
    # Simple heuristic: compare knee width vs hip width
    
    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break
        
        # Determine image dimensions
        image_h, image_w, _ = frame.shape
        
        # CV2 is BGR, MediaPipe needs RGB
        image = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        image.flags.writeable = False
        
        results = pose.process(image)
        
        if results.pose_landmarks:
            landmarks = results.pose_landmarks.landmark
            
            # --- Get Coordinates (Normalized 0-1) ---
            # Helper to get [x, y]
            def get_coords(landmark):
                return [landmark.x, landmark.y]
            
            # Left Side
            l_hip = get_coords(landmarks[mp_pose.PoseLandmark.LEFT_HIP.value])
            l_knee = get_coords(landmarks[mp_pose.PoseLandmark.LEFT_KNEE.value])
            l_ankle = get_coords(landmarks[mp_pose.PoseLandmark.LEFT_ANKLE.value])
            
            # Right Side
            r_hip = get_coords(landmarks[mp_pose.PoseLandmark.RIGHT_HIP.value])
            r_knee = get_coords(landmarks[mp_pose.PoseLandmark.RIGHT_KNEE.value])
            r_ankle = get_coords(landmarks[mp_pose.PoseLandmark.RIGHT_ANKLE.value])
            
            # --- Angle Calculation ---
            l_angle = calculate_angle(l_hip, l_knee, l_ankle)
            r_angle = calculate_angle(r_hip, r_knee, r_ankle)
            avg_knee_angle = (l_angle + r_angle) / 2
            
            # --- State Machine & Rep Counting ---
            
            if stage == "up":
                if avg_knee_angle < SQUAT_DEPTH_THRESHOLD:
                    stage = "down"
                    current_rep_min_angle = avg_knee_angle
            
            elif stage == "down":
                # Track the deepest point logic
                if avg_knee_angle < current_rep_min_angle:
                    current_rep_min_angle = avg_knee_angle
                
                # Check for return to standing
                if avg_knee_angle > STAND_THRESHOLD:
                    stage = "up"
                    counter += 1
                    
                    # Analyze the completed rep
                    if current_rep_min_angle > GOOD_DEPTH_LIMIT:
                        mistakes.add("Squat not deep enough")
                    
                    # Reset
                    current_rep_min_angle = 180

            # --- Form Checks (Continuous) ---
            
            # Knees Caving In (Valgus)
            # Compare distance between knees vs distance between ankles/hips
            knee_dist = abs(l_knee[0] - r_knee[0])
            hip_dist = abs(l_hip[0] - r_hip[0])
            
            # If knees get significantly closer than hips (relative), flag it.
            # This is a basic heuristic.
            # Only check when "down"
            if stage == "down" and avg_knee_angle < 130:
                if knee_dist < hip_dist * 0.75: # Configurable factor
                    mistakes.add("Knees caving in")

    cap.release()
    pose.close()
    
    # Final JSON Output
    result = {
        "reps": counter,
        "mistakes": list(mistakes),
        "score": max(0, 100 - (len(mistakes) * 15)) # Simple scoring logic
    }
    
    print(json.dumps(result))

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", help="Path to video file", required=True)
    args = parser.parse_args()
    
    try:
        analyze_video(args.video)
    except Exception as e:
        # In case of any crash, print a valid JSON error so server doesn't hang formatting-wise
        print(json.dumps({"error": str(e), "reps": 0, "mistakes": ["Analysis failed"]}))
