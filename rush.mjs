import {readFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {homedir} from 'node:os'

function load(){
  const file=process.env.RUSH_DATA || resolve(homedir(),'Desktop/Bangalore Rush 3D/js/routes-data.js')
  const raw=readFileSync(file,'utf8').split('window.BLR_ROUTES = ')[1]
  return JSON.parse(raw.trim().replace(/;$/,''))
}
const positive=x=>Number.isFinite(x)&&x>0
const point=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=90&&Math.abs(p[1])<=180
export function inspect(r){
  const errors=[]
  if(!positive(r?.km)||!positive(r?.min))errors.push('Invalid distance or duration')
  if(!Array.isArray(r?.cps)||r.cps.length<2||r.cps.some(c=>!c?.n||!point([c.la,c.lo])))errors.push('Invalid checkpoints')
  if(!Array.isArray(r?.segs)||!r.segs.length)return [...errors,'Missing segments']
  if(r.segs.length+1!==r.cps?.length)errors.push('Checkpoint count should equal segment count plus one')
  let sum=0
  for(const [i,s] of r.segs.entries()){
    sum+=s?.m?.km
    for(const [key,name] of [['m','main'],['b','back']]){
      const road=s?.[key], label='Segment '+(i+1)+' '+name
      if(key==="b" && road==null)continue
      if(!positive(road?.km))errors.push(label+': missing or invalid length')
      if(!Array.isArray(road?.p)||road.p.length<2||!road.p.every(point))errors.push(label+': invalid road geometry')
    }
  }
  if(Math.abs(sum-r.km)>0.051+0.005*r.segs.length)errors.push('Check distance: main roads total '+sum.toFixed(2)+' km vs '+r.km+' km')
  return errors
}
export function scan(routes){
  const ids=new Set(Object.keys(routes).flatMap(k=>k.split('-')))
  const issues=[]
  for(const a of ids)for(const b of ids)if(a!==b){
    const route=a+'-'+b
    const errors=routes[route]?inspect(routes[route]):['Missing route']
    if(errors.length)issues.push({route,errors})
  }
  const expected=ids.size*(ids.size-1)
  return {places:ids.size,expected,passed:expected-issues.length,flagged:issues.length,issues}
}
const tools=[
  {name:'scan_routes',description:'Check every directed trip. Return counts and up to ten flagged routes.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
  {name:'inspect_route',description:'Inspect one trip by ID, e.g. jayanagar-indiranagar. Distances in km.',inputSchema:{type:'object',properties:{route:{type:'string'}},required:['route'],additionalProperties:false}}
]
function call({name,arguments:args={}}){
  const routes=load()
  if(name==='scan_routes'){
    const report=scan(routes)
    return {...report,issues:report.issues.slice(0,10)}
  }
  if(name!=='inspect_route'||typeof args.route!=='string'||!Object.hasOwn(routes,args.route))throw Error('Unknown tool or route')
  const r=routes[args.route]
  return {route:args.route,errors:inspect(r),km:r.km,minutes:r.min,checkpoints:r.cps?.map(c=>c?.n),segments:r.segs?.map(s=>({main:s?.m?.km,back:s?.b?.km}))}
}
function serve(){
  const reply=msg=>console.log(JSON.stringify({jsonrpc:'2.0',...msg}))
  createInterface({input:process.stdin}).on('line',line=>{
    let id=null
    try{
      const req=JSON.parse(line)
      if(req.id===undefined)return
      id=req.id
      let result
      switch(req.method){
        case 'initialize': result={protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'rush-qa',version:'1.0.0'}};break
        case 'ping':result={};break
        case 'tools/list':result={tools};break
        case 'tools/call':
          try{result={content:[{type:'text',text:JSON.stringify(call(req.params))}]}}
          catch(e){result={isError:true,content:[{type:'text',text:e.message}]}}
          break
        default:return reply({id,error:{code:-32601,message:'Method not found'}})
      }
      reply({id,result})
    }catch{reply({id,error:{code:-32700,message:'Parse error'}})}
  })
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==='--scan')console.log(JSON.stringify(scan(load()),null,2))
  else serve()
}
