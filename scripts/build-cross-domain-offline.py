"""Build or verify both static downloads. Run with Python 3 from any directory."""
import argparse
import base64
import io
import html as markup
import json
import re
import struct
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1] / "emergent-imagination"
game = root / "Cross-domain-Worlds.html"
archive = game.with_suffix(".zip")
worlds = "https://www.philosophyofintelligence.life/emergent-imagination/"


def source(path):
    return (root / path).read_text(encoding="utf-8")


def b64(data):
    return base64.b64encode(data).decode("ascii")


def replace_once(text, pattern, content):
    result, count = re.subn(pattern, lambda _: content, text, flags=re.S)
    if count != 1:
        raise ValueError(f"Expected exactly one match for {pattern}, found {count}")
    return result


def recordings():
    # Reproduce the small on-demand packs used by speech.js from the original
    # banks. Keep the data inert until the player asks for a specific recording.
    banks = sorted((root / "speech").glob("*-?.bin"))
    if len(banks) != 48:
        raise ValueError("Missing premise banks")
    for bank in banks:
        data = bank.read_bytes()
        offsets = struct.unpack_from("<185I", data)
        if offsets[0] != 0 or offsets[-1] + 740 != len(data):
            raise ValueError(f"Invalid bank length in {bank.name}")
        clips = [data[740+a:740+b] for a, b in zip(offsets, offsets[1:])]
        if any(not clip.startswith(b"OggS") for clip in clips):
            raise ValueError(f"Invalid recording in {bank.name}")
        for i in range(0, len(clips), 4):
            path = f"speech/fast/{bank.stem}/{i//4}.bin"
            yield path, "\n".join(map(b64, clips[i:i+4]))
    digits = source("speech/small-digits.json")
    if set(json.loads(digits)) != set("123456789"):
        raise ValueError("Expected all nine spoken digits")
    yield "speech/small-digits.json", digits
    yield "mp3-encoder.wasm", b64((root / "mp3-encoder.wasm").read_bytes())
    for voice in ["heart", "emma"]:
        path = f"audio/palace-{voice}.mp3"
        yield path, b64((root / path).read_bytes())


def offline_html():
    html = source("cross-domain.html")
    html = replace_once(html, r'<title>.*?</title>', '<title>Cross-domain Worlds · Offline</title>')
    html = replace_once(html, r'  <style id="download-styles">.*?</style>', '')
    html = replace_once(html, r'  <!-- Downloads -->.*?<!-- End downloads -->',
                        '  <span class="overline">Offline</span>')
    html = replace_once(html, r'<script id="download-actions">.*?</script>', '')
    html = replace_once(html, r'  <script type="speculationrules">.*?</script>', '')
    html = html.replace('href="./"', f'href="{worlds}"').replace('‹ Back to worlds', '‹ All worlds online')
    html = html.replace('Enable JavaScript to play Cross-domain Worlds.',
                        'Open this file in a browser with JavaScript enabled to play Cross-domain Worlds.')
    html = html.replace('This browser saves your settings and recent sessions.',
                        'Settings and history stay on this device when local storage is available. Device voices may need a connection.')
    html = html.replace('mark.svg', 'data:image/svg+xml;base64,' + b64((root / 'mark.svg').read_bytes()))
    css = source("style.css") + "\n" + source("worlds.css")
    css = css.replace('stars.svg', 'data:image/svg+xml;base64,' + b64((root / 'stars.svg').read_bytes()))
    html = replace_once(html, r'<link rel="stylesheet" href="style.css[^"]*">\s*<link rel="stylesheet" href="worlds.css[^"]*">',
                        '<style>\n' + css + '\npre{white-space:pre-wrap;overflow-wrap:anywhere}</style>')
    html = replace_once(html, r' · <a href="encoder-credits.txt"[^>]*>MP3 credits ↗</a>', '')
    html = html.replace('</aside>', '<details><summary>MP3 credits</summary><pre>' +
                        markup.escape(source("encoder-credits.txt")) + '</pre></details></aside>')
    credits = source("speech/credits.html").split("</h1>", 1)[1].split("</html>", 1)[0]
    html = replace_once(html, r'<a href="speech/credits.html"[^>]*>Voice credits ↗</a></p>',
                        '</p><details><summary>Voice credits</summary>' + credits + '</details>')
    scripts = re.findall(r'<script defer src="([^"?]+).*?"></script>', html)
    if scripts != ['relations.js', 'speech/samples.js', 'speech.js', 'davinci.js', 'lock-session.js', 'cross-domain.js']:
        raise ValueError("Check the game script list")
    html = re.sub(r'  <script defer src="[^"]+"></script>\n', '', html)
    parts = [html.split('</body>', 1)[0]]
    for path, data in recordings():
        if '<' in data:
            raise ValueError(f"Unsafe data in {path}")
        parts.append(f'<script type="application/octet-stream" id="{path}">{data}</script>')
    for script in scripts:
        # Samples are already present in the complete premise library.
        if script == 'speech/samples.js':
            continue
        js = source(script)
        if script == 'speech.js':
            js = replace_once(js, r'  function readFile\(path,.*?\n  \}', """  async function readFile(path){
    const data=document.getElementById(path);
    if(!data)throw Error('Missing offline recording');
    return (path.endsWith('.mp3')||path.endsWith('.wasm'))?unpack(data.textContent):new TextEncoder().encode(data.textContent).buffer;
  }""")
        if script == 'cross-domain.js':
            js = js.replace('href="./">All worlds', f'href="{worlds}">All worlds online')
            js = js.replace('Check your audio connection and try again.', 'Try another browser or a local device voice.')
            js = js.replace('Check the connection or choose a different voice.', 'Choose a different voice or use Text only.')
        if '</script' in js.lower() or 'fetch(' in js:
            raise ValueError(f"Check inline script {script}")
        parts.append('<script>\n' + js + '\n</script>')
    parts.append('</body>\n</html>\n')
    return '\n'.join(parts).encode('utf-8')


def make_zip(data):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w') as bundle:
        member = zipfile.ZipInfo(game.name, (2026, 1, 1, 0, 0, 0))
        member.create_system = 3
        member.external_attr = 0o100644 << 16
        bundle.writestr(member, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=6)
    return stream.getvalue()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    data = offline_html()
    if not args.check:
        archive.write_bytes(make_zip(data))
        game.write_bytes(data)
    if game.read_bytes() != data:
        raise ValueError("Offline game needs rebuilding")
    with zipfile.ZipFile(archive) as bundle:
        if bundle.namelist() != [game.name] or bundle.read(game.name) != data:
            raise ValueError("ZIP needs rebuilding")
    print(f"Verified {game.name} ({len(data):,} bytes) and {archive.name} ({archive.stat().st_size:,} bytes)")


if __name__ == '__main__':
    main()
