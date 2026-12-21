#!/usr/bin/env node
// Solo sirve la distribución verificada del creador en la interfaz local.
import {createServer} from "node:http";
import {readFileSync,createReadStream} from "node:fs";
import {extname} from "node:path";

const root = new URL("../",import.meta.url);
const assets = new Set(readFileSync(new URL("SHA256SUMS.txt",root),"utf8").trim().split(/\r?\n/).map(line=>line.slice(66)));
const types={".js":"text/javascript",".mjs":"text/javascript",".json":"application/json",".html":"text/html",".css":"text/css",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png"};
const server=createServer((req,res)=>{
  const file=req.url.split("?")[0].slice(1) || "index.html";
  if(!["GET","HEAD"].includes(req.method) || !assets.has(file)){
    res.writeHead(404).end("Recurso no disponible.");
    return;
  }
  res.setHeader("Content-Type",(types[extname(file)] || "text/plain") + "; charset=utf-8");
  res.setHeader("X-Content-Type-Options","nosniff");
  const stream=createReadStream(new URL(file,root));
  stream.on("error",()=>{ if(!res.headersSent) res.statusCode=404; res.end(); });
  stream.pipe(res);
});
server.on("error",e=>{ console.error("No se pudo abrir el creador local.", e.message);process.exitCode=1; });
server.listen(0,"127.0.0.1",()=>console.log("Neo Components · http://127.0.0.1:"+server.address().port+"/"));
