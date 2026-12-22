"""Install the APK on a running emulator and hold a short conversation, by accessibility label.
   python scripts/android-smoke.py app-release.apk out-dir      (ANDROID_SERIAL picks the device)"""
import os, re, subprocess, sys, time

APK, OUT = sys.argv[1], sys.argv[2]
PKG = 'dev.tarunkm.voicefreecalling'
os.makedirs(OUT, exist_ok=True)


def adb(*a, t=60):
    try:
        return subprocess.run(['adb', *a], capture_output=True, timeout=t).stdout
    except subprocess.TimeoutExpired:
        print('the device stopped answering:', ' '.join(a), flush=True)
        sys.exit(1)


def nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/u.xml')
    x = adb('exec-out', 'cat', '/sdcard/u.xml').decode('utf8', 'replace')
    out = []
    for m in re.finditer(r'<node [^>]*>', x):
        g = lambda k: (re.search(k + r'="([^"]*)"', m.group(0)) or ['', ''])[1]
        out.append((g('text') or g('content-desc'), g('class').split('.')[-1], [int(n) for n in re.findall(r'\d+', g('bounds'))]))
    return out


def find(label, cls=None, seconds=90, exact=False):
    end = time.time() + seconds
    while time.time() < end:
        seen = nodes()
        if any("isn't responding" in n and 'Voice-Free' not in n for n, _, _ in seen):
            for name, _, b in seen:
                if name == 'Wait':
                    adb('shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
        for name, c, b in seen:
            if (name == label if exact else label.lower() in name.lower()) and (not cls or c == cls) and b[3] > b[1]:
                return b
        time.sleep(1)
    shot('failed')
    print('NOT FOUND:', label, '\non screen:', [n for n, _, _ in nodes() if n][:30])
    print(adb('logcat', '-d', '-t', '150', '*:W').decode('utf8', 'replace'))
    sys.exit(1)


def tap(label, cls=None, exact=False):
    b = find(label, cls, exact=exact)
    adb('shell', 'input', 'tap', str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
    print('tapped', label, flush=True)
    time.sleep(1.5)


def shot(name):
    with open(f'{OUT}/{name}.png', 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p'))


print(adb('install', '-r', APK).decode().strip())
adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
adb('shell', 'pm', 'clear', PKG)
# A fresh emulator sometimes opens its own home-screen menu over us; go home, then start.
adb('shell', 'input', 'keyevent', '3')
time.sleep(3)
adb('shell', 'am', 'start', '-n', f'{PKG}/.MainActivity')
top = find('Voice-Free Calling')[1]
shot('1-welcome')
assert top > 40, f'the header is under the status bar (top {top})'
tap('Get started')
shot('2-what-fits-you')
tap('Next')
tap('', 'EditText')  # the only text box on this step
adb('shell', 'input', 'text', 'Asha')
time.sleep(2)
shot('3-name-with-keyboard')
adb('shell', 'input', 'keyevent', '4')
tap('Finish')
find('Asha')
shot('4-home')
tap('Bank')
shot('5-before-the-call')
tap('Someone answered')
find('Phones do not let apps listen')
time.sleep(2)
tap('', 'EditText')  # the reply box
adb('shell', 'input', 'text', 'Hello')
time.sleep(2)
find('Speak', 'Button', exact=True)
shot('6-typing-with-keyboard')
adb('shell', 'input', 'keyevent', '4')
tap('Speak', 'Button', exact=True)
shot('7-conversation')
tap('End', 'Button', exact=True)
tap('It worked')
find('Asha')
shot('8-home-after')
assert b'FATAL EXCEPTION' not in adb('logcat', '-d'), 'the app crashed'
print('all passed')
