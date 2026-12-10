# python3 drafts/split.py ep6  — drafts/<ep>.json (heading+text+scene+props) -> episodes/<ep>.json + visuals/<ep>.json
import json, sys
for ep in sys.argv[1:]:
    d = json.load(open(f'drafts/{ep}.json'))
    segs = d.pop('segments')
    json.dump({**d, 'segments': [{'scene': s['scene'], **({'heading': s['heading']} if s.get('heading') else {}), 'props': {}, 'text': s['text']} for s in segs]},
              open(f'episodes/{ep}.json', 'w'), indent=1, ensure_ascii=False)
    json.dump([{'scene': s['scene'], 'props': s.get('props', {})} for s in segs], open(f'visuals/{ep}.json', 'w'), indent=1, ensure_ascii=False)
    print(ep, len(segs), 'segments', sum(len(s['text'].split()) for s in segs), 'words')
