import {inspect,scan} from './rush.mjs'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
const r={km:2,min:5,cps:[{n:'A',la:12,lo:77},{n:'B',la:12.01,lo:77}],segs:[{m:{km:2,p:[[12,77],[12.01,77]]},b:null}]}
assert.deepEqual(inspect(r),[])
assert.equal(scan({'a-b':r}).issues[0].route,'b-a')
assert.match(inspect({...r,km:4})[0],/distance/)
assert.match(inspect({...r,segs:[{...r.segs[0],b:{km:1,p:[[100,0],[0,0]]}}]})[0],/back: invalid/)
assert.match(inspect({...r,cps:r.cps.slice(1)})[0],/checkpoints/)
const request=(id,method,params={})=>JSON.stringify({jsonrpc:'2.0',id,method,params})
const run=spawnSync(process.execPath,['rush.mjs'],{encoding:'utf8',input:[
request(1,'initialize',{protocolVersion:'2025-03-26',clientInfo:{name:'test',version:'1'},capabilities:{}}),
request(undefined,'notifications/initialized'),request(2,'tools/list'),
request(3,'tools/call',{name:'scan_routes',arguments:{}}),
request(4,'tools/call',{name:'inspect_route',arguments:{route:'jayanagar-indiranagar'}}),
request(5,'tools/call',{name:'inspect_route',arguments:{route:'unknown'}})
].join('\n')+'\n'})
assert.equal(run.status,0,run.stderr)
const [init,list,summary,trip,bad]=run.stdout.trim().split('\n').map(s=>JSON.parse(s).result)
assert.ok(init.capabilities.tools)
assert.equal(list.tools.length,2)
assert.equal(JSON.parse(summary.content[0].text).expected,210)
assert.ok(JSON.parse(trip.content[0].text).km>0)
assert.equal(bad.isError,true)
console.log('PASS: fallback, missing reverse, distance mismatch, invalid back road, checkpoint loss, MCP handshake, discovery, scan, inspection and unknown route')
console.log(trip.content[0].text)
