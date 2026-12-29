import csv, json, tempfile, unittest
from pathlib import Path
from unittest.mock import patch, Mock
import scan_audio as s

class TestScan(unittest.TestCase):
    def test_large_second_pass_preserves_existing(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);audio=root/'extracted'/'audio_candidates';audio.mkdir(parents=True)
            model=root/'model.bin';model.write_bytes(b'test')
            rows=[dict(id=ident,file=f'audio_candidates/{ident}.wav',duration_seconds='2',category='sfx_or_voice',status='do_odsluchania',english='') for ident in ('effect','voice','known')]
            for row in rows:(root/'extracted'/row['file']).write_bytes(b'dummy')
            with (root/'extracted'/'audio_review.csv').open('w',encoding='utf-8',newline='') as out:
                w=csv.DictWriter(out,fieldnames=rows[0],delimiter=';');w.writeheader();w.writerows(rows)
            old={'effect':{'vad_status':'no_speech','whisper_status':'not_run'},'voice':{'vad_status':'uncertain','whisper_status':'no_text'},'known':{'vad_status':'speech','whisper_status':'recognized','english':'Original'}}
            s.write_results(root,old)
            with patch.object(s,'transcribe',side_effect=['Hello!', 'Alternate', '[noise]']) as transcribe:
                edits=s.scan_large(root,'fake',model)
                self.assertEqual(transcribe.call_count,1)
                self.assertEqual(edits['voice']['english'],'Hello!')
                self.assertEqual(edits['voice']['whisper_large_candidate'],'Hello!')
                self.assertEqual(edits['known'],old['known'])
                self.assertEqual(edits['effect'],old['effect'])
                s.scan_large(root,'fake',model)
                self.assertEqual(transcribe.call_count,1)
                edits=s.scan_large(root,'fake',model,all_audio=True)
                self.assertEqual(transcribe.call_count,3)
                self.assertEqual(edits['known']['english'],'Original')
                self.assertEqual(json.loads((root/'extracted'/'whisper_results.before-large-v3.json').read_text())['edits'],old)
    def test_vad_triage(self):
        self.assertEqual(s.vad_fields([.02,.03],2)['vad_status'],'no_speech')
        self.assertEqual(s.vad_fields([.01],.1)['vad_status'],'uncertain')
        self.assertEqual(s.vad_fields([.31,.1],2)['vad_status'],'uncertain')
        self.assertEqual(s.vad_fields([.62,.65],2)['vad_status'],'speech')
        self.assertEqual(s.vad_fields([.9],2)['vad_status'],'speech')

    def test_vad_then_whisper(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); audio=root/'extracted'/'audio_candidates';audio.mkdir(parents=True)
            model=root/'model.bin';model.write_bytes(b'test')
            rows=[dict(id=ident,file=f'audio_candidates/{ident}.wav',duration_seconds='2',category='sfx_or_voice',status='do_odsluchania',english='') for ident in ('effect','voice','uncertain')]
            for row in rows:(root/'extracted'/row['file']).write_bytes(b'dummy')
            with (root/'extracted'/'audio_review.csv').open('w',encoding='utf-8',newline='') as out:
                w=csv.DictWriter(out,fieldnames=rows[0],delimiter=';');w.writeheader();w.writerows(rows)
            vad=Mock();vad.detect.side_effect=lambda ff,path,duration:s.vad_fields({'effect':[.01], 'voice':[.9], 'uncertain':[.3]}[path.stem],duration)
            with patch.object(s,'transcribe',side_effect=['Hello!', '[noise]']) as transcribe:
                edits=s.scan(root,'fake',None,vad=vad,vad_only=True)
                self.assertEqual(transcribe.call_count,0)
                self.assertEqual(edits['effect']['status'],'brak_rozpoznanej_mowy')
                self.assertEqual(edits['voice']['status'],'niejasne')
                self.assertEqual(edits['voice']['vad_status'],'speech')
                self.assertEqual(edits['uncertain']['vad_status'],'uncertain')
                edits=s.scan(root,'fake',model,vad=vad)
                self.assertEqual(transcribe.call_count,2)
                self.assertEqual(edits['voice']['english'],'Hello!')
                self.assertEqual(edits['uncertain']['status'],'niejasne')
                self.assertEqual(edits['effect']['whisper_status'],'not_run')
                s.scan(root,'fake',model,vad=vad)
                self.assertEqual(transcribe.call_count,2)

    def test_onnx_input_and_reset(self):
        import numpy as np
        vad=s.SileroVad.__new__(s.SileroVad);vad.np=np;vad.session=Mock()
        calls=[]
        def inference(outputs,inputs):
            calls.append(inputs)
            return np.array([[.7]],dtype=np.float32),inputs['state']+1
        vad.session.run.side_effect=inference
        list(vad.probabilities(np.ones(600,dtype=np.float32)))
        list(vad.probabilities(np.ones(512,dtype=np.float32)))
        self.assertEqual(calls[0]['input'].shape,(1,576))
        self.assertEqual(calls[0]['sr'].item(),16000)
        self.assertTrue(np.all(calls[1]['state']==1))
        self.assertTrue(np.all(calls[1]['input'][0,:64]==1))
        self.assertTrue(np.all(calls[2]['state']==0))
        self.assertTrue(np.all(calls[2]['input'][0,:64]==0))
    def test_classification(self):
        self.assertEqual(s.classify("[music] (noise) ♪", "sfx_or_voice")["status"], "brak_rozpoznanej_mowy")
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
