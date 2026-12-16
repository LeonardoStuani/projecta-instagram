"""Versão PC 1920×1080 a 60 fps. Captura o showreel quadro a quadro (window.seek, 30 fps) e monta o MP4 com a trilha.
Uso: python render_showreel.py   (roda da pasta fonte/; saída em ../)
"""
import json, os, subprocess, sys, pathlib
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

AQUI = pathlib.Path(__file__).resolve().parent
POST = AQUI.parent
FF = imageio_ffmpeg.get_ffmpeg_exe()
FPS, DUR = 60, 36.5
NF = int(round(DUR * FPS))
url = (AQUI / 'showreel-projecta-pc.html').as_uri() + '?capture=1'
video_mudo = AQUI / 'pc-mudo.mp4'

so = sys.argv[1:]  # opcional: lista de segundos para só tirar prints de conferência
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge')
    pg = b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    pg.goto(url); pg.evaluate('window.ready'); pg.wait_for_timeout(400)
    pops = pg.evaluate('window.POPS')
    if so:
        for s in so:
            pg.evaluate(f'window.seek({float(s)})')
            pg.screenshot(path=str(AQUI / 'check' / f't{float(s):05.2f}.png'))
        b.close(); sys.exit()
    ff = subprocess.Popen([FF, '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'png', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', str(FPS), str(video_mudo)],
                          stdin=subprocess.PIPE)
    for i in range(NF):
        pg.evaluate(f'window.seek({i / FPS})')
        ff.stdin.write(pg.screenshot(type='png'))
        if i % 150 == 0: print('quadro', i, '/', NF, flush=True)
    ff.stdin.close(); ff.wait(); b.close()

wav = AQUI / 'trilha-pc.wav'
subprocess.run([sys.executable, str(AQUI / 'trilha_pc.py'), str(wav), json.dumps(pops)], check=True)
final = AQUI / 'showreel-projecta-pc.mp4'
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', str(video_mudo), '-i', str(wav),
                '-af', 'loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.75:level=false', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
                '-movflags', '+faststart', '-shortest', str(final)], check=True)
subprocess.run([FF, '-y', '-loglevel', 'error', '-ss', '32.8', '-i', str(final), '-frames:v', '1', '-q:v', '2', str(AQUI / 'capa-pc.jpg')], check=True)
os.remove(video_mudo)
print('ok', final)
