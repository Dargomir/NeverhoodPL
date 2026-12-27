import struct
import unittest

from extract_graphics import decode_bitmap


class GraphicsTests(unittest.TestCase):
    def test_paletted_bitmap(self):
        palette = bytearray(1024)
        palette[4:7] = bytes((255, 0, 0))
        data = struct.pack('<HHH', 0x1A, 2, 1) + bytes(palette) + bytes((1, 0))
        image, info = decode_bitmap(data)
        self.assertEqual(image.size, (2, 1))
        self.assertEqual(image.getpixel((0, 0)), (255, 0, 0))
        self.assertEqual(info['format'], 'paletted')

    def test_rgb332_bitmap(self):
        data = struct.pack('<HHH', 0x12, 1, 1) + bytes((0xE0,))
        image, info = decode_bitmap(data)
        self.assertEqual(image.size, (1, 1))
        self.assertEqual(image.getpixel((0, 0)), (255, 0, 0))
        self.assertIn('rgb332', info['format'])


if __name__ == '__main__':
    unittest.main()

