import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createStore,ApiError} from './store.mjs';
async function readJson(req){
  let chunks=[],size=0;
  for await(let chunk of req){size+=chunk.length;if(size>16384)throw new ApiError(413,'Request too large');chunks.push(chunk)}
  try{let value=JSON.parse(Buffer.concat(chunks).toString());if(!value||Array.isArray(value)||typeof value!=='object')throw new Error();return value}catch{throw new ApiError(400,'Invalid JSON object')}
}
export function makeServer(store=createStore()){
  return createServer(async(req,res)=>{
    function send(status,data){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data))}
    try{
      const url=new URL(req.url,'http://localhost'),s=url.pathname.split('/').filter(Boolean),method=req.method;
      if(method==='GET'&&url.pathname==='/health')return send(200,{status:'ok'});
      if(method==='GET'&&url.pathname==='/products')return send(200,{products:store.products()});
      if(method==='POST'&&url.pathname==='/carts')return send(201,store.createCart());
      if(s[0]==='carts'&&s.length===2&&method==='GET')return send(200,store.viewCart(s[1]));
      if(s[0]==='carts'&&s[2]==='items'&&s.length===4&&method==='PUT'){let body=await readJson(req);return send(200,store.setItem(s[1],s[3],body.quantity))}
      if(s[0]==='carts'&&s[2]==='checkout'&&s.length===3&&method==='POST'){let result=store.checkout(s[1],req.headers['idempotency-key']);return send(result.duplicate?200:201,result)}
      if(s[0]==='orders'&&s.length===2&&method==='GET')return send(200,store.getOrder(s[1]));
      return send(404,{error:'Not found'});
    }catch(error){if(!res.headersSent)send(error instanceof ApiError?error.status:500,{error:error instanceof ApiError?error.message:'Unexpected server error'})}
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const port=Number(process.env.PORT||3000);makeServer().listen(port,'127.0.0.1',()=>console.log('API running on http://127.0.0.1:'+port));
}
