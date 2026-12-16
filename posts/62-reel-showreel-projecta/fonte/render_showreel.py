"""Captura o showreel quadro a quadro (window.seek, 30 fps) e monta o MP4 com a trilha.
Uso: python render_showreel.py   (roda da pasta fonte/; saída em ../)
"""
import os, subprocess, sys, pathlib
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

AQUI = pathlib.Path(__file__).resolve().parent
POST = AQUI.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS, DUR = 30, 32.6
NF = int(round(DUR * FPS))
url = (AQUI / 'showreel-projecta.html').as_uri() + '?capture=1'
video_mudo = POST / 'showreel-mudo.mp4'

so = sys.argv[1:]  # opcional: lista de segundos para só tirar prints de conferência
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge')
    pg = b.new_page(viewport={'width': 1080, 'height': 1920}, device_scale_factor=1)
    pg.goto(url); pg.evaluate('window.ready'); pg.wait_for_timeout(400)
    if so:
        for s in so:
            pg.evaluate(f'window.seek({float(s)})')
            pg.screenshot(path=str(POST / 'frames-check' / f't{float(s):05.2f}.png'))
        b.close(); sys.exit()
    ff = subprocess.Popen([FF, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'png', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', str(FPS), str(video_mudo)],
                          stdin=subprocess.PIPE)
    for i in range(NF):
        pg.evaluate(f'window.seek({i / FPS})')
        ff.stdin.write(pg.screenshot(type='png'))
        if i % 150 == 0: print('quadro', i, '/', NF, flush=True)
    ff.stdin.close(); ff.wait(); b.close()

wav = AQUI / 'trilha.wav'
subprocess.run([sys.executable, str(AQUI / 'trilha_showreel.py'), str(wav)], check=True)
final = POST / 'showreel-projecta.mp4'
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', str(video_mudo), '-i', str(wav),
                '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.83:level=false', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-movflags', '+faststart', '-shortest', str(final)], check=True)
subprocess.run([FF, '-y', '-loglevel', 'error', '-ss', '28.6', '-i', str(final), '-frames:v', '1', '-q:v', '2', str(POST / 'capa.jpg')], check=True)
os.remove(video_mudo)
print('ok', final)
