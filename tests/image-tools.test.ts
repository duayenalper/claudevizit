import {describe,it,expect} from 'vitest'
import {animated,dimensions,formatBytes,extension,targetMet,limits,transformImage,inspectImage} from '../src/services/image-tools'
import {imageFormat,checkImage} from '../src/services/image-decode'
describe('P13 shared image contracts',()=>{
 it('keeps aspect ratio and validates dimensions',()=>{
  expect(dimensions({width:4000,height:3000},{mode:'percent',value:50})).toEqual({width:2000,height:1500})
  expect(dimensions({width:4000,height:3000},{mode:'long',value:1200})).toEqual({width:1200,height:900})
  expect(dimensions({width:200,height:100},{mode:'dimensions',width:100,height:100,keepRatio:true})).toEqual({width:100,height:50})
  expect(dimensions({width:200,height:100},{mode:'dimensions',width:100,height:100,keepRatio:false})).toEqual({width:100,height:100})
  for(const value of [0,-1,Infinity,10000])expect(()=>dimensions({width:4000,height:3000},{mode:'long',value})).toThrow('dimensions')
 })
 it('uses byte truth rather than estimated size',()=>{
  expect(formatBytes(1000000)).toBe('1.00 MB')
  expect(formatBytes(50000)).toBe('50.0 KB')
  expect(targetMet(1001,1000)).toBe(false);expect(targetMet(1000,1000)).toBe(true)
  expect(extension('image/jpeg')).toBe('jpg');expect(limits.attempts).toBe(18)
 })
 it('rejects invalid input and recognizes actual signatures',async()=>{
  expect(()=>checkImage(new File([],'empty.png'))).toThrow('size')
  expect(()=>imageFormat(new Uint8Array([1,2,3]))).toThrow('format')
  await expect(inspectImage(new File(['bad'],'bad.png',{type:'image/png'}))).rejects.toThrow('format')
 })
 it('detects APNG/WebP animation container flags',()=>{
  const png=new Uint8Array(32);png.set([137,80,78,71],0);png.set([0,0,0,8,97,99,84,76],8)
  expect(animated(png,'png')).toBe(true)
  const webp=new Uint8Array(30);webp.set(new TextEncoder().encode('RIFF0000WEBPVP8X'),0);webp[16]=10;webp[20]=2
  expect(animated(webp,'webp')).toBe(true)
 })
 it('honors cancellation before decoding',async()=>{
  const c=new AbortController();c.abort()
  await expect(transformImage(new File(['bad'],'bad.png'),{mime:'image/png',quality:.8,resize:{mode:'original'},rotation:0,background:'#ffffff'},c.signal)).rejects.toMatchObject({name:'AbortError'})
 })
})
