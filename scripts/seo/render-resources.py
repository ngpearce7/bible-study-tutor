"""Regenerate committed A4 handouts and previews with ReportLab and Poppler."""
import json
from pathlib import Path
from subprocess import run
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.utils import simpleSplit
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4

here = Path(__file__).resolve().parent
out = here.parents[1] / 'public' / 'downloads'
out.mkdir(exist_ok=True)
excerpts = json.loads((here/'scripture-excerpts.json').read_text())
guides = json.loads((here/'study-pages.json').read_text())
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


def paragraph(x, y, text, width=515, size=11, color=grey, leading=15, font='Helvetica'):
    for line in simpleSplit(text, font, size, width):
        label(x, y, line, size, color, font)
        y += leading
    return y


def heading(item, page):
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
    label(440, 51, 'YOUR COPY    /    1 OF 2' if page == 1 else 'EXAMPLE    /    2 OF 2', 9, gold, 'Helvetica-Bold')
    label(40, 103, item['title'], 32, navy, 'Times-Bold')
    label(40, 798, 'biblestudytutor.org', 10, navy, 'Helvetica-Bold')
    label(386, 798, 'Free for personal and group study', 10, grey)


def worksheet(key, item):
    heading(item, 1)
    source = excerpts[guides[item['path']]['lesson']]
    example = 'Seven sample answers' if key == 'tracker' else 'Worked example with ' + source['reference']
    label(40, 127, 'HOW TO USE THIS SHEET', 10, gold, 'Helvetica-Bold')
    end = paragraph(40, 145, item['instructions'], leading=14)
    assert end <= 187, key
    label(40, 190, example + ' on page 2. Print page 1 for extra copies.', 10, navy, 'Helvetica-Bold')
    if key == 'cards':
        for i in range(6):
            x, y = 40 + i%2*262, 207 + i//2*193
            c.setStrokeColor(rule)
            c.setDash(3, 3)
            c.rect(x, H-y-184, 252, 184)
            c.setDash()
            label(x+12, y+21, 'REFERENCE', 9, gold, 'Helvetica-Bold')
            field(f'Reference {i+1}', x+12, y+28, 228, 21)
            label(x+12, y+67, 'VERSE', 9, navy, 'Helvetica-Bold')
            field(f'Verse {i+1}', x+12, y+74, 228, 96)
    elif key == 'tracker':
        for i,(ref, prompt, _, answer) in enumerate(item['days']):
            y = 221 + i*81
            c.acroForm.checkbox(name='Read '+ref, tooltip='Read '+ref, x=40, y=H-y-4,
                                size=16, borderColor=navy, fillColor=white, textColor=navy)
            label(66, y, f'DAY {i+1}', 10, gold, 'Helvetica-Bold')
            label(113, y, ref, 13, navy, 'Helvetica-Bold')
            label(66, y+17, prompt, 10.5, grey)
            field('Day '+str(i+1), 66, y+24, 489, 38)
    else:
        for name,x,w in [('Passage',40,331), ('Date',386,169)]:
            label(x, 215, name.upper(), 9, gold, 'Helvetica-Bold')
            field(name, x, 221, w, 22)
        for i,(title,prompt) in enumerate(item['prompts']):
            y = 269+i*130
            label(40,y, f'0{i+1}', 11, gold, 'Helvetica-Bold')
            label(66,y, title, 16, navy, 'Helvetica-Bold')
            label(66,y+19,prompt,11,grey)
            field(title,66,y+29,489,72)
    c.showPage()


def worked_example(key, item):
    heading(item, 2)
    if key == 'tracker':
        label(40, 132, 'Seven possible answers', 17, navy, 'Helvetica-Bold')
        paragraph(40, 153, 'Read each passage before comparing. A different answer can also fit if you can show how the verses support it.')
        for i, (ref, _, lesson, answer) in enumerate(item['days']):
            assert ref == excerpts[lesson]['reference']
            y = 204 + i*82
            label(40, y, f'DAY {i+1}', 10, gold, 'Helvetica-Bold')
            label(90, y, ref, 13, navy, 'Helvetica-Bold')
            end = paragraph(90, y+19, answer, 464)
            assert end <= y+69, ref
    else:
        lesson = guides[item['path']]['lesson']
        source = excerpts[lesson]
        label(40, 133, 'Worked example', 17, navy, 'Helvetica-Bold')
        translation = {'WEB':'World English Bible', 'BSB':'Berean Standard Bible', 'KJV':'King James Version'}
        label(40, 155, source['reference'] + '   /   ' + translation[source['translation']], 12, gold, 'Helvetica-Bold')
        text = '  '.join(str(v['verse']) + ' ' + v['text'] for v in source['verses'])
        lines = simpleSplit(text, 'Times-Roman', 12, 485)
        box(40, 167, 515, 22 + len(lines)*15)
        end = paragraph(55, 187, text, 485, 12, navy, 15, 'Times-Roman')
        y = end + 26
        if key == 'cards':
            box(40, y, 515, 82)
            label(56, y+24, 'SAMPLE CARD     /     PSALM 121:2    ·    WEB', 10, gold, 'Helvetica-Bold')
            paragraph(56, y+51, source['verses'][1]['text'], 480, 15, navy, 17, 'Times-Bold')
            y += 110
            titles = ['Choose a complete thought', 'Practise recall', 'Check the meaning', 'Review the next day']
        else:
            titles = [title for title, _ in item['prompts']]
        label(40, y, 'One way to work through the passage', 12, grey, 'Helvetica-Oblique')
        y += 30
        answers = item['examples'][lesson]
        assert len(titles) == len(answers)
        for i, (title, example) in enumerate(zip(titles, answers)):
            label(40, y, f'0{i+1}', 10, gold, 'Helvetica-Bold')
            label(66, y, title, 13, navy, 'Helvetica-Bold')
            end = paragraph(66, y+18, example, 489)
            y = end + 18
    assert end < 782, (key, end)
    c.showPage()


for key, item in json.loads((here/'resources.json').read_text()).items():
    pdf = out / (key+'.pdf')
    c = Canvas(str(pdf), pagesize=A4, invariant=1)
    worksheet(key, item)
    worked_example(key, item)
    c.save()
    run(['pdftoppm','-f','1','-l','1','-scale-to','640','-singlefile','-png',str(pdf),str(out/key)],check=True)
