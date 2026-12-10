#!/usr/bin/env python3
"""Аркуш аватарок 3×3 з ChatGPT → assets/avatars + src/data/avatars.ts.
   python3 tools/import-avatars.py /шлях/до/аркуша.png"""
import subprocess, sys, os
NAMES = [("legionary","Легіонер"),("centurion","Центуріон"),("gladiator","Гладіатор"),
         ("spartan","Спартанець"),("amazon","Амазонка"),("diana","Діана"),
         ("hercules","Геркулес"),("lion","Лев"),("wolf","Вовчиця")]
src = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, "assets", "avatars")
for i, (id_, _) in enumerate(NAMES):
    c, r = i % 3, i // 3
    # трохи зрізаємо краї клітинки, щоб не лишилось ліній сітки
    vf = f"crop=iw/3*0.94:ih/3*0.94:iw/3*{c}+iw/3*0.03:ih/3*{r}+ih/3*0.03,scale=512:512"
    subprocess.run(["ffmpeg","-y","-loglevel","error","-i",src,"-vf",vf,"-frames:v","1","-update","1","-q:v","3",os.path.join(out,f"{id_}.jpg")],check=True)
rows = ["  { id: 'caesar', name: tr(\"Цезар\"), src: require('../../assets/avatars/caesar.jpg') },"]
rows += [f"  {{ id: '{i}', name: tr(\"{n}\"), src: require('../../assets/avatars/{i}.jpg') }}," for i, n in NAMES]
open(os.path.join(root,"src","data","avatars.ts"),"w").write(
  "// Тематичні персонажі для аватара.\nimport { tr } from '../i18n';\n\nexport const AVATARS: { id: string; name: string; src: any }[] = [\n" + "\n".join(rows) + "\n];\n")
print("ok", len(NAMES))
