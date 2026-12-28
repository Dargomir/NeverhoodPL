"""Offline contract tests. No API credentials, model requests or network sockets needed."""
import io
import json
import struct
import tempfile
import unittest
import urllib.error
import zlib
from pathlib import Path
from unittest.mock import patch
import review_server as s


class Response(io.BytesIO):
    def __init__(self, value):
        super().__init__(json.dumps(value).encode())


class ProviderTests(unittest.TestCase):
    def test_external_panorama_is_scaled_and_listed(self):
        from PIL import Image
        raw=io.BytesIO()
        Image.new("RGB",(1024,576),(123,45,67)).save(raw,"PNG")
        with tempfile.TemporaryDirectory() as tmp, patch.object(s,"upscale_esrgan") as upscale:
            root=Path(tmp)
            upscale.return_value=Image.new("RGB",(3840,2160),(123,45,67))
            result=s.save_external_panorama(root,"sample",raw.getvalue(),Path("fake.exe"),"vertex")
            self.assertEqual((result["width"],result["height"]),(3840,2160))
            self.assertIn("_vertex_",result["file"])
            self.assertEqual(s.list_graphic_layouts(root,"sample"),[result["file"]])
            upscale.assert_called_once()

    def test_vertex_check_post_without_service_account_json(self):
        from unittest.mock import Mock
        handler=object.__new__(s.ReviewHandler)
        handler.path="/api/vertex-check"
        handler.headers={}
        handler._local_origin=Mock(return_value=True)
        handler._json=Mock()
        with patch.object(s,"vertex_access_token",return_value="fake-token"):
            handler.do_POST()
        self.assertEqual(handler._json.call_args.args[0],200)
        self.assertTrue(handler._json.call_args.args[1]["ok"])

    def test_vertex_gemini_request_and_center(self):
        import base64
        from PIL import Image
        original=io.BytesIO()
        Image.new("RGB",(640,480),(20,40,60)).save(original,"PNG")
        generated=io.BytesIO()
        Image.new("RGB",(1024,576),(180,160,140)).save(generated,"JPEG")
        reply={"candidates":[{"content":{"parts":[{"inlineData":{"mimeType":"image/jpeg","data":base64.b64encode(generated.getvalue()).decode()}}]}}]}
        with patch.object(s,"external_upscaler",return_value=Path("fake.exe")),patch.object(s,"vertex_access_token",return_value="fake"),patch.object(s,"vertex_request",return_value=reply) as request,patch.object(s,"save_external_panorama",return_value={"file":"fake"}) as save:
            s.generate_vertex_outpaint(Path("."),"synthetic",original.getvalue(),"Extend texture","test-project","europe-west4")
            url,token,payload=request.call_args.args
            self.assertEqual(url,"https://aiplatform.eu.rep.googleapis.com/v1/projects/test-project/locations/eu/publishers/google/models/gemini-3.1-flash-image:generateContent")
            self.assertEqual(payload["generationConfig"]["imageConfig"]["aspectRatio"],"16:9")
            self.assertEqual(len(payload["contents"][0]["parts"]),3)
            with Image.open(io.BytesIO(save.call_args.args[2])) as result:
                self.assertEqual(result.getpixel((512,288)),(20,40,60))
                self.assertEqual(result.size,(1024,576))

    def test_vertex_count_tokens_checks_selected_model(self):
        with patch.object(s,"vertex_access_token",return_value="fake"),patch.object(s,"vertex_request",return_value={"totalTokens":3}) as request:
            self.assertTrue(s.check_vertex_adc("test-project","eu")["ok"])
            self.assertTrue(request.call_args.args[0].endswith("gemini-3.1-flash-image:countTokens"))

    def test_exclusive_socket(self):
        from unittest.mock import Mock
        server=object.__new__(s.ExclusiveReviewServer)
        server.socket=Mock()
        self.assertFalse(server.allow_reuse_address)
        self.assertFalse(server.allow_reuse_port)
        with patch.object(s.ThreadingHTTPServer,'server_bind') as bind:
            server.server_bind()
            bind.assert_called_once()
            if hasattr(s.socket,'SO_EXCLUSIVEADDRUSE'):
                server.socket.setsockopt.assert_called_once_with(s.socket.SOL_SOCKET,s.socket.SO_EXCLUSIVEADDRUSE,1)
    def test_7z_listing(self):
        archive = Path(r"F:\tools\portable.7z")
        s.validate_7z_listing(f"Path = {archive}\nType = 7z\n----------\nPath = ComfyUI_windows_portable/python_embeded/python.exe\nModified = 2026-01-01 10:00:00\n", archive)
        for member in ("../escape", "C:/escape", "/escape"):
            with self.assertRaises(RuntimeError):
                s.validate_7z_listing(f"Path = {member}\n", archive)

    def setUp(self):
        self.key = 'TEST_KEY_NOT_REAL'
        self.config = dict(provider='custom', apiType='openai', baseUrl='https://example.invalid/v1', model='test-model', apiKey=self.key)
        self.source = 'Example text with {name}.'

    def verify(self, style, value, endpoint, auth):
        self.config['apiType'] = style
        with patch.object(s.urllib.request, 'build_opener') as build:
            build.return_value.open.return_value = Response(value)
            result = s.call_provider(self.config, self.source)
            request = build.return_value.open.call_args.args[0]
            self.assertTrue(request.full_url.endswith(endpoint))
            headers = dict((k.lower(), v) for k,v in request.header_items())
            self.assertEqual(headers[auth], ('Bearer ' if auth == 'authorization' else '') + self.key)
            body = json.loads(request.data)
            self.assertIn(self.source, json.dumps(body))
            self.assertNotIn(self.key, json.dumps(body))
            self.assertEqual(result['translation'], 'Polska propozycja.')
            self.assertNotIn(self.key, json.dumps(result))

    def test_openai(self):
        self.verify('openai', {'model':'test','choices':[{'message':{'content':'Polska propozycja.'},'finish_reason':'stop'}]}, '/chat/completions','authorization')

    def test_anthropic(self):
        self.verify('anthropic', {'model':'test','content':[{'type':'text','text':'Polska propozycja.'}]}, '/messages','x-api-key')

    def test_gemini(self):
        self.verify('gemini', {'modelVersion':'test','candidates':[{'content':{'parts':[{'text':'Polska propozycja.'}]},'finishReason':'STOP'}]}, '/models/test-model:generateContent','x-goog-api-key')

    def test_bad_key_is_sanitized(self):
        with patch.object(s.urllib.request, 'build_opener') as build:
            build.return_value.open.side_effect=urllib.error.HTTPError('https://example.invalid',401,self.key,None,io.BytesIO(self.key.encode()))
            with self.assertRaisesRegex(s.ApiError,'401') as err: s.call_provider(self.config,self.source)
            self.assertNotIn(self.key,str(err.exception))

    def test_empty_source_no_network(self):
        with patch.object(s.urllib.request,'build_opener') as build:
            with self.assertRaises(s.ApiError):s.call_provider(self.config,' ')
            build.assert_not_called()

    def test_endpoint_rules(self):
        for url in ['http://example.invalid','https://user:pass@example.invalid','https://example.invalid/?token=test']:
            with self.subTest(url=url),self.assertRaises(s.ApiError):s.clean_base_url(url)
        self.assertEqual(s.clean_base_url('http://127.0.0.1:11434/v1/'),'http://127.0.0.1:11434/v1')
        self.assertEqual(s.endpoint('https://example.invalid/v1/chat/completions','/chat/completions'),'https://example.invalid/v1/chat/completions')

    def test_redirect_rejected(self):
        with self.assertRaises(s.ApiError):s.NoRedirect().redirect_request(None,None,302,'',{},'https://example.invalid/other')

    def test_truncated_result_rejected(self):
        with patch.object(s.urllib.request, 'build_opener') as build:
            build.return_value.open.return_value=Response({'choices':[{'finish_reason':'length','message':{'content':'partial'}}]})
            with self.assertRaises(s.ApiError):s.call_provider(self.config,self.source)

    def test_local_origin(self):
        handler=object.__new__(s.ReviewHandler);handler.server=type('Server',(),{'server_port':8765})()
        handler.headers={'Host':'127.0.0.1:8765','Origin':'http://127.0.0.1:8765'};self.assertTrue(handler._local_origin())
        handler.headers['Origin']='http://evil.example';self.assertFalse(handler._local_origin())
        handler.headers={'Host':'evil.example','Origin':'http://127.0.0.1:8765'};self.assertFalse(handler._local_origin())

    def test_graphic_layout_drafts(self):
        def chunk(name, data):
            return struct.pack('>I',len(data))+name+data+struct.pack('>I',zlib.crc32(name+data))
        def png(w,h):
            return (b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+
                    chunk(b'IDAT',zlib.compress((b'\0'+b'\0'*(w*3))*h))+chunk(b'IEND',b''))
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            raw=png(9,18)
            first=s.save_graphic_layout(root,'TEST_1','element',raw)
            second=s.save_graphic_layout(root,'TEST_1','element',raw)
            self.assertNotEqual(first['file'],second['file'])
            self.assertEqual((root/first['file']).read_bytes(),raw)
            self.assertEqual((first['width'],first['height']),(9,18))
            with self.assertRaises(s.ApiError):s.save_graphic_layout(root,'../test','element',raw)
            with self.assertRaises(s.ApiError):s.save_graphic_layout(root,'TEST_1','wide',raw)
            self.assertEqual(s.save_graphic_layout(root,'TEST_1','wide',png(3840,2160))['width'],3840)

    def test_outpaint_workflow_geometry(self):
        from PIL import Image
        image=Image.new('RGB',(768,576))
        for x in range(768):
            image.paste((x%256,80,40),(x,0,x+1,576))
        canvas=s.prepare_outpaint_canvas(image)
        self.assertEqual(canvas.size,(1024,576))
        self.assertEqual(canvas.getpixel((512,288)),(*image.getpixel((384,288)),255))
        self.assertEqual(canvas.getpixel((0,288))[3],0)
        self.assertEqual(canvas.getpixel((127,288))[:3],image.getpixel((0,288)))
        graph=s.outpaint_workflow('example.png',768,576,'natural extension',7)
        self.assertIn('natural extension',graph['4']['inputs']['text'])
        self.assertIn('surface texture',graph['4']['inputs']['text'])
        self.assertEqual(graph['6']['class_type'],'InpaintModelConditioning')
        self.assertEqual(graph['6']['inputs']['mask'],['2',1])
        self.assertEqual(graph['7']['inputs']['latent_image'],['6',2])

    def test_ai_element_mocked_runner(self):
        from PIL import Image
        def fake_run(args, **kwargs):
            with Image.open(args[2]) as image:
                image.resize((image.width*4,image.height*4)).save(args[4])
            return type('Result',(),{'returncode':0})()
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)/'extracted'; root.mkdir()
            exe=root.parent/'tools'/'Real-ESRGAN'/'realesrgan-ncnn-vulkan.exe'; exe.parent.mkdir(parents=True); exe.touch()
            buf=io.BytesIO(); Image.new('RGBA',(8,4),(10,20,30,120)).save(buf,'PNG')
            with patch.object(s.subprocess,'run',side_effect=fake_run):
                result=s.generate_graphic(root,'TEST','element',buf.getvalue(),'')
            self.assertIn('_ai_',result['file'])
            with Image.open(root/result['file']) as image:
                self.assertEqual(image.size,(36,18)); self.assertEqual(image.getpixel((0,0))[3],120)

    def test_two_stage_panorama(self):
        from PIL import Image
        source=Image.new('RGB',(640,480),(50,100,150))
        calls=[]
        def fake_inpaint(canvas,prompt,*,refine=False):
            calls.append(('inpaint',canvas.size,refine))
            self.assertEqual(canvas.getpixel((0,canvas.height//2))[3],0)
            self.assertEqual(canvas.getpixel((canvas.width//2,canvas.height//2))[3],255)
            self.assertEqual(canvas.getpixel((canvas.width//2,canvas.height//2))[:3],(50,100,150))
            return Image.new('RGB',canvas.size,(200,30,40) if refine else (100,30,40))
        def fake_upscale(exe,image,size,rgba=False):
            calls.append(('upscale',size))
            return image.convert('RGBA' if rgba else 'RGB').resize(size,Image.Resampling.NEAREST)
        stages=[]
        with patch.object(s,'run_inpaint',side_effect=fake_inpaint),patch.object(s,'upscale_esrgan',side_effect=fake_upscale):
            result=s.generate_detail_panorama(source,Path('mock'), 'test', stages.append)
        self.assertEqual(calls, [('inpaint',(1024,576),False),('upscale',(2880,2160)),
                                ('upscale',(1536,864)),('inpaint',(1536,864),True),('upscale',(3840,2160))])
        self.assertEqual(len(stages),4)
        self.assertEqual(result.size,(3840,2160))
        self.assertEqual(result.getpixel((1920,1080)),(50,100,150))
        self.assertEqual(result.getpixel((0,1080)),(200,30,40))
        self.assertEqual(result.getpixel((3839,1080)),(200,30,40))
        graph=s.outpaint_workflow('example.png',1536,864,'test',7,refine=True)
        self.assertLess(graph['7']['inputs']['denoise'],0.5)
        self.assertIn('Preserve the established structure',graph['4']['inputs']['text'])
        self.assertEqual(s.fit_box((640,480),(3840,2160)),(480,0,3360,2160))
        with tempfile.TemporaryDirectory() as directory:
            data=io.BytesIO(); result.save(data,'PNG')
            saved=s.save_graphic_layout(Path(directory),'TEST','wide',data.getvalue(),ai=True,detail=True)
            self.assertIn('_wide_ai_detail_',saved['file'])

    def test_two_stage_already_wide(self):
        from PIL import Image
        with patch.object(s,'run_inpaint') as inpaint, patch.object(s,'upscale_esrgan',return_value='upscaled') as upscale:
            self.assertEqual(s.generate_detail_panorama(Image.new('RGB',(640,360)),Path('mock'),'test',lambda _:None),'upscaled')
            inpaint.assert_not_called()
            upscale.assert_called_once()

    def test_discard_only_selected_version(self):
        from PIL import Image
        data=io.BytesIO(); Image.new('RGB',(8,4)).save(data,'PNG')
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)/'extracted';root.mkdir()
            first=s.save_graphic_layout(root,'TEST_1','element',data.getvalue(),ai=True)
            second=s.save_graphic_layout(root,'TEST_1','element',data.getvalue())
            other=s.save_graphic_layout(root,'TEST_10','element',data.getvalue(),ai=True)
            for ident,path in [('TEST_1',other['file']),('TEST_1','../'+first['file']),('TEST_1','graphics_preview/TEST_1.png')]:
                with self.assertRaises(s.ApiError):s.discard_graphic_layout(root,ident,path)
            s.discard_graphic_layout(root,'TEST_1',first['file'])
            self.assertFalse((root/first['file']).exists())
            self.assertTrue((root/second['file']).exists())
            self.assertTrue((root/other['file']).exists())
            trash=list((root.parent/'graphics_4k_trash').glob('*.png'))
            self.assertEqual(len(trash),1)
            self.assertEqual(trash[0].read_bytes(),data.getvalue())

    def test_discard_windows_file_lock(self):
        from PIL import Image
        data=io.BytesIO();Image.new('RGB',(16,8)).save(data,'PNG')
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)/'extracted';root.mkdir()
            first=s.save_graphic_layout(root,'TEST','wide',self._wide_png(),ai=True,texture=True)
            second=s.save_graphic_layout(root,'TEST','element',data.getvalue())
            with patch.object(Path,'rename',side_effect=PermissionError('locked')):
                result=s.discard_graphic_layout(root,'TEST',first['file'])
            self.assertFalse(result['moved'])
            self.assertEqual(result['files'],[second['file']])
            self.assertTrue((root/first['file']).exists())
            self.assertEqual(s.list_graphic_layouts(root,'TEST'),[second['file']])
            self.assertTrue(s.discard_graphic_layout(root,'TEST',first['file'])['ok'])

    @staticmethod
    def _wide_png():
        from PIL import Image
        buf=io.BytesIO();Image.new('RGB',(3840,2160),(10,20,30)).save(buf,'PNG')
        return buf.getvalue()

    def test_texture_panorama_no_comfy_and_preserved_center(self):
        from PIL import Image,ImageDraw
        source=Image.new('RGB',(160,120),(186,145,112))
        ImageDraw.Draw(source).rectangle((31,24,128,95),fill=(0,0,0))
        for x in range(0,160,6):
            ImageDraw.Draw(source).point((x,8),fill=(197,155,122))
        canvas=s.texture_canvas(source,(214,120),seed=7)
        self.assertEqual(canvas.crop((27,0,187,120)).tobytes(),source.tobytes())
        self.assertGreater(min(canvas.crop((0,0,27,120)).convert('L').getdata()),100)
        self.assertGreater(min(canvas.crop((187,0,214,120)).convert('L').getdata()),100)
        def fake_upscale(exe,image,size,rgba=False):
            return image.convert('RGB').resize(size,Image.Resampling.NEAREST)
        with patch.object(s,'run_inpaint') as inpaint,patch.object(s,'upscale_esrgan',side_effect=fake_upscale):
            result=s.generate_texture_panorama(source,Path('mock'),lambda _:None)
        inpaint.assert_not_called()
        self.assertEqual(result.size,(3840,2160))
        self.assertEqual(result.crop((576,0,3264,2160)).tobytes(),source.resize((2880,2160),Image.Resampling.NEAREST).crop((96,0,2784,2160)).tobytes())


    def test_smooth_seam_and_video_metadata(self):
        from PIL import Image
        bg=Image.new("RGB",(400,200),(0,0,0))
        result=s.blend_panorama_seam(bg,Image.new("RGB",(200,200),(200,200,200)),(100,0,300,200),32)
        self.assertEqual(result.getpixel((100,100)),(0,0,0))
        self.assertTrue(0<result.getpixel((116,100))[0]<200)
        self.assertEqual(result.getpixel((150,100)),(200,200,200))
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);(root/"video_source").mkdir()
            (root/"video_source"/"C_TEST.smk").write_bytes(struct.pack("<4sIIIiI",b"SMK2",640,480,100,100,0))
            item=s.video_index(root)["items"][0]
            self.assertEqual((item["prefix"],item["duration_seconds"],item["fps"]),("C",10,10))
            with self.assertRaises(s.ApiError):s.video_source(root,"../C_TEST.smk")
        graph,box,size=s.video_filter(640,480,1080,1)
        self.assertEqual((box,size),((240,0,1680,1080),(1920,1080)))
        self.assertIn("fillborders",graph)
        self.assertIn("alphamerge",graph)


if __name__ == '__main__':unittest.main()
