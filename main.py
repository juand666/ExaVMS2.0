#!/usr/bin/env python3
"""
ExaVMS - Frigate RTSP Viewer Launcher
Script principal para elegir entre OpenCV y GStreamer
"""

import sys
import argparse

def check_opencv():
    """Verificar si OpenCV está disponible"""
    try:
        import cv2
        return True
    except ImportError:
        return False

def check_gstreamer():
    """Verificar si GStreamer/PyGObject está disponible"""
    try:
        import gi
        gi.require_version('Gst', '1.0')
        gi.require_version('Gtk', '3.0')
        from gi.repository import Gst, Gtk
        return True
    except (ImportError, ValueError):
        return False

def main():
    parser = argparse.ArgumentParser(
        description='ExaVMS - Frigate RTSP Viewer',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Ejemplos de uso:

  # Usar OpenCV (recomendado)
  python main.py opencv --frigate-url http://10.1.1.252:5000

  # Usar GStreamer (requiere instalación adicional)
  python main.py gstreamer --frigate-url http://10.1.1.252:5000

  # Auto-detectar mejor opción disponible
  python main.py auto
        """
    )

    parser.add_argument('backend',
                       choices=['opencv', 'gstreamer', 'auto'],
                       help='Backend de video a usar')
    parser.add_argument('--frigate-url',
                       default='http://10.1.1.252:5000',
                       help='URL del servidor Frigate')
    parser.add_argument('--rtsp-port',
                       type=int,
                       default=8554,
                       help='Puerto RTSP de go2rtc')

    args = parser.parse_args()

    print("ExaVMS - Frigate RTSP Viewer")
    print("=" * 40)
    print(f"Servidor Frigate: {args.frigate_url}")
    print(f"Puerto RTSP: {args.rtsp_port}")
    print()

    # Determinar qué backend usar
    if args.backend == 'auto':
        if check_opencv():
            backend = 'opencv'
            print("✓ OpenCV disponible - usando OpenCV")
        elif check_gstreamer():
            backend = 'gstreamer'
            print("✓ GStreamer disponible - usando GStreamer")
        else:
            print("❌ Error: Ni OpenCV ni GStreamer están disponibles")
            print("Instala OpenCV con: pip install opencv-python")
            sys.exit(1)
    else:
        backend = args.backend

    # Verificar que el backend elegido esté disponible
    if backend == 'opencv' and not check_opencv():
        print("❌ Error: OpenCV no está instalado")
        print("Instala con: pip install opencv-python")
        sys.exit(1)

    if backend == 'gstreamer' and not check_gstreamer():
        print("❌ Error: GStreamer/PyGObject no está instalado")
        print("Instala con: pip install PyGObject")
        print("Nota: GStreamer requiere instalación del sistema en Windows")
        sys.exit(1)

    print(f"Usando backend: {backend}")
    print()

    # Importar y ejecutar el backend apropiado
    try:
        if backend == 'opencv':
            from frigate_viewer import FrigateViewer
            viewer = FrigateViewer(args.frigate_url)
            if viewer.cameras:
                viewer.run()
            else:
                print("No se pudo conectar a ninguna cámara")
                sys.exit(1)

        elif backend == 'gstreamer':
            from frigate_viewer_gst import FrigateViewerGTK
            viewer = FrigateViewerGTK(args.frigate_url)
            viewer.run()

    except KeyboardInterrupt:
        print("\nInterrumpido por el usuario")
    except Exception as e:
        print(f"Error ejecutando aplicación: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()