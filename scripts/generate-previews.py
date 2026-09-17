"""
Script para generar clips de vista previa (preview videos) para la sección Tutoriales.
Permite descargar automáticamente videos de YouTube, recortar un fragmento de unos segundos,
eliminar el audio (para reducir peso al máximo) y optimizar el MP4 para reproducción web instantánea.

Uso:
  1. Procesar todos los tutoriales configurados:
     python scripts/generate-previews.py
     (o también: npm run update-previews)

  2. Procesar un video individual personalizado:
     python scripts/generate-previews.py --id <YOUTUBE_ID_O_URL> --out preview-1.mp4 --start 10 --duration 6
"""

import os
import sys
import argparse
import subprocess
import shutil

# Lista predeterminada de tutoriales y configuración de recorte
DEFAULT_VIDEOS = [
    {
        "id": "YelNpnXzk9U",
        "name": "Luz, Biblia, Acción",
        "out": "preview-1.mp4",
        "start": 8,       # Segundo donde inicia el clip
        "duration": 6     # Duración en segundos del clip
    },
    {
        "id": "7iiE-cE03So",
        "name": "¿Quién Soy? Biblia",
        "out": "preview-2.mp4",
        "start": 8,
        "duration": 6
    },
    {
        "id": "W2i8z7l7xHc",
        "name": "¿Recuerdas? Noé",
        "out": "preview-3.mp4",
        "start": 8,
        "duration": 6
    },
    {
        "id": "TpGIZSUScmU",
        "name": "¿Recuerdas? Ester",
        "out": "preview-4.mp4",
        "start": 8,
        "duration": 6
    },
    {
        "id": "I_9SXK-NCjY",
        "name": "¿Recuerdas? David",
        "out": "preview-5.mp4",
        "start": 12,
        "duration": 6
    },
]

def check_dependencies():
    # Verificar ffmpeg
    if not shutil.which("ffmpeg"):
        print("[ERROR] No se encontró 'ffmpeg' en el sistema. Asegúrate de tenerlo instalado y en el PATH.")
        sys.exit(1)
    
    # Verificar yt-dlp
    try:
        import yt_dlp
    except ImportError:
        print("[INFO] Instalando dependencia requerida 'yt-dlp'...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "yt-dlp"])
        import yt_dlp

def process_video(video_id_or_url: str, output_name: str, start_time: int, duration: int, dest_dir: str):
    import yt_dlp

    # Normalizar URL o ID
    if "youtube.com" in video_id_or_url or "youtu.be" in video_id_or_url:
        url = video_id_or_url
    else:
        url = f"https://www.youtube.com/watch?v={video_id_or_url}"

    os.makedirs(dest_dir, exist_ok=True)
    out_file = os.path.join(dest_dir, output_name)
    temp_file = os.path.join(dest_dir, f"temp_{output_name}")

    print(f"\nDescargando y procesando: {url}")
    print(f"  Inicio: {start_time}s | Duración: {duration}s -> {output_name}")

    ydl_opts = {
        'format': 'bestvideo[ext=mp4][height<=720]/best[ext=mp4][height<=720]/best[height<=720]/best',
        'outtmpl': temp_file,
        'quiet': True,
        'no_warnings': True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.extract_info(url, download=True)

        actual_temp = temp_file
        if not os.path.exists(actual_temp):
            for ext in ['.mp4', '.mkv', '.webm']:
                candidate = temp_file + ext
                if os.path.exists(candidate):
                    actual_temp = candidate
                    break
                candidate_noext = os.path.splitext(temp_file)[0] + ext
                if os.path.exists(candidate_noext):
                    actual_temp = candidate_noext
                    break

        if not os.path.exists(actual_temp):
            print(f"  [ERROR] No se pudo encontrar el archivo temporal descargado.")
            return False

        # Procesar con ffmpeg
        cmd = [
            "ffmpeg", "-y",
            "-ss", str(start_time),
            "-i", actual_temp,
            "-t", str(duration),
            "-an",  # Sin pista de audio para ultra bajo peso y autoplay seguro
            "-c:v", "libx264",
            "-preset", "slow",
            "-crf", "22",
            "-movflags", "+faststart",
            "-pix_fmt", "yuv420p",
            out_file
        ]

        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        
        size_kb = os.path.getsize(out_file) / 1024
        print(f"  Generado exitosamente: {output_name} ({size_kb:.1f} KB)")

        # Limpiar archivo temporal
        if os.path.exists(actual_temp):
            os.remove(actual_temp)
        return True

    except Exception as e:
        print(f"  Error al procesar {url}: {e}")
        return False

def main():
    parser = argparse.ArgumentParser(description="Generador de previews de video para True Joy.")
    parser.add_argument("--id", help="ID de YouTube o URL completa del video", default=None)
    parser.add_argument("--out", help="Nombre del archivo de salida (ej: preview-1.mp4)", default="preview-custom.mp4")
    parser.add_argument("--start", type=int, help="Segundo inicial para recortar", default=8)
    parser.add_argument("--duration", type=int, help="Duración del clip en segundos", default=6)
    
    args = parser.parse_args()

    check_dependencies()

    # Directorio de destino: public/videos
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    dest_dir = os.path.join(root_dir, "public", "videos")

    if args.id:
        # Modo individual
        process_video(args.id, args.out, args.start, args.duration, dest_dir)
    else:
        # Modo lote (todos los videos por defecto)
        print("=====================================================")
        print("  Generando vistas previas de la sección Tutoriales")
        print("=====================================================")
        success_count = 0
        for item in DEFAULT_VIDEOS:
            print(f"\n[{item['name']}]")
            ok = process_video(item["id"], item["out"], item["start"], item["duration"], dest_dir)
            if ok:
                success_count += 1
        
        print("\n-----------------------------------------------------")
        print(f"Completado: {success_count}/{len(DEFAULT_VIDEOS)} videos generados correctamente en public/videos/")
        print("-----------------------------------------------------")

if __name__ == "__main__":
    main()
