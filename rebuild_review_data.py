from __future__ import annotations

import csv
import json
import re
from pathlib import Path

root = Path(__file__).parent
data_path = root / 'extracted' / 'review_data.js'
text = data_path.read_text(encoding='utf-8')
payload = json.loads(re.search(r'window\.NEVERHOOD_DATA=(.*);\s*$', text, re.S).group(1))

graphics = list(csv.DictReader((root / 'extracted' / 'graphics_review.csv').open(encoding='utf-8-sig', newline=''), delimiter=';'))
previews = {}
extracted = root / 'extracted' / 'graphics_extracted.csv'
if extracted.exists():
    previews = {row['id']: row for row in csv.DictReader(extracted.open(encoding='utf-8-sig', newline=''), delimiter=';')}
all_graphics = []
for row in graphics:
    item = dict(row)
    item['source_kind'] = item.get('source_kind') or 'bitmap'
    if row['id'] in previews:
        item.update(previews[row['id']])
    all_graphics.append(item)
payload['graphics_all'] = all_graphics
payload['graphics_known'] = [x for x in all_graphics if x.get('status') == 'priorytet']
data_path.write_text('window.NEVERHOOD_DATA=' + json.dumps(payload, ensure_ascii=False) + ';\n', encoding='utf-8')
print(f"Grafiki w panelu: {len(all_graphics)}; priorytetowe: {len(payload['graphics_known'])}; z podgl�dem: {sum(bool(x.get('preview')) for x in all_graphics)}")

