#!/usr/bin/env python3
"""
ExaVMS - Frigate RTSP Viewer
Aplicación Python con OpenCV para visualizar streams RTSP de Frigate en tiempo real
"""

import cv2
import numpy as np
import threading
import time
import requests
import json
import sys
from typing import Dict, List, Optional, Tuple
import argparse

class CameraStream:
    """Clase para manejar un stream RTSP individual"""

    def __init__(self, name: str, rtsp_url: str, camera_config: dict):
        self.name = name
        self.rtsp_url = rtsp_url
        self.config = camera_config
        self.cap: Optional[cv2.VideoCapture] = None
        self.frame: Optional[np.ndarray] = None
        self.last_frame_time = 0
        self.is_connected = False
        self.thread: Optional[threading.Thread] = None
        self.running = False
        self.fps = 0
        self.frame_count = 0
        self.start_time = time.time()

    def start(self):
        """Inicia el stream en un hilo separado"""
        if self.thread is None or not self.thread.is_alive():
            self.running = True
            self.thread = threading.Thread(target=self._capture_loop, daemon=True)
            self.thread.start()

    def stop(self):
        """Detiene el stream"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=1.0)
        if self.cap:
            self.cap.release()
        self.is_connected = False

    def _capture_loop(self):
        """Loop principal de captura de frames"""
        retry_count = 0
        max_retries = 3

        while self.running:
            try:
                if not self.cap or not self.cap.isOpened():
                    print(f"Conectando a {self.name}: {self.rtsp_url}")
                    self.cap = cv2.VideoCapture(self.rtsp_url, cv2.CAP_FFMPEG)

                    if not self.cap.isOpened():
                        retry_count += 1
                        if retry_count >= max_retries:
                            print(f"Error: No se pudo conectar a {self.name} después de {max_retries} intentos")
                            time.sleep(5)  # Esperar antes de reintentar
                            retry_count = 0
                        else:
                            time.sleep(1)
                        continue

                    # Configurar propiedades del stream
                    self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)  # Buffer mínimo
                    print(f"Conectado exitosamente a {self.name}")

                # Leer frame
                ret, frame = self.cap.read()
                if ret and frame is not None:
                    self.frame = frame
                    self.last_frame_time = time.time()
                    self.is_connected = True
                    retry_count = 0

                    # Calcular FPS
                    self.frame_count += 1
                    elapsed = time.time() - self.start_time
                    if elapsed > 0:
                        self.fps = self.frame_count / elapsed
                else:
                    self.is_connected = False
                    print(f"Error leyendo frame de {self.name}")
                    self.cap.release()
                    time.sleep(1)

            except Exception as e:
                print(f"Error en stream {self.name}: {e}")
                self.is_connected = False
                if self.cap:
                    self.cap.release()
                time.sleep(2)

    def get_frame(self) -> Optional[np.ndarray]:
        """Obtiene el último frame disponible"""
        return self.frame

    def is_alive(self) -> bool:
        """Verifica si el stream está activo"""
        return self.is_connected and (time.time() - self.last_frame_time) < 5.0


class FrigateViewer:
    """Aplicación principal para visualizar múltiples streams RTSP"""

    def __init__(self, frigate_url: str = "http://10.1.1.252:5000"):
        self.frigate_url = frigate_url.rstrip('/')
        self.cameras: Dict[str, CameraStream] = {}
        self.window_name = "ExaVMS - Frigate RTSP Viewer"
        self.grid_cols = 2
        self.grid_rows = 2
        self.selected_camera: Optional[str] = None
        self.show_info = True

        # Configuración de ventana
        cv2.namedWindow(self.window_name, cv2.WINDOW_NORMAL)
        cv2.setMouseCallback(self.window_name, self._mouse_callback)

        # Cargar configuración de Frigate
        self.load_cameras()

    def load_cameras(self):
        """Carga la configuración de cámaras desde Frigate"""
        try:
            print(f"Conectando a Frigate en {self.frigate_url}")

            # Obtener configuración de Frigate
            config_url = f"{self.frigate_url}/api/config"
            response = requests.get(config_url, timeout=10)
            response.raise_for_status()
            config = response.json()

            cameras = config.get('cameras', {})
            print(f"Encontradas {len(cameras)} cámaras en Frigate")

            # Crear streams RTSP para cada cámara
            for camera_name, camera_config in cameras.items():
                # Intentar diferentes URLs RTSP
                rtsp_urls = self._get_rtsp_urls(camera_name)

                for rtsp_url in rtsp_urls:
                    try:
                        print(f"Intentando conectar {camera_name} a {rtsp_url}")
                        stream = CameraStream(camera_name, rtsp_url, camera_config)
                        stream.start()

                        # Esperar un poco para ver si conecta
                        time.sleep(2)

                        if stream.is_alive():
                            self.cameras[camera_name] = stream
                            print(f"✓ {camera_name} conectado exitosamente")
                            break
                        else:
                            stream.stop()
                            print(f"✗ {camera_name} falló con {rtsp_url}")

                    except Exception as e:
                        print(f"Error creando stream para {camera_name}: {e}")
                        continue

            if not self.cameras:
                print("Error: No se pudo conectar a ninguna cámara")
                print("Verifica que Frigate esté ejecutándose y que go2rtc esté configurado")
                return False

            print(f"Total de cámaras conectadas: {len(self.cameras)}")
            return True

        except Exception as e:
            print(f"Error cargando configuración de Frigate: {e}")
            return False

    def _get_rtsp_urls(self, camera_name: str) -> List[str]:
        """Genera posibles URLs RTSP para una cámara"""
        base_urls = [
            f"rtsp://{self.frigate_url.split('://')[1].split(':')[0]}:8554/{camera_name}",  # Puerto estándar RTSP
            f"rtsp://{self.frigate_url.split('://')[1].split(':')[0]}:8554/{camera_name}_sub",  # Stream sub
            f"rtsp://{self.frigate_url.split('://')[1].split(':')[0]}:8554/{camera_name}_main",  # Stream main
        ]

        # Si la URL de Frigate tiene un puerto específico, usarlo
        if ':5000' in self.frigate_url:
            host = self.frigate_url.replace('http://', '').replace(':5000', '')
            base_urls.extend([
                f"rtsp://{host}:8554/{camera_name}",
                f"rtsp://{host}:8554/{camera_name}_sub",
                f"rtsp://{host}:8554/{camera_name}_main",
            ])

        return base_urls

    def _mouse_callback(self, event, x, y, flags, param):
        """Maneja eventos del mouse"""
        if event == cv2.EVENT_LBUTTONDOWN:
            # Calcular qué cámara fue clickeada
            cell_width = self.frame_width // self.grid_cols
            cell_height = self.frame_height // self.grid_rows

            col = x // cell_width
            row = y // cell_height

            camera_index = row * self.grid_cols + col
            camera_names = list(self.cameras.keys())

            if camera_index < len(camera_names):
                camera_name = camera_names[camera_index]
                if self.selected_camera == camera_name:
                    self.selected_camera = None  # Deseleccionar
                    self.grid_cols = min(4, max(2, len(self.cameras)))
                    self.grid_rows = (len(self.cameras) + self.grid_cols - 1) // self.grid_cols
                else:
                    self.selected_camera = camera_name  # Seleccionar para vista maximizada

    def _draw_grid(self, display_frame: np.ndarray) -> np.ndarray:
        """Dibuja la grilla de cámaras"""
        camera_names = list(self.cameras.keys())

        if self.selected_camera:
            # Vista maximizada de una sola cámara
            camera = self.cameras[self.selected_camera]
            frame = camera.get_frame()

            if frame is not None:
                # Redimensionar para llenar la ventana
                frame = cv2.resize(frame, (display_frame.shape[1], display_frame.shape[0]))
                display_frame[:] = frame

                # Dibujar información
                if self.show_info:
                    self._draw_camera_info(display_frame, self.selected_camera, camera, 10, 30)
            else:
                # Mostrar mensaje de error
                cv2.putText(display_frame, f"No signal: {self.selected_camera}",
                          (50, display_frame.shape[0] // 2),
                          cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 255), 2)

        else:
            # Vista de grilla
            cell_width = display_frame.shape[1] // self.grid_cols
            cell_height = display_frame.shape[0] // self.grid_rows

            for i, camera_name in enumerate(camera_names):
                if i >= self.grid_cols * self.grid_rows:
                    break

                row = i // self.grid_cols
                col = i % self.grid_cols

                x1 = col * cell_width
                y1 = row * cell_height
                x2 = x1 + cell_width
                y2 = y1 + cell_height

                camera = self.cameras[camera_name]
                frame = camera.get_frame()

                if frame is not None:
                    # Redimensionar frame para la celda
                    frame_resized = cv2.resize(frame, (cell_width, cell_height))
                    display_frame[y1:y2, x1:x2] = frame_resized

                    # Dibujar borde
                    cv2.rectangle(display_frame, (x1, y1), (x2, y2), (255, 255, 255), 2)

                    # Dibujar información de la cámara
                    if self.show_info:
                        self._draw_camera_info(display_frame, camera_name, camera, x1 + 10, y1 + 30)
                else:
                    # Dibujar celda vacía con mensaje de error
                    cv2.rectangle(display_frame, (x1, y1), (x2, y2), (0, 0, 255), -1)
                    cv2.putText(display_frame, f"No signal", (x1 + 10, y1 + cell_height // 2),
                              cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
                    cv2.putText(display_frame, camera_name, (x1 + 10, y1 + cell_height // 2 + 30),
                              cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

        return display_frame

    def _draw_camera_info(self, frame: np.ndarray, camera_name: str, camera: CameraStream, x: int, y: int):
        """Dibuja información de la cámara en el frame"""
        info_lines = [
            f"{camera_name}",
            f"FPS: {camera.fps:.1f}",
            "LIVE" if camera.is_alive() else "OFFLINE"
        ]

        for i, line in enumerate(info_lines):
            color = (0, 255, 0) if camera.is_alive() else (0, 0, 255)
            cv2.putText(frame, line, (x, y + i * 25),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)

    def run(self):
        """Loop principal de la aplicación"""
        print("Iniciando visor de cámaras...")
        print("Controles:")
        print("  - Click en cámara: maximizar/minimizar")
        print("  - 'q' o ESC: salir")
        print("  - 'i': toggle información")
        print("  - '+' / '-': cambiar tamaño de grilla")

        self.frame_width = 1280
        self.frame_height = 720

        while True:
            # Crear frame de display
            display_frame = np.zeros((self.frame_height, self.frame_width, 3), dtype=np.uint8)

            # Dibujar grilla
            display_frame = self._draw_grid(display_frame)

            # Mostrar frame
            cv2.imshow(self.window_name, display_frame)

            # Manejar teclas
            key = cv2.waitKey(30) & 0xFF

            if key == ord('q') or key == 27:  # 'q' o ESC
                break
            elif key == ord('i'):
                self.show_info = not self.show_info
            elif key == ord('+') or key == ord('='):
                if self.grid_cols < 4:
                    self.grid_cols += 1
                    self.grid_rows = (len(self.cameras) + self.grid_cols - 1) // self.grid_cols
            elif key == ord('-'):
                if self.grid_cols > 1:
                    self.grid_cols -= 1
                    self.grid_rows = (len(self.cameras) + self.grid_cols - 1) // self.grid_cols

        # Limpiar
        self.cleanup()

    def cleanup(self):
        """Limpia recursos"""
        print("Cerrando aplicación...")
        for camera in self.cameras.values():
            camera.stop()
        cv2.destroyAllWindows()


def main():
    parser = argparse.ArgumentParser(description='ExaVMS - Frigate RTSP Viewer')
    parser.add_argument('--frigate-url', default='http://10.1.1.252:5000',
                       help='URL del servidor Frigate (default: http://10.1.1.252:5000)')
    parser.add_argument('--rtsp-port', type=int, default=8554,
                       help='Puerto RTSP de go2rtc (default: 8554)')

    args = parser.parse_args()

    print("ExaVMS - Frigate RTSP Viewer")
    print("=" * 40)
    print(f"Servidor Frigate: {args.frigate_url}")
    print(f"Puerto RTSP: {args.rtsp_port}")
    print()

    try:
        viewer = FrigateViewer(args.frigate_url)
        if viewer.cameras:
            viewer.run()
        else:
            print("No se pudo conectar a ninguna cámara. Verifica la configuración.")
            sys.exit(1)

    except KeyboardInterrupt:
        print("\nInterrumpido por el usuario")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()