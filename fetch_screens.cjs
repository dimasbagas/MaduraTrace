const https = require('https');
const fs = require('fs');

const screens = [
  { name: 'beranda.html', url: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzIyNGFlY2Q2YjBmNzQ3MmFhZWMyODFkMzM4M2NjNDUwEgsSBxCe__Tb5hgYAZIBIwoKcHJvamVjdF9pZBIVQhMzODI3MzMxMTc0MjQyNzM3NDg5&filename=&opi=89354086' },
  { name: 'registrasi.html', url: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sX2I4NjkwMzQzNmEzNjRjOGViNzhiNjcyOTJlMDc2YzZkEgsSBxCe__Tb5hgYAZIBIwoKcHJvamVjdF9pZBIVQhMzODI3MzMxMTc0MjQyNzM3NDg5&filename=&opi=89354086' },
  { name: 'detail.html', url: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzQ5Mjc2OTc5OGI2ZTQ1OThiNzBkNmI2YmFhNDYyNGIwEgsSBxCe__Tb5hgYAZIBIwoKcHJvamVjdF9pZBIVQhMzODI3MzMxMTc0MjQyNzM3NDg5&filename=&opi=89354086' },
  { name: 'cek.html', url: 'https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ7Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpaCiVodG1sXzAxNzVmZTcwYzZiMjQzMGQ5ZDVmOTAxMWI2NzY1YjkxEgsSBxCe__Tb5hgYAZIBIwoKcHJvamVjdF9pZBIVQhMzODI3MzMxMTc0MjQyNzM3NDg5&filename=&opi=89354086' }
];

screens.forEach(screen => {
  https.get(screen.url, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      fs.writeFileSync(screen.name, data);
      console.log('Saved', screen.name);
    });
  });
});
