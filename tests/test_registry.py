import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
registry = json.loads((root / 'models' / 'registry.json').read_text(encoding='utf-8'))
assert registry.get('schemaVersion') == 1
assert isinstance(registry.get('models'), list) and registry['models']
seen = set()
for item in registry['models']:
    mid = item['id']
    assert mid not in seen, f'duplicate model id: {mid}'
    seen.add(mid)
    package_path = item.get('packagePath', item['path'])
    assert package_path.startswith(('./models/', './experiments/'))
    model_dir = (root / package_path.removeprefix('./')).resolve()
    assert model_dir.is_relative_to(root.resolve())
    page_path = (root / item['path'].removeprefix('./')).resolve()
    assert page_path.is_relative_to(model_dir)
    if page_path.is_dir():
        page_path = page_path / 'index.html'
    assert page_path.is_file(), f'missing model page: {mid}'
    manifest_path = root / item['manifest'].removeprefix('./')
    assert manifest_path.is_file(), f'missing manifest: {mid}'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    assert manifest['id'] == mid
    if 'packagePath' in item:
        assert manifest['page'] == item['path']
    source = model_dir / manifest['sourceFile']
    assert source.is_file(), f'missing source MDL: {mid}'
    assert (model_dir / manifest.get('engineFile', 'engine.js')).is_file()
    assert (model_dir / manifest.get('appFile', 'app.js')).is_file()
    assert (model_dir / 'preview.png').is_file() or (root / item['thumbnail'].removeprefix('./')).is_file()
print(f'PASS: {len(registry["models"])} registered model package(s), paths and manifests valid.')

# Shared-package behavior entry points are validated independently of package IDs.
from urllib.parse import urlsplit, parse_qs
variant_ids = set(seen)
for package in registry['models']:
    for variant in package.get('variants', []):
        assert variant['id'] not in variant_ids
        variant_ids.add(variant['id'])
        url = urlsplit(variant['path'])
        assert url.path == package['path']
        assert parse_qs(url.query) == {'behavior': [variant['mode']]}
        assert (root / variant['thumbnail'].removeprefix('./')).is_file()
        assert variant['title'] and variant['description'] and variant['tags']
lab = next(m for m in registry['models'] if m['id']=='differential-equations-lab')
assert {v['mode'] for v in lab['variants']} == {'growth','goal','logistic','oscillation','growthOsc','collapse'}
assert len(lab['variants']) == 6
print('PASS: six distinct behavior entries and preview paths.')

assert {m['id'] for m in registry['models'] if m.get('category') == 'System Archetypes'} == {"fixes-that-fail","limits-to-success","shifting-the-burden","drifting-goals","escalation","success-to-the-successful","tragedy-of-the-commons","growth-and-underinvestment"}
assert not (root / 'experiments' / 'scenario-reduction').exists()
print('PASS: eight registered archetypes; retired scenario-reduction package removed.')
