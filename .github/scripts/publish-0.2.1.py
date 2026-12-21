import hashlib,json,os,pathlib,subprocess
repo=os.environ['GH_REPO']; tag='bruno-local-v0.2.1'; root=pathlib.Path('release-packages')
def gh(*args):
 return subprocess.check_output(['gh',*args],text=True)
def api(path): return json.loads(gh('api','repos/'+repo+'/'+path))
def protected(d):
 return {**{k:d[k] for k in ['id','name','tag_name','body','published_at','draft','prerelease']},'assets':sorted([{k:a[k] for k in ['id','name','size','digest']} for a in d['assets']],key=lambda a:a['name'])}
subprocess.run(['git','fetch','origin','tag',tag,'--depth=1'],check=True)
subprocess.run(['git','diff','--exit-code',tag,'HEAD','--','packages','scripts','e2e','package.json','package-lock.json'],check=True)
prior=api('actions/runs/50903451984')
assert prior['head_sha']=='557607b5a3d08ea947d3e8e33c6991887201dbcb'
prior_jobs=api('actions/runs/50903451984/jobs?per_page=100')['jobs']
for name in ['Package and smoke (win/x64)','Package and smoke (linux/x64)','Package and smoke (mac/x64)']:
 assert any(job['name']==name and job['conclusion']=='success' for job in prior_jobs),name
old=protected(api('releases/491707696'))
expected_old=json.loads(pathlib.Path('.github/release-020-protected.json').read_text())
assert old==protected(expected_old),'0.2.0 metadata changed'
assert api('git/ref/tags/bruno-local-v0.2.0')['object']['sha']=='f1075490ddb0f69577a6276e12475553a3b20134'
assert json.loads(pathlib.Path('packages/bruno-electron/package.json').read_text())['version']=='0.2.1'
expected={
 'bruno_0.2.1_x64_win.exe','bruno_0.2.1_x86_64_linux.AppImage','bruno_0.2.1_amd64_linux.deb',
 'bruno_0.2.1_x64_mac.dmg','bruno_0.2.1_x64_mac.zip','bruno_0.2.1_arm64_mac.dmg','bruno_0.2.1_arm64_mac.zip'}
actual={p.name for p in root.iterdir() if not p.name.startswith('CHECKSUMS-')}
assert actual==expected,(actual,expected)
checks=list(root.glob('CHECKSUMS-*.txt')); assert len(checks)==4
listed={}
for check in checks:
 for line in check.read_text().splitlines():
  digest,name=line.split(maxsplit=1); name=name.lstrip('*')
  assert name in expected and name not in listed
  assert hashlib.sha256((root/name).read_bytes()).hexdigest()==digest
  listed[name]=digest
assert set(listed)==expected
(root/'SHA256SUMS.txt').write_text(''.join(f'{listed[name]}  {name}\n' for name in sorted(listed)))
run_url=f'https://github.com/{repo}/actions/runs/{os.environ["GITHUB_RUN_ID"]}'
validation=f'''# Bruno Local 0.2.1 validation

Source: {os.environ['GITHUB_SHA']}
Native ARM/publishing run: {run_url}\nWindows, Linux and Intel Mac validation: https://github.com/sannlynnhtun-coding/bruno-forge/actions/runs/50903451984\nApplication sources match the unchanged bruno-local-v0.2.1 tag.

All four native jobs passed build/signing-contract, Electron and SQLite tests before packaging. Final packaged smokes asserted version 0.2.1, native architecture, packaged mode, isolated profiles and enabled Chromium sandboxing. They exercised request/environment persistence, Unicode paths, local HTTP, SQLite, PTY output/cleanup, shutdown and restart. Mac checks included close/hide/activate.

Windows x64: final NSIS installer installed and smoked on Windows.
Linux x64: final AppImage contents smoked; final DEB installed and smoked on Ubuntu 24.04.
macOS Intel and Apple Silicon: each final ZIP and mounted DMG smoked on its native architecture.

All seven package hashes matched checksums recorded after their native smokes. Publication requires all four native jobs to succeed. GitHub upload digests are checked before publishing.

Windows is unsigned. Mac packages are ad-hoc signed, not Developer ID signed or notarized. Normal Gatekeeper acceptance, older macOS versions, desktop Linux FUSE/Wayland integration, other architectures/distributions and upgrading existing installations remain unverified. The app retains upstream Bruno's identity/profile location; back up profiles before replacing an existing installation.

The 0.2.0 tag, release metadata and assets are preserved.
'''
(root/'VALIDATION.md').write_text(validation)
notes=f'''Windows x64 NSIS installer, Linux x64 AppImage/DEB, and native macOS Intel/Apple Silicon DMG/ZIP packages.

All final versioned packages passed native packaged-app smoke tests before publication. [Validation run]({run_url}). SHA256SUMS.txt and VALIDATION.md are attached.

**Windows is unsigned. macOS packages are ad-hoc signed, not Developer ID signed or notarized; Gatekeeper acceptance remains unverified.** Existing-install upgrades are unverified; the app shares upstream Bruno's identity/profile location. Back up existing data before replacing an installation. Linux validation used Ubuntu 24.04; physical FUSE/Wayland integration and other distributions remain unverified.

0.2.0 remains unchanged.
'''
pathlib.Path('release-notes.md').write_text(notes)
files=[root/name for name in sorted(expected)]+[root/'SHA256SUMS.txt',root/'VALIDATION.md']
local={p.name:('sha256:'+hashlib.sha256(p.read_bytes()).hexdigest(),p.stat().st_size) for p in files}
gh('release','create',tag,'--target',os.environ['GITHUB_SHA'],'--draft','--title','Bruno Local 0.2.1','--notes-file','release-notes.md',*[str(p) for p in files])
release_id=json.loads(gh('release','view',tag,'--json','databaseId'))['databaseId']
r=api(f'releases/{release_id}'); assert r['draft'] and len(r['assets'])==9
for asset in r['assets']:
 assert (asset['digest'],asset['size'])==local[asset['name']]
 assert asset['state']=='uploaded'
assert protected(api('releases/491707696'))==old
assert api('git/ref/tags/bruno-local-v0.2.0')['object']['sha']=='f1075490ddb0f69577a6276e12475553a3b20134'
gh('release','edit',tag,'--draft=false','--latest')
r=api(f'releases/{release_id}'); assert not r['draft'] and r['published_at']
assert protected(api('releases/491707696'))==old
print('PUBLISHED',r['html_url'])
