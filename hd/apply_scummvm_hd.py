"""Opt-in HD presentation experiment for an upstream ScummVM checkout.

Does not read or modify game resources. Only modifies three source code files
inside an explicitly supplied checkout of the pinned upstream revision.
"""
import argparse
from pathlib import Path
import subprocess

REVISION = "385dc72fe302b4b09b967ab4fd9cb47e5c4ae647"


def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected exactly one source anchor: {old[:90]!r}")
    return text.replace(old, new, 1)


def rewrite(root: Path):
    engine = root / "engines/neverhood"
    files = {name: (engine / name).read_text(encoding="utf-8")
             for name in ("neverhood.h", "neverhood.cpp", "screen.h", "screen.cpp")}
    h = once(files["neverhood.h"], "\tint16 _mouseX, _mouseY;",
             "\tint16 _mouseX, _mouseY;\n\tint _hdScale = 1;")
    n = once(files["neverhood.cpp"], "\tinitGraphics(640, 480);", """\t// Experimental presentation resolution; all engine coordinates remain 640x480.
\tif (ConfMan.hasKey("neverhood_hd_scale")) {
\t\tconst int s = ConfMan.getInt("neverhood_hd_scale");
\t\tif (s == 2 || s == 4) _hdScale = s;
\t}
\tif (_hdScale == 1) {
\t\tinitGraphics(640, 480);
\t} else {
\t\tconst Graphics::PixelFormat rgba = Graphics::PixelFormat::createFormatRGBA32();
\t\tinitGraphics(640 * _hdScale, 480 * _hdScale, &rgba);
\t\tif (_system->getScreenFormat().bytesPerPixel != 4)
\t\t\terror("Neverhood HD test requires a 32-bit graphics mode");
\t}""")
    for coordinate in ("x", "y"):
        n = once(n, f"_mouse{coordinate.upper()} = event.mouse.{coordinate};",
                 f"_mouse{coordinate.upper()} = event.mouse.{coordinate} / _hdScale;")
    for verb in ("Move", "Down", "Up"):
        n = once(n, f"handleMouse{verb}(event.mouse.x, event.mouse.y)",
                 f"handleMouse{verb}(event.mouse.x / _hdScale, event.mouse.y / _hdScale)")
    sh = once(files["screen.h"], "\tGraphics::Surface *_backScreen;",
              """\tGraphics::Surface *_backScreen;
\tbyte _hdPalette[768] = {};
\tGraphics::Surface *_hdTest = nullptr;
\tvoid presentHD();""")
    s = once(files["screen.cpp"], '#include "graphics/paletteman.h"',
             """#include "graphics/paletteman.h"
#include "common/file.h"
#include "common/config-manager.h"
#include "common/fs.h"
#include "image/png.h"
#include "common/textconsole.h" """)
    s = once(s, "\t_microTiles = new MicroTileArray(640, 480);",
             """\t_microTiles = new MicroTileArray(640, 480);
\tif (_vm->_hdScale > 1) {
#ifdef USE_PNG
\t\tCommon::File file;
\t\tconst Common::FSNode node(ConfMan.getPath("path").appendComponent("neverhood-hd-test.png"));
\t\tif (file.open(node)) {
\t\t\tImage::PNGDecoder png;
\t\t\tif (png.loadStream(file) && png.getSurface() &&
\t\t\t    png.getSurface()->w == 400 && png.getSurface()->h == 280 &&
\t\t\t    png.getSurface()->format.bytesPerPixel == 4)
\t\t\t\t_hdTest = png.getSurface()->convertTo(Graphics::PixelFormat::createFormatRGBA32());
\t\t\telse
\t\t\t\twarning("HD probe must be a 400x280 RGBA PNG");
\t\t}
#else
\t\twarning("HD probe requires a ScummVM build with PNG support");
#endif
\t}""")
    s = once(s, "\t_backScreen->free();", """\tif (_hdTest) {
\t\t_hdTest->free();
\t\tdelete _hdTest;
\t}
\t_backScreen->free();""")
    s = once(s, "\t\t_vm->_system->copyRectToScreen((const byte*)_backScreen->getPixels(), _backScreen->pitch, 0, 0, 640, 480);",
             """\t\tif (_vm->_hdScale > 1)
\t\t\tpresentHD();
\t\telse
\t\t\t_vm->_system->copyRectToScreen((const byte*)_backScreen->getPixels(), _backScreen->pitch, 0, 0, 640, 480);""")
    s = once(s, "\tfor (RectangleList::iterator ri = updateRects->begin(); ri != updateRects->end(); ++ri) {\n\t\tCommon::Rect &r = *ri;",
             """\tif (_vm->_hdScale > 1) {
\t\tpresentHD();
\t} else for (RectangleList::iterator ri = updateRects->begin(); ri != updateRects->end(); ++ri) {
\t\tCommon::Rect &r = *ri;""")
    s = once(s, "\t\t_vm->_system->getPaletteManager()->setPalette(tempPalette, 0, 256);",
             """\t\tif (_vm->_hdScale > 1)
\t\t\tmemcpy(_hdPalette, tempPalette, sizeof(_hdPalette));
\t\telse
\t\t\t_vm->_system->getPaletteManager()->setPalette(tempPalette, 0, 256);""")
    s = once(s, "uint32 Screen::getNextFrameTime() {", """// The low-resolution indexed scene remains untouched. Composite the RGBA
// probe *after* scaling and before presentation, so native detail is retained.
void Screen::presentHD() {
\tconst int scale = _vm->_hdScale;
\tconst Graphics::PixelFormat format = _vm->_system->getScreenFormat();
\tGraphics::Surface *rgba = _backScreen->convertTo(format, _hdPalette);
\tGraphics::Surface *frame = rgba->scale(640 * scale, 480 * scale, false);
\trgba->free();
\tdelete rgba;
\tif (_hdTest) {
\t\tconst int x0 = 32 * scale, y0 = 32 * scale;
\t\tGraphics::Surface *probe = _hdTest->scale(100 * scale, 70 * scale, false);
\t\tfor (int y = 0; y < probe->h; ++y) {
\t\t\tfor (int x = 0; x < probe->w; ++x) {
\t\t\t\tuint8 a, r, g, b, da, dr, dg, db;
\t\t\t\tprobe->format.colorToARGB(probe->getPixel(x, y), a, r, g, b);
\t\t\t\tif (!a) continue;
\t\t\t\tformat.colorToARGB(frame->getPixel(x0+x, y0+y), da, dr, dg, db);
\t\t\t\tframe->setPixel(x0+x, y0+y, format.ARGBToColor(255,
\t\t\t\t    (r*a+dr*(255-a)+127)/255, (g*a+dg*(255-a)+127)/255,
\t\t\t\t    (b*a+db*(255-a)+127)/255));
\t\t\t}
\t\t}
\t\tprobe->free();
\t\tdelete probe;
\t}
\t_vm->_system->copyRectToScreen((const byte*)frame->getPixels(), frame->pitch, 0, 0, frame->w, frame->h);
\tframe->free();
\tdelete frame;
}

uint32 Screen::getNextFrameTime() {""")
    result = {"neverhood.h": h, "neverhood.cpp": n, "screen.h": sh, "screen.cpp": s}
    return {engine / name: value for name, value in result.items()}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("checkout", type=Path)
    p.add_argument("--check", action="store_true", help="Validate without modifying files")
    args = p.parse_args()
    root = args.checkout.resolve(strict=True)
    head = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
    if head != REVISION:
        raise SystemExit(f"Wrong upstream revision: {head}; expected {REVISION}")
    changes = rewrite(root)
    if not args.check:
        dirty = subprocess.check_output(["git", "-C", str(root), "status", "--porcelain", "--",
                                         "engines/neverhood"], text=True)
        if dirty.strip():
            raise SystemExit("Neverhood source has local changes; aborting")
        for path, content in changes.items():
            path.write_text(content, encoding="utf-8")
    print(f"{'Validated' if args.check else 'Patched'} {len(changes)} files")


if __name__ == "__main__":
    main()
