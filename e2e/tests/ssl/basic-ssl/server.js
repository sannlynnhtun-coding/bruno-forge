const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const https = require('node:https');
const { execFileSync } = require('node:child_process');

// This certificate is deliberately never added to the system trust store.
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bruno-untrusted-tls-'));
const key = path.join(directory, 'key.pem');
const cert = path.join(directory, 'cert.pem');
const config = path.join(directory, 'openssl.cnf');
fs.writeFileSync(config, '[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=ext\n[dn]\nCN=localhost\n[ext]\nsubjectAltName=DNS:localhost,IP:127.0.0.1\n');
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-config', config, '-keyout', key, '-out', cert], { stdio: 'ignore' });
https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (_request, response) => {
  response.end('Local untrusted TLS fixture');
}).listen(8092, () => console.log('Untrusted HTTPS fixture listening on 8092'));
