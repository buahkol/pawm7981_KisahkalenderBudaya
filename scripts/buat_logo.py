"""Logo Kisah & Kalender Budaya: buku terbuka putih (kisah) + matahari oranye (hari/kalender) di atas navy.
Digambar 4x lebih besar lalu diperkecil supaya tepinya halus. Menulis semua ikon dan gambar splash:

    python scripts/buat_logo.py assets              # tulis ulang aset
    python scripts/buat_logo.py assets --pratinjau  # sekalian pratinjau.png (jangan di-commit)
"""
import sys
from PIL import Image, ImageDraw

NAVY = (22, 42, 69, 255)
PUTIH = (255, 255, 255, 255)
OREN = (228, 112, 30, 255)  # #E4701E, tertiary terang di palet Stitch
ES = (234, 243, 255, 255)
K = 4  # faktor supersampling


def kurva(p0, p1, p2, n=40):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in (i / n for i in range(n + 1))]


def tanda(ukuran, skala=1.0, warna_buku=PUTIH, warna_matahari=OREN, garis=True):
    """Gambar tanda (tanpa latar) di kanvas transparan ukuran x ukuran. skala: 1.0 = memenuhi kanvas."""
    S = ukuran * K
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = S / 2
    u = S * skala / 1024  # satuan: desain dibuat di kotak 1024

    def P(x, y):  # koordinat desain (pusat 512,512) -> kanvas
        return (c + (x - 512) * u, c + (y - 512) * u)

    celah = 14
    # Halaman kiri: tepi atas melengkung naik ke punggung buku, tepi bawah melengkung turun
    kiri = (kurva(P(512 - celah, 455), P(380, 390), P(215, 430))
            + [P(215, 430), P(215, 735)]
            + kurva(P(215, 735), P(380, 700), P(512 - celah, 770)))
    kanan = [(2 * c - x, y) for x, y in kiri]
    d.polygon(kiri, fill=warna_buku)
    d.polygon(kanan, fill=warna_buku)
    if garis:  # garis teks di halaman, warna latar supaya terbaca sebagai buku
        for i, y0 in enumerate((520, 585, 650)):
            pts = kurva(P(270, y0), P(380, y0 - 40), P(470, y0 + 8 - 2 * i))
            d.line(pts, fill=NAVY, width=int(18 * u))
            d.line([(2 * c - x, y) for x, y in pts], fill=NAVY, width=int(18 * u))
    # Matahari / penanda hari di atas buku
    r = 72 * u
    mx, my = P(512, 300)
    d.ellipse((mx - r, my - r, mx + r, my + r), fill=warna_matahari)
    return im.resize((ukuran, ukuran), Image.LANCZOS)


def ikon(ukuran, latar=NAVY, skala=0.92):
    im = Image.new("RGBA", (ukuran, ukuran), latar)
    t = tanda(ukuran, skala)
    im.alpha_composite(t)
    return im


if __name__ == "__main__":
    out = sys.argv[1]
    ikon(1024).save(f"{out}/icon.png")                                   # ikon iOS/umum (iOS membulatkan sudut)
    tanda(1024, 0.62).save(f"{out}/android-icon-foreground.png")         # adaptif: zona aman ~66% tengah
    Image.new("RGBA", (1024, 1024), NAVY).save(f"{out}/android-icon-background.png")
    tanda(1024, 0.62, PUTIH, PUTIH, garis=False).save(f"{out}/android-icon-monochrome.png")
    tanda(1024, 1.0).save(f"{out}/splash-icon.png")                      # splash: latar navy dari app.json
    tanda(512, 1.0).save(f"{out}/logo.png")                              # dipakai di dalam app
    ikon(48).save(f"{out}/favicon.png")
    if "--pratinjau" not in sys.argv:
        print("ok")
        sys.exit(0)
    # pratinjau: ikon, splash di atas navy, ikon kecil
    prev = Image.new("RGBA", (1400, 520), ES)
    prev.alpha_composite(ikon(460), (20, 30))
    sp = Image.new("RGBA", (460, 460), NAVY); sp.alpha_composite(tanda(460, 0.45)); prev.alpha_composite(sp, (500, 30))
    for i, s in enumerate((96, 64, 48)):
        prev.alpha_composite(ikon(s), (1000 + i * 120, 200))
    prev.save(f"{out}/pratinjau.png")
    print("ok + pratinjau.png")
