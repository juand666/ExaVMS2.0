#!/usr/bin/env python3
"""
RTSP to WebRTC/MJPEG Proxy Server
Convierte streams RTSP a formatos web-friendly para la aplicación
"""

import asyncio
import cv2
import threading
import time
import json
import logging
from typing import Dict, Optional, List
import base64
import io
from flask import Flask, Response, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
import numpy as np

# Configurar logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class RTSPStreamer:
    """Maneja un stream RTSP individual"""

    def __init__(self, camera_name: str, rtsp_url: str):
        self.camera_name = camera_name
        self.rtsp_url = rtsp_url
        self.cap: Optional[cv2.VideoCapture] = None
        self.is_streaming = False
        self.clients: List[str] = []
        self.last_frame: Optional[np.ndarray] = None
        self.fps = 0
        self.frame_count = 0
        self.start_time = time.time()
        self.thread: Optional[threading.Thread] = None

    def start(self):
        """Inicia el streaming RTSP"""
        if self.thread is None or not self.thread.is_alive():
            self.is_streaming = True
            self.thread = threading.Thread(target=self._stream_loop, daemon=True)
            self.thread.start()
            logger.info(f"Iniciado streaming RTSP para {self.camera_name}")

    def stop(self):
        """Detiene el streaming"""
        self.is_streaming = False
        if self.cap:
            self.cap.release()
        if self.thread:
            self.thread.join(timeout=1.0)
        logger.info(f"Detenido streaming RTSP para {self.camera_name}")

    def _stream_loop(self):
        """Loop principal de streaming - simplificado"""
        retry_count = 0
        max_retries = 3

        while self.is_streaming:
            try:
                if not self.cap or not self.cap.isOpened():
                    logger.info(f"Conectando a RTSP: {self.camera_name}")
                    self.cap = cv2.VideoCapture(self.rtsp_url, cv2.CAP_FFMPEG)

                    if not self.cap.isOpened():
                        retry_count += 1
                        if retry_count >= max_retries:
                            logger.error(f"No se pudo conectar a {self.camera_name} después de {max_retries} intentos")
                            time.sleep(5)
                            retry_count = 0
                        else:
                            time.sleep(1)
                        continue

                    # Configurar captura - configuración más simple
                    self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                    logger.info(f"Conectado exitosamente a {self.camera_name}")

                # Leer frame con timeout más corto
                ret, frame = self.cap.read()
                if ret and frame is not None:
                    self.last_frame = frame
                    self.frame_count += 1

                    # Calcular FPS
                    elapsed = time.time() - self.start_time
                    if elapsed > 0:
                        self.fps = self.frame_count / elapsed

                    retry_count = 0
                else:
                    logger.warning(f"Error leyendo frame de {self.camera_name}")
                    if self.cap:
                        self.cap.release()
                        self.cap = None
                    time.sleep(1)

            except Exception as e:
                logger.error(f"Error en stream {self.camera_name}: {e}")
                if self.cap:
                    self.cap.release()
                    self.cap = None
                time.sleep(2)

    def get_frame(self) -> Optional[np.ndarray]:
        """Obtiene el último frame"""
        return self.last_frame

    def get_jpeg_frame(self, quality: int = 80) -> Optional[bytes]:
        """Obtiene el último frame como JPEG"""
        if self.last_frame is None:
            return None

        try:
            encode_param = [int(cv2.IMWRITE_JPEG_QUALITY), quality]
            _, encoded_img = cv2.imencode('.jpg', self.last_frame, encode_param)
            return encoded_img.tobytes()
        except Exception as e:
            logger.error(f"Error codificando JPEG para {self.camera_name}: {e}")
            return None

    def get_status(self) -> dict:
        """Obtiene el estado del stream"""
        return {
            'camera_name': self.camera_name,
            'is_streaming': self.is_streaming,
            'fps': round(self.fps, 1),
            'clients': len(self.clients),
            'has_frame': self.last_frame is not None
        }


class RTSPProxyServer:
    """Servidor proxy RTSP para web"""

    def __init__(self, frigate_url: str = "http://10.1.1.252:5000", max_active_streams: int = 128):
        self.frigate_url = frigate_url.rstrip('/')
        self.streams: Dict[str, RTSPStreamer] = {}
        self.max_active_streams = max_active_streams  # Límite aumentado a 128 streams activos
        self.active_streams: set = set()  # Track de streams activos
        self.app = Flask(__name__)
        CORS(self.app)
        self.socketio = SocketIO(self.app, cors_allowed_origins="*")

        # Configurar rutas
        self._setup_routes()

        # Cargar configuración de cámaras (pero NO iniciar streams)
        self.load_camera_config()

    def load_camera_config(self):
        """Carga configuración de cámaras desde Frigate (sin iniciar streams)"""
        try:
            import requests
            config_url = f"{self.frigate_url}/api/config"
            response = requests.get(config_url, timeout=10)
            response.raise_for_status()

            config = response.json()
            cameras = config.get('cameras', {})

            logger.info(f"Cargando configuración de {len(cameras)} cámaras desde Frigate")

            # Solo crear objetos RTSPStreamer, no iniciar streams
            for camera_name in cameras.keys():
                rtsp_url = f"rtsp://10.1.1.252:8554/{camera_name}_sub"  # Preferir sub stream
                streamer = RTSPStreamer(camera_name, rtsp_url)
                self.streams[camera_name] = streamer

            logger.info(f"Configuración cargada para cámaras: {list(self.streams.keys())}")

        except Exception as e:
            logger.error(f"Error cargando configuración de cámaras: {e}")

    def can_start_stream(self, camera_name: str) -> bool:
        """Verifica si se puede iniciar un nuevo stream"""
        return len(self.active_streams) < self.max_active_streams

    def start_stream_limited(self, camera_name: str) -> bool:
        """Inicia un stream con límite de concurrencia"""
        if camera_name not in self.streams:
            logger.warning(f"Cámara {camera_name} no encontrada")
            return False

        if camera_name in self.active_streams:
            logger.info(f"Stream {camera_name} ya está activo")
            return True

        if not self.can_start_stream(camera_name):
            logger.warning(f"Límite de streams activos alcanzado ({self.max_active_streams}). No se puede iniciar {camera_name}")
            return False

        try:
            self.streams[camera_name].start()
            self.active_streams.add(camera_name)
            logger.info(f"Iniciado stream {camera_name}. Activos: {len(self.active_streams)}/{self.max_active_streams}")
            return True
        except Exception as e:
            logger.error(f"Error iniciando stream {camera_name}: {e}")
            return False

    def stop_stream_limited(self, camera_name: str):
        """Detiene un stream y libera el slot"""
        if camera_name in self.active_streams:
            try:
                self.streams[camera_name].stop()
                self.active_streams.remove(camera_name)
                logger.info(f"Detenido stream {camera_name}. Activos: {len(self.active_streams)}/{self.max_active_streams}")
            except Exception as e:
                logger.error(f"Error deteniendo stream {camera_name}: {e}")

    def cleanup_inactive_streams(self):
        """Limpia streams que ya no están activos"""
        to_remove = []
        for camera_name in self.active_streams:
            if not self.streams[camera_name].is_streaming:
                to_remove.append(camera_name)

        for camera_name in to_remove:
            self.active_streams.remove(camera_name)
            logger.info(f"Limpiado stream inactivo: {camera_name}")

    def _setup_routes(self):
        """Configura las rutas del servidor"""

        @self.app.route('/api/rtsp/<camera_name>/start', methods=['POST'])
        def start_stream(camera_name):
            """Inicia el streaming de una cámara con límite de concurrencia"""
            if camera_name not in self.streams:
                return jsonify({'error': 'Camera not found'}), 404

            if self.start_stream_limited(camera_name):
                return jsonify({'status': 'started'})
            else:
                return jsonify({'error': 'Maximum active streams reached', 'max_streams': self.max_active_streams}), 429

        @self.app.route('/api/rtsp/<camera_name>/stop', methods=['POST'])
        def stop_stream(camera_name):
            """Detiene el streaming de una cámara"""
            if camera_name not in self.streams:
                return jsonify({'error': 'Camera not found'}), 404

            self.stop_stream_limited(camera_name)
            return jsonify({'status': 'stopped'})

        @self.app.route('/api/rtsp/status')
        def get_status():
            """Obtiene el estado de todos los streams con info de límites"""
            status = {
                camera_name: streamer.get_status()
                for camera_name, streamer in self.streams.items()
            }

            # Agregar info de límites
            status['_system'] = {
                'max_active_streams': self.max_active_streams,
                'current_active_streams': len(self.active_streams),
                'available_slots': self.max_active_streams - len(self.active_streams)
            }

            return jsonify(status)

        @self.app.route('/api/rtsp/<camera_name>/mjpeg')
        def mjpeg_stream(camera_name):
            """Stream MJPEG para una cámara"""
            if camera_name not in self.streams:
                return jsonify({'error': 'Camera not found'}), 404

            streamer = self.streams[camera_name]

            def generate():
                while True:
                    frame_data = streamer.get_jpeg_frame()
                    if frame_data:
                        yield (b'--frame\r\n'
                               b'Content-Type: image/jpeg\r\n\r\n' + frame_data + b'\r\n')
                    time.sleep(0.1)  # ~10 FPS

            return Response(generate(),
                          mimetype='multipart/x-mixed-replace; boundary=frame')

        @self.app.route('/api/rtsp/<camera_name>/snapshot')
        def get_snapshot(camera_name):
            """Obtiene un snapshot JPEG de la cámara"""
            if camera_name not in self.streams:
                return jsonify({'error': 'Camera not found'}), 404

            streamer = self.streams[camera_name]
            frame_data = streamer.get_jpeg_frame()

            if frame_data:
                return Response(frame_data, mimetype='image/jpeg')
            else:
                return jsonify({'error': 'No frame available'}), 503

        @self.app.route('/api/rtsp/start_all', methods=['POST'])
        def start_all_streams():
            """Inicia todos los streams RTSP (usar con precaución)"""
            started = self.start_streaming_all()
            return jsonify({
                'status': 'started',
                'started_count': started,
                'total_count': len(self.streams),
                'max_streams': self.max_active_streams
            })

        @self.app.route('/api/rtsp/stop_all', methods=['POST'])
        def stop_all_streams():
            """Detiene todos los streams RTSP"""
            self.stop_all()
            return jsonify({'status': 'stopped'})

    def start_streaming_all(self):
        """Inicia todos los streams RTSP (usar con precaución - puede sobrecargar el sistema)"""
        logger.warning(f"Iniciando TODOS los streams RTSP. Esto puede sobrecargar el sistema con {len(self.streams)} cámaras.")
        started = 0
        for camera_name in self.streams.keys():
            if self.start_stream_limited(camera_name):
                started += 1
            else:
                break  # Detener si se alcanza el límite

        logger.info(f"Iniciados {started}/{len(self.streams)} streams RTSP")
        return started

    def stop_all(self):
        """Detiene todos los streams"""
        for streamer in self.streams.values():
            streamer.stop()
        logger.info("Detenido streaming para todas las cámaras")

    def run(self, host='0.0.0.0', port=9701):
        """Ejecuta el servidor"""
        logger.info(f"Iniciando servidor RTSP proxy en {host}:{port}")
        logger.info(f"Límite de streams activos: {self.max_active_streams}")

        # NO iniciar automáticamente todos los streams
        # self.start_streaming_all()  # Comentado para evitar sobrecarga

        try:
            self.socketio.run(self.app, host=host, port=port, debug=False, allow_unsafe_werkzeug=True)
        except KeyboardInterrupt:
            logger.info("Servidor interrumpido por el usuario")
        finally:
            self.stop_all()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description='RTSP Proxy Server for Frigate')
    parser.add_argument('--frigate-url', default='http://10.1.1.252:5000',
                       help='URL del servidor Frigate')
    parser.add_argument('--host', default='0.0.0.0',
                       help='Host para el servidor proxy')
    parser.add_argument('--port', type=int, default=9701,
                       help='Puerto para el servidor proxy')
    parser.add_argument('--max-streams', type=int, default=16,
                       help='Máximo número de streams RTSP activos simultáneamente')

    args = parser.parse_args()

    server = RTSPProxyServer(args.frigate_url, max_active_streams=args.max_streams)
    server.run(host=args.host, port=args.port)