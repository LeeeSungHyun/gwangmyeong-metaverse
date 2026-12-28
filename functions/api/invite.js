const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function onRequestPost({request,env}){
 const expected=env.INVITE_TOKEN;
 if(typeof expected!=='string'||expected.length<32)return json({ok:false,error:'초대 기능이 아직 설정되지 않았습니다.'},503);
 let body;
 try{body=await request.json()}catch{return json({ok:false},400)}
 const supplied=typeof body?.token==='string'?body.token:'';
 if(supplied.length!==expected.length||supplied!==expected)return json({ok:false},403);
 return json({ok:true});
}
export async function onRequest({request}){
 if(request.method!=='POST')return new Response('Method not allowed',{status:405,headers:{Allow:'POST'}});
 return onRequestPost({request,env:{}});
}
