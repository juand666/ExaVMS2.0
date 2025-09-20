#!/usr/bin/env python3
"""
ExaVMS - Frigate RTSP Viewer (GStreamer version)
Aplicación Python con GStreamer para visualizar streams RTSP de Frigate
"""

import gi
gi.require_version('Gst', '1.0')
gi.require_version('Gtk', '3.0')
gi.require_version('GdkX11', '3.0')
from gi.repository import Gst, Gtk, Gdk, GLib
import requests
import json
import sys
import threading
import time
from typing import Dict, List, Optional
import argparse

class CameraWidget(Gtk.Box):
    """Widget GTK para una cámara individual"""

    def __init__(self, name: str, rtsp_url: str):
        super().__init__(orientation=Gtk.Orientation.VERTICAL)
        self.name = name
        self.rtsp_url = rtsp_url
        self.pipeline = None
        self.is_playing = False

        # Crear elementos GTK
        self.set_border_width(5)

        # Label con nombre de la cámara
        self.label = Gtk.Label(label=name)
        self.label.set_margin_bottom(5)
        self.pack_start(self.label, False, False, 0)

        # Área de video
        self.video_area = Gtk.DrawingArea()
        self.video_area.set_size_request(320, 240)
        self.video_area.connect('realize', self._on_video_realize)
        self.video_area.connect('draw', self._on_video_draw)
        self.pack_start(self.video_area, True, True, 0)

        # Barra de estado
        self.status_bar = Gtk.Statusbar()
        self.status_context = self.status_bar.get_context_id("camera_status")
        self.pack_end(self.status_bar, False, False, 0)

        # Botón de control
        self.control_button = Gtk.Button(label="Play")
        self.control_button.connect('clicked', self._on_control_clicked)
        self.pack_end(self.control_button, False, False, 0)

    def _on_video_realize(self, widget):
        """Configurar GStreamer cuando el widget se realiza"""
        pass

    def _on_video_draw(self, widget, cr):
        """Dibujar el área de video"""
        # Aquí se renderizaría el video con GStreamer
        # Por simplicidad, mostramos un placeholder
        cr.set_source_rgb(0.2, 0.2, 0.2)
        cr.paint()

        cr.set_source_rgb(1, 1, 1)
        cr.move_to(10, 30)
        cr.show_text(f"RTSP: {self.rtsp_url}")

        if self.is_playing:
            cr.set_source_rgb(0, 1, 0)
            cr.move_to(10, 60)
            cr.show_text("PLAYING")
        else:
            cr.set_source_rgb(1, 0, 0)
            cr.move_to(10, 60)
            cr.show_text("STOPPED")

    def _on_control_clicked(self, button):
        """Manejar click del botón de control"""
        if self.is_playing:
            self.stop_stream()
        else:
            self.start_stream()

    def start_stream(self):
        """Iniciar stream RTSP"""
        try:
            # Crear pipeline GStreamer
            pipeline_str = f'rtspsrc location={self.rtsp_url} ! rtph264depay ! h264parse ! avdec_h264 ! videoconvert ! autovideosink'
            self.pipeline = Gst.parse_launch(pipeline_str)

            # Configurar bus para manejar mensajes
            bus = self.pipeline.get_bus()
            bus.add_signal_watch()
            bus.connect('message', self._on_bus_message)

            # Iniciar pipeline
            self.pipeline.set_state(Gst.State.PLAYING)
            self.is_playing = True
            self.control_button.set_label("Stop")
            self.status_bar.push(self.status_context, f"Conectando a {self.name}...")

        except Exception as e:
            print(f"Error iniciando stream {self.name}: {e}")
            self.status_bar.push(self.status_context, f"Error: {e}")

    def stop_stream(self):
        """Detener stream RTSP"""
        if self.pipeline:
            self.pipeline.set_state(Gst.State.NULL)
            self.is_playing = False
            self.control_button.set_label("Play")
            self.status_bar.push(self.status_context, f"Detenido: {self.name}")

    def _on_bus_message(self, bus, message):
        """Manejar mensajes del bus GStreamer"""
        if message.type == Gst.MessageType.ERROR:
            err, debug = message.parse_error()
            print(f"Error en {self.name}: {err}, {debug}")
            self.status_bar.push(self.status_context, f"Error: {err}")
            self.is_playing = False
            self.control_button.set_label("Play")

        elif message.type == Gst.MessageType.EOS:
            print(f"Fin de stream en {self.name}")
            self.status_bar.push(self.status_context, f"Fin de stream: {self.name}")
            self.is_playing = False
            self.control_button.set_label("Play")

        elif message.type == Gst.MessageType.STATE_CHANGED:
            old_state, new_state, pending_state = message.parse_state_changed()
            if new_state == Gst.State.PLAYING:
                self.status_bar.push(self.status_context, f"Reproduciendo: {self.name}")


class FrigateViewerGTK:
    """Aplicación GTK para visualizar múltiples streams RTSP"""

    def __init__(self, frigate_url: str = "http://10.1.1.252:5000"):
        self.frigate_url = frigate_url.rstrip('/')
        self.cameras: Dict[str, CameraWidget] = {}

        # Inicializar GStreamer
        Gst.init(None)

        # Crear ventana principal
        self.window = Gtk.Window(title="ExaVMS - Frigate RTSP Viewer (GStreamer)")
        self.window.set_default_size(1200, 800)
        self.window.connect('destroy', self._on_window_destroy)

        # Crear layout principal
        main_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        self.window.add(main_box)

        # Barra de herramientas
        toolbar = Gtk.Toolbar()
        main_box.pack_start(toolbar, False, False, 0)

        # Botón de recargar
        reload_button = Gtk.ToolButton(label="Recargar")
        reload_button.connect('clicked', self._on_reload_clicked)
        toolbar.insert(reload_button, -1)

        # Área de scroll para las cámaras
        scrolled = Gtk.ScrolledWindow()
        main_box.pack_start(scrolled, True, True, 0)

        # Grid para las cámaras
        self.camera_grid = Gtk.Grid()
        self.camera_grid.set_column_homogeneous(True)
        self.camera_grid.set_row_homogeneous(True)
        scrolled.add(self.camera_grid)

        # Barra de estado
        self.status_bar = Gtk.Statusbar()
        main_box.pack_end(self.status_bar, False, False, 0)

        # Cargar cámaras
        self.load_cameras()

    def load_cameras(self):
        """Carga la configuración de cámaras desde Frigate"""
        try:
            print(f"Conectando a Frigate en {self.frigate_url}")

            # Limpiar grid anterior
            for child in self.camera_grid.get_children():
                self.camera_grid.remove(child)
            self.cameras.clear()

            # Obtener configuración de Frigate
            config_url = f"{self.frigate_url}/api/config"
            response = requests.get(config_url, timeout=10)
            response.raise_for_status()
            config = response.json()

            cameras = config.get('cameras', {})
            print(f"Encontradas {len(cameras)} cámaras en Frigate")

            # Crear widgets para cada cámara
            row, col = 0, 0
            max_cols = 3

            for camera_name, camera_config in cameras.items():
                # Generar URL RTSP
                rtsp_url = f"rtsp://{self.frigate_url.split('://')[1].split(':')[0]}:8554/{camera_name}"

                # Crear widget de cámara
                camera_widget = CameraWidget(camera_name, rtsp_url)
                self.cameras[camera_name] = camera_widget

                # Agregar al grid
                self.camera_grid.attach(camera_widget, col, row, 1, 1)

                # Avanzar posición
                col += 1
                if col >= max_cols:
                    col = 0
                    row += 1

            self.camera_grid.show_all()
            self.status_bar.push(0, f"Cargadas {len(cameras)} cámaras")

        except Exception as e:
            print(f"Error cargando configuración de Frigate: {e}")
            self.status_bar.push(0, f"Error: {e}")

    def _on_reload_clicked(self, button):
        """Manejar click del botón recargar"""
        self.load_cameras()

    def _on_window_destroy(self, window):
        """Manejar cierre de ventana"""
        # Detener todos los streams
        for camera in self.cameras.values():
            camera.stop_stream()

        Gtk.main_quit()

    def run(self):
        """Ejecutar la aplicación"""
        self.window.show_all()
        Gtk.main()


def main():
    parser = argparse.ArgumentParser(description='ExaVMS - Frigate RTSP Viewer (GStreamer)')
    parser.add_argument('--frigate-url', default='http://10.1.1.252:5000',
                       help='URL del servidor Frigate (default: http://10.1.1.252:5000)')

    args = parser.parse_args()

    print("ExaVMS - Frigate RTSP Viewer (GStreamer)")
    print("=" * 50)
    print(f"Servidor Frigate: {args.frigate_url}")
    print()

    try:
        viewer = FrigateViewerGTK(args.frigate_url)
        viewer.run()

    except KeyboardInterrupt:
        print("\nInterrumpido por el usuario")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()