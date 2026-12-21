import {Controller,Get,Param,Query,ParseUUIDPipe,NotFoundException,BadRequestException} from '@nestjs/common';
import {IsOptional,IsIn,IsDateString} from 'class-validator';
import {CurrentUser} from '../common/decorators/current-user.decorator.js';
import {Roles} from '../common/decorators/roles.decorator.js';
import {UserRole, Prisma} from '../generated/prisma/client.js';
import {PrismaService} from '../prisma/prisma.service.js';
class Period{
 @IsOptional() @IsIn(['7','30','90']) days?:string;
 @IsOptional() @IsDateString() from?:string;
 @IsOptional() @IsDateString() to?:string;
}
export function range(q:Period){
 const to=q.to?new Date(q.to):new Date();
 if(q.to?.length===10)to.setUTCHours(23,59,59,999);
 const from=q.from?new Date(q.from):new Date(to.getTime()-(Number(q.days??30)-1)*86400000);
 from.setUTCHours(0,0,0,0);
 if(from>to||to.getTime()-from.getTime()>366*86400000)throw new BadRequestException('Invalid period, maximum 366 days');
 return {gte:from,lte:to};
}
@Controller('candidate/statistics')
@Roles(UserRole.CANDIDATE)
export class StatisticsController{
 constructor(private readonly db:PrismaService){}
 @Get()
 all(@CurrentUser() u:{sub:string},@Query() q:Period){return this.summary(u.sub,q)}
 @Get('resumes/:id')
 one(@CurrentUser() u:{sub:string},@Query() q:Period,@Param('id',ParseUUIDPipe) id:string){return this.summary(u.sub,q,id)}
 async summary(userId:string,q:Period,id?:string){
 const period=range(q);
 if(id&&!await this.db.resume.findFirst({where:{id,userId},select:{id:true}}))throw new NotFoundException();
 const where:Prisma.ResumeViewWhereInput={resume:{userId},...(id?{resumeId:id}:{}),viewedAt:period};
 const application:Prisma.ApplicationWhereInput={candidateId:userId,...(id?{resumeId:id}:{})};
 const [views,applications,interviews,offers]=await Promise.all([
 this.db.resumeView.findMany({where,select:{employerId:true,viewedAt:true}}),
 this.db.application.count({where:{...application,appliedAt:period}}),
 this.db.application.count({where:{...application,statusHistory:{some:{toStatus:'INTERVIEW',createdAt:period}}}}),
 this.db.application.count({where:{...application,statusHistory:{some:{toStatus:'OFFER',createdAt:period}}}})
 ]);
 const daily:Record<string,number>={};
 for(let day=new Date(period.gte);day<=period.lte;day.setUTCDate(day.getUTCDate()+1))daily[day.toISOString().slice(0,10)]=0;
 for(const v of views)daily[v.viewedAt.toISOString().slice(0,10)]++;
 return {from:period.gte,to:period.lte,views:views.length,organizations:new Set(views.map(v=>v.employerId)).size,applications,interviews,offers,daily};
 }
}
