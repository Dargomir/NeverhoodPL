import csv, json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import scan_audio as s

class TestScan(unittest.TestCase):
    def test_classification(self):
        self.assertEqual(s.classify("[music] (noise) ", "sfx_or_voice")["status"], "brak_rozpoznanej_mowy")
        self.assertEqual(s.classify("Hello!", "sfx_or_voice")["english"], "Hello!")
        self.assertEqual(s.classify("Where are we?", "cutscene")["status"], "mowa_mieszana")
        self.assertEqual(s.classify("Thank you for watching.", "sfx_or_voice")["whisper_status"], "uncertain")
    def test_batch_short_resume_and_preserve(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); audio=root/"extracted"/"audio_candidates"; audio.mkdir(parents=True)
            model=root/"model.bin";model.write_bytes(b"test")
            rows=[
                dict(id="short",file="audio_candidates/short.wav",duration_seconds=".1",category="sfx_or_voice",status="do_odsluchania",english=""),
                dict(id="effect",file="audio_candidates/effect.wav",duration_seconds=".2",category="sfx_or_voice",status="do_odsluchania",english=""),
                dict(id="manual",file="audio_candidates/manual.wav",duration_seconds="5",category="sfx_or_voice",status="dialog",english="Manual")]
            for row in rows:
                (root/"extracted"/row["file"]).write_bytes(b"dummy")
            with (root/"extracted"/"audio_review.csv").open("w",encoding="utf-8",newline="") as out:
                w=csv.DictWriter(out,fieldnames=rows[0],delimiter=";");w.writeheader();w.writerows(rows)
            with patch.object(s,"transcribe",side_effect=["Hi!", "[music]"]) as mock:
                edits=s.scan(root,"fake",model)
                self.assertEqual(mock.call_count,2)
                self.assertEqual(edits["short"]["english"],"Hi!")
                self.assertEqual(edits["effect"]["whisper_status"],"no_text")
                self.assertNotIn("manual",edits)
                self.assertEqual(json.loads((root/"extracted"/"whisper_results.json").read_text())["edits"],edits)
                s.scan(root,"fake",model)
                self.assertEqual(mock.call_count,2)
if __name__=="__main__":
    unittest.main()

