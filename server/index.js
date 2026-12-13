import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const temp=path.join(os.tmpdir(),'islamic-history-studio');
await fsp.mkdir(temp,{recursive:true});
const jobs=new Map(),port=Number(process.env.PORT||4173);
const ff=process.env.FFMPEG_PATH||'ffmpeg';
const available=spawnSync(ff,['-version'],{stdio:'ignore'}).status===0;
function reply(res,status,body){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(body))}
function upload(req,res,type){
 const limit=2*1024*1024*1024,id=crypto.randomUUID(),filename=path.join(temp,id+(type==='video'?'.webm':'.audio'));
 const stream=fs.createWriteStream(filename,{flags:'wx'});let bytes=0,over=false;
 req.on('data',chunk=>{bytes+=chunk.length;if(bytes>limit&&!over){over=true;req.destroy()}});
 req.on('aborted',()=>{stream.destroy();fsp.unlink(filename).catch(()=>{})});
 req.pipe(stream);
 stream.on('finish',()=>{if(over)return;jobs.set(id,{filename,type,bytes});reply(res,200,{id,bytes})});
 stream.on('error',()=>{fsp.unlink(filename).catch(()=>{});if(!res.writableEnded)reply(res,500,{error:'Upload failure'})});
}
async function render(req,res){
 if(!available)return reply(res,503,{error:'FFmpeg is not installed or not on PATH'});
 let body='';for await(const chunk of req){body+=chunk;if(body.length>100000)return reply(res,413,{error:'Oversized request'})}
 let settings;try{settings=JSON.parse(body)}catch{return reply(res,400,{error:'Invalid JSON'})}
 const video=jobs.get(settings.videoId),audio=settings.audioId?jobs.get(settings.audioId):null;
 if(!video||video.type!=='video'||(settings.audioId&&(!audio||audio.type!=='audio')))return reply(res,400,{error:'Video or audio missing'});
 const id=crypto.randomUUID(),output=path.join(temp,id+'.mp4'),short=settings.format==='short';
 const dimensions=short?'1080:1920':'1920:1080';
 const args=['-hide_banner','-y','-i',video.filename];
 if(audio)args.push('-i',audio.filename);
 args.push('-map','0:v:0');
 if(audio)args.push('-map','1:a:0');
 args.push('-vf','scale='+dimensions+':flags=lanczos,setsar=1,fps=30,format=yuv420p',
 '-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart');
 if(audio)args.push('-c:a','aac','-b:a','192k','-ar','48000','-af','aresample=async=1:first_pts=0','-shortest');
 else args.push('-an');
 args.push(output);
 const process=spawn(ff,args,{stdio:['ignore','ignore','pipe']});let errors='';
 process.stderr.on('data',x=>errors=(errors+x.toString()).slice(-1500));
 process.once('error',e=>{if(!res.writableEnded)reply(res,500,{error:e.message})});
 process.once('close',async code=>{
 if(res.writableEnded)return;
 if(code!==0){await fsp.unlink(output).catch(()=>{});return reply(res,500,{error:'FFmpeg encoding failed',details:errors})}
 const stat=await fsp.stat(output);jobs.set(id,{filename:output,type:'mp4',bytes:stat.size});
 reply(res,200,{download:'/api/download/'+id,bytes:stat.size,format:short?'1080x1920':'1920x1080'});
 });
}
const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://localhost');
 if(req.method==='GET'&&url.pathname==='/api/status')return reply(res,200,{ffmpeg:available});
 if(req.method==='POST'&&url.pathname==='/api/upload/video')return upload(req,res,'video');
 if(req.method==='POST'&&url.pathname==='/api/upload/audio')return upload(req,res,'audio');
 if(req.method==='POST'&&url.pathname==='/api/render')return render(req,res);
 if(req.method==='GET'&&url.pathname.startsWith('/api/download/')){
 const item=jobs.get(url.pathname.split('/').at(-1));if(!item||item.type!=='mp4')return reply(res,404,{error:'Missing video'});
 res.writeHead(200,{'content-type':'video/mp4','content-length':item.bytes,'content-disposition':'attachment; filename="islamic-history-studio.mp4"'});
 return fs.createReadStream(item.filename).pipe(res);
 }
 if(req.method!=='GET')return reply(res,405,{error:'Method not allowed'});
 const requested=url.pathname==='/'?'/public/index.html':url.pathname;
 const filename=path.resolve(root,'.'+decodeURIComponent(requested));
 if(!filename.startsWith(root+path.sep))return reply(res,403,{error:'Forbidden'});
 const stat=await fsp.stat(filename).catch(()=>null);
 if(!stat||!stat.isFile())return reply(res,404,{error:'Not found'});
 res.writeHead(200,{'content-type':filename.endsWith('.html')?'text/html; charset=utf-8':'text/plain; charset=utf-8'});
 fs.createReadStream(filename).pipe(res);
 }catch(e){if(!res.headersSent)reply(res,500,{error:e.message})}});
server.listen(port,'127.0.0.1',()=>console.log('Islamic History Studio http://localhost:'+port+' FFmpeg '+(available?'ready':'missing')));
