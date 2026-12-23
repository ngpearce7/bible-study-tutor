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
    stage = ['GUIDED STUDY', 'WORKED ANSWERS', 'REUSABLE SHEET'][page-1]
    label(412, 51, f'{stage}    /    {page} OF 3', 9, gold, 'Helvetica-Bold')
    label(40, 103, item['title'], 32, navy, 'Times-Bold')
    label(40, 798, 'biblestudytutor.org', 10, navy, 'Helvetica-Bold')
    label(386, 798, 'Free for personal and group study', 10, grey)


def worksheet(key, item):
    heading(item, 3)
    label(40, 127, 'HOW TO USE THIS SHEET', 10, gold, 'Helvetica-Bold')
    instructions = item.get('blankInstructions', item['instructions'])
    end = paragraph(40, 145, instructions, leading=14)
    assert end <= 187, key
    label(40, 190, 'Print page 3 again whenever you start a new study.', 10, navy, 'Helvetica-Bold')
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
        for i in range(7):
            y = 215 + i*81
            day = f'Day {i+1}'
            c.acroForm.checkbox(name=day+' complete', x=40, y=H-y-4,
                                size=16, borderColor=navy, fillColor=white, textColor=navy)
            label(66, y, day.upper()+'    /    PASSAGE', 10, gold, 'Helvetica-Bold')
            field(day+' passage', 180, y-14, 375, 20)
            field(day+' notes', 66, y+12, 489, 43)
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


def guided(item):
    heading(item, 1)
    if 'days' in item:
        label(40, 132, 'Seven days of reading', 16, navy, 'Helvetica-Bold')
        paragraph(40, 155, item['instructions'])
        label(40, 193, 'Compare your answers on page 2. Plan another week on page 3.', 10, gold, 'Helvetica-Bold')
        for i,(ref, prompt, _, answer) in enumerate(item['days']):
            y = 221 + i*81
            c.acroForm.checkbox(name='Read '+ref, tooltip='Read '+ref, x=40, y=H-y-4,
                                size=16, borderColor=navy, fillColor=white, textColor=navy)
            label(66, y, f'DAY {i+1}', 10, gold, 'Helvetica-Bold')
            label(113, y, ref, 13, navy, 'Helvetica-Bold')
            label(66, y+17, prompt, 10.5, grey)
            field('Day '+str(i+1), 66, y+24, 489, 38)
    else:
        lesson = guides[item['path']]['lesson']
        source = excerpts[lesson]
        study = item['studies'][lesson]
        translation = {'WEB':'World English Bible', 'BSB':'Berean Standard Bible', 'KJV':'King James Version'}
        label(40, 129, source['reference'] + '   /   ' + translation[source['translation']], 12, gold, 'Helvetica-Bold')
        y = paragraph(40, 149, study['context'], leading=14)
        text = '  '.join(str(v['verse']) + ' ' + v['text'] for v in source['verses'])
        lines = simpleSplit(text, 'Times-Roman', 12, 485)
        box(40, y, 515, 20 + len(lines)*14)
        y = paragraph(55, y+19, text, 485, 12, navy, 14, 'Times-Roman') + 21
        label(40, y, 'Write your answers below. Compare with page 2, then use page 3 for a new passage.', 10, grey, 'Helvetica-Bold')
        y += 24
        steps = study['steps']
        lines = sum(len(simpleSplit(step['question'], 'Helvetica', 11, 489)) for step in steps)
        height = (777 - y - lines*13 + 25)/len(steps) - 44
        assert height >= 42, (lesson, height)
        for i, step in enumerate(steps):
            label(40, y, f'0{i+1}', 10, gold, 'Helvetica-Bold')
            label(66, y, step['title'], 13, navy, 'Helvetica-Bold')
            y = paragraph(66, y+16, step['question'], 489, leading=13)
            field(f'Study {i+1}', 66, y+3, 489, height)
            y += height + 28
    c.showPage()


def worked_example(item):
    heading(item, 2)
    tracker = 'days' in item
    if tracker:
        title = 'Seven days of reading'
        rows = [(ref, prompt, answer) for ref, prompt, _, answer in item['days']]
    else:
        lesson = guides[item['path']]['lesson']
        title = excerpts[lesson]['reference']
        rows = [(step['title'], step['question'], step['answer']) for step in item['studies'][lesson]['steps']]
    label(40, 132, title, 16, navy, 'Helvetica-Bold')
    paragraph(40, 154, 'These are possible answers. Where your reading differs, compare the words and verse numbers that led you to each conclusion.')
    for i, (title, question, answer) in enumerate(rows):
        y = 207 + i*(83 if tracker else 146)
        label(40, y, f'0{i+1}', 10, gold, 'Helvetica-Bold')
        label(66, y, title, 12 if tracker else 14, navy, 'Helvetica-Bold')
        y = paragraph(66, y+17, question, 489, 10 if tracker else 11, navy, 14, 'Helvetica-Bold')
        end = paragraph(66, y+3, answer, 489, 10.5 if tracker else 11.5, grey, 13 if tracker else 16)
        assert end <= 198 + (i+1)*(83 if tracker else 146), (title, end)
    c.showPage()


for key, item in json.loads((here/'resources.json').read_text()).items():
    pdf = out / (key+'.pdf')
    c = Canvas(str(pdf), pagesize=A4, invariant=1)
    guided(item)
    worked_example(item)
    worksheet(key, item)
    c.save()
    run(['pdftoppm','-f','1','-l','1','-scale-to','640','-singlefile','-png',str(pdf),str(out/key)],check=True)
