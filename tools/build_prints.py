#!/usr/bin/env python3
"""把印花图案原图压缩、加密后放进 prints/ 目录。

用法：
    PRINTS_PASSWORD='访问密码' python3 tools/build_prints.py '/原图/文件夹'

原图不会进仓库；prints/ 里只有加密后的文件，没有密码打不开。
编号取自文件名（去掉扩展名）。换密码或增删图片后重新运行一次即可。
"""
import base64, hashlib, hmac, io, json, os, shutil, sys

from PIL import Image
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITER = 600_000
THUMB_W = 420          # 列表缩略图宽度
CROP_RIGHT = 1030 / 1299  # 缩略图裁掉右侧的编号和尺寸标注，只留花型
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "prints")


def webp(im, quality):
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    pw = os.environ.get("PRINTS_PASSWORD", "")
    if not pw:
        sys.exit("请用环境变量 PRINTS_PASSWORD 提供访问密码")

    meta_path = os.path.join(OUT, "meta.json")
    if os.path.exists(meta_path):  # 沿用旧的盐，没改动的图片重新生成后文件不变
        salt = base64.b64decode(json.load(open(meta_path))["salt"])
    else:
        salt = os.urandom(16)

    key = hashlib.pbkdf2_hmac("sha256", pw.encode("utf-8"), salt, ITER, 32)
    mac_key = hmac.new(key, b"weide-prints-names", hashlib.sha256).digest()
    aes = AESGCM(key)

    def seal(kind, data):
        # IV 由内容决定：同一内容得到同一密文，不同内容的 IV 不会重复
        iv = hmac.new(mac_key, kind.encode() + b"\0" + data, hashlib.sha256).digest()[:12]
        return iv + aes.encrypt(iv, data, None)

    for sub in ("t", "f"):
        shutil.rmtree(os.path.join(OUT, sub), ignore_errors=True)
        os.makedirs(os.path.join(OUT, sub))

    names = sorted(
        f for f in os.listdir(src)
        if f.lower().endswith((".jpg", ".jpeg", ".png")) and not f.startswith(".")
    )
    items, total = [], 0
    for name in names:
        code = os.path.splitext(name)[0]
        im = Image.open(os.path.join(src, name)).convert("L")
        w, h = im.size
        th = im.crop((0, 0, round(w * CROP_RIGHT), h))
        th = th.resize((THUMB_W, round(th.height * THUMB_W / th.width)), Image.LANCZOS)
        pid = hmac.new(mac_key, code.encode("utf-8"), hashlib.sha256).hexdigest()[:20]
        for sub, data in (("t", webp(th, 74)), ("f", webp(im, 80))):
            blob = seal(sub + code, data)
            total += len(blob)
            with open(os.path.join(OUT, sub, pid + ".bin"), "wb") as fh:
                fh.write(blob)
        items.append({"code": code, "id": pid, "w": w, "h": h, "tw": th.width, "th": th.height})

    index = json.dumps({"items": items}, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(os.path.join(OUT, "index.bin"), "wb") as fh:
        fh.write(seal("index", index))
    with open(meta_path, "w") as fh:
        json.dump({"v": 1, "kdf": "PBKDF2-SHA256", "iter": ITER,
                   "salt": base64.b64encode(salt).decode()}, fh)
        fh.write("\n")
    print(f"{len(items)} 张图案，加密后共 {total / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
