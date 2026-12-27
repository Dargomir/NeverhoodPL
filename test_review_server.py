"""Offline contract tests. No API credentials, model requests or network sockets needed."""
import io
import json
import unittest
import urllib.error
from unittest.mock import patch
import review_server as s


class Response(io.BytesIO):
    def __init__(self, value):
        super().__init__(json.dumps(value).encode())


class ProviderTests(unittest.TestCase):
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


if __name__ == '__main__':unittest.main()

