import unittest
from probe import create_probe, render_demo


class ProbeTests(unittest.TestCase):
    def test_rgba(self):
        p = create_probe()
        self.assertEqual(p.mode, "RGBA")
        self.assertEqual(p.size, (400, 280))
        self.assertEqual(p.getpixel((0, 0))[3], 0)
        self.assertEqual(p.getpixel((50, 200))[3], 128)

    def test_native_detail(self):
        f = render_demo(4)
        self.assertEqual(f.size, (2560, 1920))
        # Alternating single-pixel stripes at their native output resolution.
        self.assertNotEqual(f.getpixel((128+24, 128+40)), f.getpixel((128+25, 128+40)))
        self.assertEqual(f.getpixel((128+24, 128+40)), f.getpixel((128+26, 128+40)))

    def test_logical_placement(self):
        for scale in (2, 4):
            image = render_demo(scale)
            self.assertEqual(image.size, (640*scale, 480*scale))
            self.assertEqual(image.getpixel((0, 0)), (80, 95, 110, 255))


if __name__ == "__main__":
    unittest.main()
