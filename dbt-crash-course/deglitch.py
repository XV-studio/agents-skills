# python3 deglitch.py in.mp4 out.mp4 — replace rare corrupted (tiled) screenshot frames with the previous good frame
import subprocess, sys, numpy as np
src, dst = sys.argv[1:3]
W, H, FPS, T = 1280, 720, 30, 10.0
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE)
wr = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', src,
                       '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', sys.argv[3] if len(sys.argv) > 3 else '22', '-preset', 'medium', '-pix_fmt', 'yuv420p',
                       '-c:a', 'copy', '-movflags', '+faststart', dst], stdin=subprocess.PIPE)
N = W * H * 3 // 2
def small(b): return np.frombuffer(b, np.uint8, W * H).reshape(H, W)[::8, ::8].astype(np.int16)
def diff(a, b): return float(np.abs(a - b).mean())
buf = []
def fill():
    while len(buf) < 4:
        b = rd.stdout.read(N)
        if len(b) < N: return
        buf.append((b, small(b)))
fill(); good = buf[0]; i = 0; fixed = []
while buf:
    b, s = buf.pop(0); fill()
    if diff(s, good[1]) > T and any(diff(x[1], good[1]) < T / 2 for x in buf[:3]):
        fixed.append(i); b, s = good
    wr.stdin.write(b); good = (b, s); i += 1
wr.stdin.close(); wr.wait()
print(f'{src}: {i} frames, repaired {len(fixed)}: {fixed[:40]}')
