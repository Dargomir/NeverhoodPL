"""Verify the exact release archive using both current and installed updaters."""
import importlib.util
import io
from pathlib import Path
import runpy
import sys
import tempfile
from unittest.mock import Mock, patch
import zipfile

from build_update import ROOT, FILES


def install(updater, destination, package, version):
    func = runpy.run_path(str(updater))["install_package"]
    func.__globals__["APP"] = destination
    func.__globals__["VERSION_FILE"] = destination / "VERSION"
    func(package, version)


def verify(updater, package, version):
    with tempfile.TemporaryDirectory(prefix="neverhood-release-check-") as temp:
        destination = Path(temp)
        (destination / "extracted").mkdir()
        (destination / "extracted" / "review_fix.js").write_text("stale script")
        (destination / "extracted" / "review.html").write_text("stale page")
        (destination / "extracted" / "review_data.js").write_text("keep user data")
        (destination / "VERSION").write_text("0.3.39")
        install(updater, destination, package, version)
        for path in FILES:
            assert (destination/path).read_bytes() == (ROOT/path).read_bytes(), path
        assert (destination/"extracted/review_data.js").read_text()=="keep user data"
        # Serve the installed code, not the development copy.
        spec=importlib.util.spec_from_file_location("installed_review_server",destination/"review_server.py")
        server_module=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(server_module)
        handler=object.__new__(server_module.ReviewHandler)
        handler.directory=str(destination/"extracted")
        handler.server=type("Server",(),{"server_port":8765})()
        handler.headers={"Host":"127.0.0.1:8765","Origin":"http://127.0.0.1:8765"}
        handler.send_response=Mock()
        handler.send_header=Mock()
        handler.end_headers=Mock()
        handler.command="GET"
        for path, expected in (("/review_fix.js?v="+version,(ROOT/"extracted/review_fix.js").read_bytes()),("/review.html",(ROOT/"extracted/review.html").read_bytes())):
            handler.path=path
            handler.wfile=io.BytesIO()
            handler.do_GET()
            assert handler.send_response.call_args.args[0]==200
            assert handler.wfile.getvalue()==expected
        handler.path="/api/vertex-check"
        handler._json=Mock()
        with patch.object(server_module,"vertex_access_token",return_value="fake-token"):
            handler.do_POST()
        assert handler._json.call_args.args[0]==200
        assert handler._json.call_args.args[1]["ok"] is True
        print("PASS install + static response bytes + ADC POST handler:",updater)


if __name__=="__main__":
    version=(ROOT/"VERSION").read_text().strip()
    package=ROOT/f"NeverhoodPL-{version}-update.zip"
    assert package.is_file()
    verify(ROOT/"update_neverhood.py",package,version)
    if len(sys.argv)>1:
        verify(Path(sys.argv[1]),package,version)
    # Ensure bad flattened packages do not advance version with the new updater.
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)
        bad=path/"bad.zip"
        with zipfile.ZipFile(bad,"w") as archive:
            archive.writestr("VERSION",version+"\n")
            archive.writestr("review_server.py","bad")
            archive.writestr("review_fix.js","wrong path")
        (path/"VERSION").write_text("0.3.39")
        try:
            install(ROOT/"update_neverhood.py",path,bad,version)
        except RuntimeError:
            assert (path/"VERSION").read_text()=="0.3.39"
        else:
            raise AssertionError("Flattened archive incorrectly accepted")
    print("PASS rejecting flattened archive")
