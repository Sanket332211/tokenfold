// Costs per million tokens. Quality vector order follows tasks below.
export const tasks=['Chat','Classification / extraction','Summarisation','Code generation','RAG / Q&A','Agentic / multi-step'] as const
export const qualities=['Cheapest that works','Good enough is fine','Must stay frontier'] as const
export const tiers=['Basic','Balanced','Frontier']
function model(provider:string,name:string,input:number,output:number,hit:number|null,grades:string,batch=true,write=input){return {provider,name,input,output,hit,grades,batch,write}}
export const models=[
model('OpenAI','GPT-6.3 Astra',8,40,.4,'333333',true,10),
model('OpenAI','GPT-6.2 Sol',2,10,.1,'233222',true,2.5),
model('OpenAI','GPT-6.1 Terra',1,5,.05,'222121',true,1.25),
model('OpenAI','GPT-6 Luna',.1,.5,.01,'121111',true,.125),
model('Anthropic','Claude Fable 5.2',8,40,.2,'333333',true,10),
model('Anthropic','Claude Opus 5.5',4,20,.2,'333333',true,5),
model('Anthropic','Claude Sonnet 5.5',2,10,.1,'233222',true,2.5),
model('Anthropic','Claude Haiku 5.5',.1,.5,.01,'121111',true,.125),
model('Google','Gemini Carbon',4,20,.2,'333333'),
model('Google','Gemini Neon',3,15,.15,'233222'),
model('Google','Gemini Helium',1.5,7.5,.075,'222222'),
model('Google','Gemini Hydrogen',1.5,7.5,.075,'222222'),
model('Mistral','Mistral Large 4',.7,2.1,.07,'222222'),
model('Mistral','Mistral Small 4',.15,.6,null,'122111'),
model('Mistral','Ministral 3B',.1,.1,null,'111111'),
model('DeepSeek','DeepSeek V4 Pro · peak',1.32,3.96,.044,'222322',false),
model('DeepSeek','DeepSeek V4.1 Flash · peak',.3,1.2,.006,'222122',false),
model('Together','Kimi K3.1 Pro',2,10,.2,'222222',false),
model('Together','Muse Spark Open 816B',1.25,4.25,.15,'222121',false),
model('Together','GLM-5.3 Flash',.15,.5,.03,'122111',false)]
export type Model=typeof models[number]
export type Line={model:string,requests:number,input:number,output:number,task:typeof tasks[number],quality:typeof qualities[number],prefix:number,batch:number}
export const find=(name:string)=>models.find(m=>m.name===name)!
export const example:Line={model:models[0].name,requests:100000,input:2400,output:600,task:'Chat',quality:qualities[1],prefix:50,batch:20}
export const sample:Line[]=[example,{...example,model:models[6].name,requests:250000,input:850,output:50,task:tasks[1],prefix:0,batch:90},{...example,model:models[8].name,task:tasks[3],quality:qualities[2],input:12000,batch:0}]
