#!/usr/bin/env python3
"""
Script de prueba para verificar conexiones RTSP sin interfaz gráfica
"""

import cv2
import requests
import time
import sys

def test_frigate_connection(frigate_url="http://10.1.1.252:5000"):
    """Probar conexión a Frigate y listar cámaras disponibles"""
    try:
        print(f"🔍 Probando conexión a Frigate: {frigate_url}")

        # Probar API de configuración
        config_url = f"{frigate_url}/api/config"
        response = requests.get(config_url, timeout=5)
        response.raise_for_status()

        config = response.json()
        cameras = config.get('cameras', {})

        print(f"✅ Conectado a Frigate - {len(cameras)} cámaras encontradas:")
        for name in cameras.keys():
            print(f"   📹 {name}")

        return list(cameras.keys())

    except Exception as e:
        print(f"❌ Error conectando a Frigate: {e}")
        return []

def test_rtsp_connection(camera_name, rtsp_url):
    """Probar conexión RTSP individual"""
    try:
        print(f"🎥 Probando RTSP: {camera_name} -> {rtsp_url}")

        cap = cv2.VideoCapture(rtsp_url, cv2.CAP_FFMPEG)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        if not cap.isOpened():
            print(f"   ❌ No se pudo abrir stream RTSP")
            return False

        # Intentar leer algunos frames
        success_count = 0
        for i in range(5):
            ret, frame = cap.read()
            if ret and frame is not None:
                success_count += 1
                print(f"   ✅ Frame {i+1} recibido - Resolución: {frame.shape[1]}x{frame.shape[0]}")
            else:
                print(f"   ⚠️  Frame {i+1} falló")
            time.sleep(0.1)

        cap.release()

        if success_count > 0:
            print(f"   🎉 ¡Conexión RTSP exitosa! ({success_count}/5 frames)")
            return True
        else:
            print(f"   ❌ No se pudieron recibir frames")
            return False

    except Exception as e:
        print(f"   💥 Error en RTSP: {e}")
        return False

def main():
    print("ExaVMS - RTSP Connection Test")
    print("=" * 40)

    frigate_url = "http://10.1.1.252:5000"

    # Probar conexión a Frigate
    cameras = test_frigate_connection(frigate_url)
    if not cameras:
        print("No se pudo conectar a Frigate. Verifica que esté ejecutándose.")
        sys.exit(1)

    print("\n🔬 Probando conexiones RTSP...")
    print("-" * 40)

    successful_connections = 0

    for camera_name in cameras:
        # Probar diferentes URLs RTSP
        rtsp_urls = [
            f"rtsp://10.1.1.252:8554/{camera_name}",
            f"rtsp://10.1.1.252:8554/{camera_name}_sub",
            f"rtsp://10.1.1.252:8554/{camera_name}_main"
        ]

        connected = False
        for rtsp_url in rtsp_urls:
            if test_rtsp_connection(camera_name, rtsp_url):
                successful_connections += 1
                connected = True
                break

        if not connected:
            print(f"❌ {camera_name}: No se pudo conectar a ninguna URL RTSP")

        print()  # Línea en blanco entre cámaras

    print("=" * 40)
    print(f"📊 Resultados: {successful_connections}/{len(cameras)} cámaras conectadas exitosamente")

    if successful_connections > 0:
        print("\n🎯 ¡Excelente! Puedes ejecutar la aplicación completa:")
        print("   python main.py opencv")
        print("   # o")
        print("   run_viewer.bat")
    else:
        print("\n⚠️  No se pudo conectar a ninguna cámara RTSP.")
        print("Verifica:")
        print("   1. Que Frigate esté ejecutándose")
        print("   2. Que go2rtc esté habilitado (puerto 8554)")
        print("   3. Que no haya firewall bloqueando RTSP")

if __name__ == "__main__":
    main()