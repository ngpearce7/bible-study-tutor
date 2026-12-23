"""Regenerate committed A4 handouts and previews with ReportLab and Poppler."""
import json
from pathlib import Path
from subprocess import run
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4

here = Path(__file__).resolve().parent
out = here.parents[1] / 'public' / 'downloads'
out.mkdir(exist_ok=True)
navy, gold, grey, rule, tint = map(HexColor, ['#173655','#945118','#405871','#b5c8d5','#f3f7fa'])
W, H = A4


def label(x, y, text, size=11, color=navy, font='Helvetica'):
    assert c.stringWidth(text, font, size) <= W - x - 32, text
    c.setFillColor(color)
    c.setFont(font, size)
    c.drawString(x, H-y, text)


def box(x, y, w, h, color=tint):
    c.setFillColor(color)
    c.roundRect(x, H-y-h, w, h, 6, fill=1, stroke=0)


def field(name, x, y, width, height):
    c.acroForm.textfield(name=name, tooltip=name, x=x, y=H-y-height, width=width,
                         height=height, textColor=navy, fillColor=tint, borderWidth=0,
                         fontSize=11, fieldFlags='multiline doNotScroll', maxlen=400)
    c.setStrokeColor(rule)
    c.line(x, H-y-height, x+width, H-y-height)


def render(key, item):
    c.setTitle(item['title'])
    c.setAuthor('Bible Study Tutor')
    c.setLineWidth(.65)
    box(40, 36, 23, 23, navy)
    c.setStrokeColor(white)
    c.setLineWidth(1.6)
    c.line(51.5,H-41,51.5,H-54)
    c.line(46,H-46,57,H-46)
    c.setLineWidth(.65)
    label(72, 51, 'BIBLE STUDY TUTOR', 10, navy, 'Helvetica-Bold')
    label(445, 51, 'STUDY COLLECTION', 9, gold, 'Helvetica-Bold')
    label(40, 103, item['title'], 32, navy, 'Times-Bold')
    label(40, 127, item['intro'], 11, grey)
    if key == 'cards':
        for i in range(6):
            x, y = 40 + i%2*262, 151 + i//2*211
            c.setStrokeColor(rule)
            c.setDash(3, 3)
            c.rect(x, H-y-201, 252, 201)
            c.setDash()
            label(x+12, y+21, 'REFERENCE', 9, gold, 'Helvetica-Bold')
            field(f'Reference {i+1}', x+12, y+28, 228, 21)
            label(x+12, y+67, 'VERSE', 9, navy, 'Helvetica-Bold')
            field(f'Verse {i+1}', x+12, y+74, 228, 112)
    elif key == 'tracker':
        for i,(ref, prompt, _) in enumerate(item['days']):
            y = 160 + i*89
            c.acroForm.checkbox(name='Read '+ref, tooltip='Read '+ref, x=40, y=H-y-4,
                                size=16, borderColor=navy, fillColor=white, textColor=navy)
            label(66, y, f'DAY {i+1}', 10, gold, 'Helvetica-Bold')
            label(113, y, ref, 13, navy, 'Helvetica-Bold')
            label(66, y+17, prompt, 10.5, grey)
            field('Day '+str(i+1), 66, y+24, 489, 38)
    else:
        for name,x,w in [('Passage',40,331), ('Date',386,169)]:
            label(x, 155, name.upper(), 9, gold, 'Helvetica-Bold')
            field(name, x, 161, w, 22)
        for i,(title,prompt) in enumerate(item['prompts']):
            y = 216+i*145
            label(40,y, f'0{i+1}', 11, gold, 'Helvetica-Bold')
            label(66,y, title, 16, navy, 'Helvetica-Bold')
            label(66,y+19,prompt,11,grey)
            field(title,66,y+29,489,85)
    label(40, 798, 'biblestudytutor.org', 10, navy, 'Helvetica-Bold')
    label(386, 798, 'Free for personal and group study', 10, grey)
    c.showPage()
    c.save()


for key, item in json.loads((here/'resources.json').read_text()).items():
    pdf = out / (key+'.pdf')
    c = Canvas(str(pdf), pagesize=A4, invariant=1)
    render(key, item)
    run(['pdftoppm','-scale-to','640','-singlefile','-png',str(pdf),str(out/key)],check=True)
