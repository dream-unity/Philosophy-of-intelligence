"""Build or verify both static downloads. Run with Python 3 from any directory."""
import argparse
import base64
import io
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


def check_cast(script):
    """Check every initial letter, direction and final letter for all three speakers."""
    match = re.search(r'window\.EI_CAST\s*=\s*(\[.*\])\s*;?\s*$', script, flags=re.S)
    if not match:
        raise ValueError("Missing headphone cast")
    cast = json.loads(match[1])
    letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
    keys = {role + letter for role in 'so' for letter in letters}
    keys.update('d' + d for d in 'N E S W NE SE SW NW NNE ENE ESE SSE SSW WSW WNW NNW'.split())
    if len(cast) != 3 or any(set(voice) != keys for voice in cast):
        raise ValueError("Each of the three voices needs a complete vocabulary")
    for key in keys:
        clips = {base64.b64decode(voice[key], validate=True) for voice in cast}
        if len(clips) != 3 or any(len(clip) % 2 or not any(clip) for clip in clips):
            raise ValueError(f"Invalid or duplicated headphone audio for {key}")


def recordings():
    # Reproduce the small on-demand packs used by speech.js from the original
    # banks. Keep the data inert until the player asks for a specific recording.
    banks = sorted((root / "speech").glob("*-?.bin"))
    if len(banks) != 48:
        raise ValueError("Missing premise banks")
    for bank in banks:
        data = bank.read_bytes()
        offsets = struct.unpack_from("<185I", data)
        if offsets[0] != 0 or offsets[-1] + 740 != len(data) or any(
                end <= start for start, end in zip(offsets, offsets[1:])):
            raise ValueError(f"Invalid bank length in {bank.name}")
        clips = [data[740+a:740+b] for a, b in zip(offsets, offsets[1:])]
        if any(not clip.startswith(b"OggS") for clip in clips):
            raise ValueError(f"Invalid recording in {bank.name}")
        for i in range(0, len(clips), 4):
            path = f"speech/fast/{bank.stem}/{i//4}.bin"
            yield path, "\n".join(map(b64, clips[i:i+4]))
    digits = source("speech/small-digits.json")
    choices = json.loads(digits)
    if set(choices) != set("123456789") or not all(
            base64.b64decode(value, validate=True) for value in choices.values()):
        raise ValueError("Expected all nine spoken digits")
    yield "speech/small-digits.json", digits
    for voice in ["heart", "emma"]:
        path = f"audio/palace-{voice}.mp3"
        data = (root / path).read_bytes()
        if not data:
            raise ValueError(f"Empty guide in {path}")
        yield path, b64(data)


def number_game():
    # Supply the same independent document to the offline iframe without
    # requiring file:// access to neighbours or an internet connection.
    page = source("sentience.html")
    for name in ("portable-opus.js", "live-media.js"):
        script = source(name)
        if "</script" in script.lower():
            raise ValueError(f"Check inline script {name}")
        page = replace_once(page, rf'<script src="{re.escape(name)}[^"]*"></script>',
                            "<script>" + script + "</script>")
    numbers = source("speech/sentience-numbers.js")
    if "__numberSpeechData" not in numbers or "</script" in numbers.lower():
        raise ValueError("Missing or invalid number speech")
    page = replace_once(page, r'<script src="speech/sentience-numbers\.js[^"]*"></script>',
                        "<script>" + numbers + "</script>")
    for lane in ("left", "centre", "right"):
        script = source("speech/trio-" + lane + ".js")
        if "__numberSpeechData" not in script or "</script" in script.lower():
            raise ValueError("Missing or invalid headphone voice " + lane)
        page = replace_once(page, rf'<script src="speech/trio-{lane}\.js[^"]*"></script>',
                            "<script>" + script + "</script>")
    if re.search(r'<(?:script|img|audio|link)\b[^>]*\s(?:src|href)=', page, re.I) or "fetch(" in page:
        raise ValueError("Sentience still requests an external asset")
    if "__numberTrainer" not in page or "sentience:ready" not in page:
        raise ValueError("Sentience number trainer missing")
    # Prevent embedded end tags from escaping the outer script element.
    data = json.dumps(page, ensure_ascii=False).replace("<", r"\u003c")
    return '<script type="application/json" id="sentience-source">' + data + '</script>'


def offline_html():
    html = source("cross-domain.html")
    html = replace_once(html, r' data-page="sentience\.html[^"]*"', '')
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
    credits = re.split(r'</(?:html|body)>', source("speech/credits.html").split("</h1>", 1)[1], 1)[0]
    html = replace_once(html, r'<a href="speech/credits.html[^"]*"[^>]*>Voice credits ↗</a></p>',
                        '</p><details><summary>Voice credits</summary>' + credits + '</details>')
    # The online cast may load asynchronously so the default game starts
    # straight away. Offline, load it synchronously before the audio engine.
    tags = r'[ \t]*<script\b[^>]*\ssrc="([^"?]+)[^"]*"[^>]*>\s*</script>\n?'
    scripts = re.findall(tags, html)
    if scripts.count('speech/cast.js') != 1:
        raise ValueError("Expected one headphone cast")
    scripts.remove('speech/cast.js')
    if scripts != ['relations.js', 'speech/samples.js', 'portable-opus.js', 'live-media.js',
                   'speech.js', 'pentagon.js', 'sphere.js', 'speech/sphere.js', 'davinci.js', 'cross-domain.js']:
        raise ValueError("Check the game script list")
    scripts.insert(scripts.index('speech.js'), 'speech/cast.js')
    html = re.sub(tags, '', html)
    if re.search(r'<script\s+[^>]*src=|<link[^>]*rel="stylesheet"|<img[^>]*src="(?!data:)', html):
        raise ValueError("Offline page still requests an external asset")
    parts = [html.split('</body>', 1)[0], number_game()]
    for path, data in recordings():
        if '<' in data:
            raise ValueError(f"Unsafe data in {path}")
        parts.append(f'<script type="application/octet-stream" id="{path}">{data}</script>')
    for script in scripts:
        # Samples are already present in the complete premise library.
        if script == 'speech/samples.js':
            continue
        js = source(script)
        if script == 'speech/cast.js':
            check_cast(js)
        if script == 'speech.js':
            if 'speech/fast/' not in js:
                raise ValueError("Check the single-voice pack format")
            js = replace_once(js, r'  function readFile\(path,.*?\n  \}', """  async function readFile(path){
    const data=document.getElementById(path);
    if(!data)throw Error('Missing offline recording');
    return path.endsWith('.mp3')?unpack(data.textContent):new TextEncoder().encode(data.textContent).buffer;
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
