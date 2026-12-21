import {it,expect,vi} from 'vitest';
import {StatisticsController,range} from './statistics.controller.js';
it('rejects reversed dates',()=>expect(()=>range({from:'2026-12-20',to:'2026-12-01'})).toThrow());
it('rejects another candidate resume before reading statistics',async()=>{
 const findMany=vi.fn();
 const service=new StatisticsController({resume:{findFirst:async()=>null},resumeView:{findMany}} as never);
 await expect(service.summary('owner',{},'foreign')).rejects.toMatchObject({status:404});
 expect(findMany).not.toHaveBeenCalled();
});
it('counts organizations uniquely and fills days without views',async()=>{
 const findMany=vi.fn().mockResolvedValue([{employerId:'one',viewedAt:new Date('2026-12-01')},{employerId:'one',viewedAt:new Date('2026-12-01T10:00:00Z')}]);
 const service=new StatisticsController({resumeView:{findMany},application:{count:async()=>0}} as never);
 const result=await service.summary('owner',{from:'2026-12-01',to:'2026-12-02'});
 expect(result.organizations).toBe(1);
 expect(result.daily).toEqual({'2026-12-01':2,'2026-12-02':0});
 expect(findMany.mock.calls[0][0].where.resume).toEqual({userId:'owner'});
});
