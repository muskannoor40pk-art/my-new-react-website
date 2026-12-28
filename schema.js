// field: "name:type" (text|long|date|number|email|url|ref=table) or "name:A|B|C". Add a field here and it appears everywhere.
const t=(key,label,fields)=>({key,label,fields:fields.split(',').map(s=>{const [name,type='text']=s.trim().split(':');
 return {name,type:type.includes('|')?'select':type.split('=')[0],options:type.includes('|')?type.split('|'):null,ref:type.split('=')[1]}})})
const ST='status:Pending|In Progress|Completed', PR='priority:Low|Medium|High|Urgent'
export const modules=[
['Personal',[t('personal','Records','title,kind:Task|Goal|Activity|Note|Event|Reminder|Document,date:date,'+ST+',notes:long')]],
['Leads & CRM',[t('leads','Leads','name,company,contact_person,email:email,phone,website:url,country,category,source,status:New Lead|Contacted|Interested|Follow-up|Meeting Scheduled|Negotiation|Converted|Rejected,follow_up:date,communication:long,notes:long')]],
['Clients',[t('clients','Clients','name,company,email:email,phone,status:Active|Potential|Inactive,requirements:long,agreement,communication:long,notes:long')]],
['Projects',[t('projects','Projects','title,client:ref=clients,category,budget:number,start_date:date,deadline:date,status:Planning|In Progress|On Hold|Completed|Cancelled,progress:number,description:long,requirements:long')]],
['Freelancing',[t('freelance','Opportunities','title,platform:Upwork|Fiverr|LinkedIn|Direct,status:Saved|Applied|Replied|Interview|Won|Lost,applied_on:date,follow_up:date,interview:date,amount:number,response:long')]],
['Digital marketing',[t('accounts','Social accounts','name,platform:Facebook|Instagram|LinkedIn|TikTok,url:url,notes:long'),t('content','Content calendar','title,platform:Facebook|Instagram|LinkedIn|TikTok,date:date,status:Idea|Scheduled|Posted,engagement:number,notes:long'),t('campaigns','Campaigns','name,platform,budget:number,start_date:date,end_date:date,results:long')]],
['Proposals',[t('proposals','Proposals','title,client:ref=clients,service,scope:long,cost:number,timeline,terms:long,status:Draft|Sent|Accepted|Rejected,date:date')]],
['Finance',[t('finance','Transactions','title,type:Income|Expense,scope:Business|Personal,category,amount:number,date:date,payment:Paid|Pending,method:Cash|Bank|Easypaisa|JazzCash|Payoneer|Other,client:ref=clients,project:ref=projects,notes:long')]],
['Subscriptions',[t('subscriptions','Subscriptions','name,provider,category,cost:number,cycle:Monthly|Yearly,start_date:date,renewal_date:date,expiry_date:date,payment:Paid|Pending,notes:long')]],
['Services & portfolio',[t('services','Services','name,price:number,technology,description:long'),t('portfolio','Portfolio','title,client:ref=clients,technologies,screenshot_url:url,description:long')]],
['Documents',[t('documents','Document records','title,category,tags,file_path,date:date,description:long')]],
['Courses & training',[t('courses','Courses','title,category,duration,fee:number,description:long'),t('batches','Batches','name,course:ref=courses,trainer,schedule,start_date:date'),t('students','Students','name,batch:ref=batches,phone,fee_paid:number,attendance_percent:number,completion:Enrolled|Completed|Left'),t('assignments','Assignments','title,batch:ref=batches,due_date:date,'+ST)]],
['Tasks',[t('tasks','Tasks','title,category,'+PR+',start_date:date,due_date:date,'+ST+',description:long')]],
]
export const tables=modules.flatMap(m=>m[1])
