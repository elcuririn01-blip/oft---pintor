const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname;
const server=http.createServer((req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost');let f=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!f.startsWith(root+path.sep)&&f!==root)throw Error();
 if(fs.statSync(f).isDirectory()){if(!url.pathname.endsWith('/')){res.writeHead(301,{Location:url.pathname+'/'+url.search});res.end();return}f=path.join(f,'index.html')}
 const type={'.css':'text/css','.js':'text/javascript','.webmanifest':'application/manifest+json','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webp':'image/webp'}[path.extname(f)];
 if(!type)throw Error();res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});fs.createReadStream(f).pipe(res);
 }catch{res.writeHead(404);res.end('Não encontrado')}
}).listen(4186,'127.0.0.1',()=>console.log('http://127.0.0.1:4186/'));
server.on('error',err=>{
 if(err.code==='EADDRINUSE'){console.log('A porta 4186 já está em uso. Confira a prévia no navegador.');process.exit(0)}
 console.error(err);process.exit(1)
});