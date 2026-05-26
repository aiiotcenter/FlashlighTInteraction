# Camera Processor Module

import cv2
import numpy as np
import asyncio
import threading
from typing import Optional, Protocol, List

class GameEngineProtocol(Protocol):
    def update_player_position(self, x: float, y: float):
        ...

class CameraProcessor:
    def __init__(self, webcam_index: int = 0, game_engine: Optional[GameEngineProtocol] = None):
        self.webcam_index = webcam_index
        self.game_engine = game_engine
        self.cap = None
        self.is_running = False
        self.thread: Optional[threading.Thread] = None
        
        # --- Flashlight detection parameters ---
        self.blur_kernel_size = (15, 15)
        self.brightness_threshold = 240
        self.min_contour_area = 20 
        
        # --- Smoothing (Moving Average) ---
        self.history_x: List[float] = []
        self.history_y: List[float] = []
        self.smoothing_window = 5

    async def start_processing(self):
        if self.is_running:
            return

        print(f"Starting webcam processing on index {self.webcam_index}...")
        self.cap = cv2.VideoCapture(self.webcam_index)
        if not self.cap.isOpened():
            print(f"Error: Unable to access webcam at index {self.webcam_index}")
            return

        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        self.cap.set(cv2.CAP_PROP_FPS, 30)

        self.is_running = True
        self.thread = threading.Thread(target=self._run_sync, daemon=True)
        self.thread.start()
        print("Webcam processing thread started.")

    def stop_processing(self):
        self.is_running = False
        if self.thread:
            self.thread.join(timeout=1.0)
            self.thread = None
        if self.cap and self.cap.isOpened():
            self.cap.release()
        print("Webcam processing stopped.")

    def _run_sync(self):
        """Synchronous loop running in a separate thread."""
        while self.is_running:
            ret, frame = self.cap.read()
            if not ret:
                continue

            # Processing logic
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            blurred = cv2.GaussianBlur(gray, self.blur_kernel_size, 0)
            _, thresh = cv2.threshold(blurred, self.brightness_threshold, 255, cv2.THRESH_BINARY)
            
            kernel = np.ones((5, 5), np.uint8)
            thresh = cv2.dilate(thresh, kernel, iterations=1)

            contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

            if contours:
                largest_contour = max(contours, key=cv2.contourArea)
                if cv2.contourArea(largest_contour) > self.min_contour_area:
                    M = cv2.moments(largest_contour)
                    if M['m00'] > 0:
                        cx = int(M['m10'] / M['m00'])
                        cy = int(M['m01'] / M['m00'])

                        height, width = gray.shape
                        raw_x = 1.0 - (cx / width)
                        raw_y = cy / height

                        # Smoothing
                        self.history_x.append(raw_x)
                        self.history_y.append(raw_y)
                        if len(self.history_x) > self.smoothing_window:
                            self.history_x.pop(0)
                            self.history_y.pop(0)

                        smooth_x = sum(self.history_x) / len(self.history_x)
                        smooth_y = sum(self.history_y) / len(self.history_y)

                        smooth_x = max(0.0, min(1.0, smooth_x))
                        smooth_y = max(0.0, min(1.0, smooth_y))

                        if self.game_engine:
                            # Note: This is calling an async-safe method from a thread
                            # In GameEngine, update_player_position is just setting a variable, which is thread-safe in Python
                            self.game_engine.update_player_position(smooth_x, smooth_y)

        if self.cap and self.cap.isOpened():
            self.cap.release()

    def set_game_engine(self, game_engine: GameEngineProtocol):
        self.game_engine = game_engine
