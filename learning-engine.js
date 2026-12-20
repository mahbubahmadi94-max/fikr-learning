(function(){
"use strict";
const levels=["Pre-A1","A1","A2","B1","B2","C1","C2"];
const bank={
grammar:[
{q:"Choose the correct sentence.",ps:"سمه جمله وټاکه.",a:["She walk to school.","She walks to school.","She walking to school."],ap:["هغه ښوونځي ته پلې ځي.","هغه ښوونځي ته پلې ځي (ناسمه بڼه).","هغه ښوونځي ته روانه ده."],c:1},
{q:"Yesterday, we ___ a new teacher.",ps:"Yesterday, we ___ a new teacher.",a:["meet","met","meeting"],ap:["meet","met","meeting"],c:1},
{q:"If I ___ more time, I would travel.",ps:"If I ___ more time, I would travel.",a:["have","had","will have"],ap:["have","had","will have"],c:1},
{q:"By the time we arrived, the film ___.",ps:"By the time we arrived, the film ___.",a:["has started","had started","starts"],ap:["has started","had started","starts"],c:1},
{q:"Which sentence is correct?",ps:"کومه جمله سمه ده؟",a:["Had I known, I would have called.","If I would know, I called.","Had I knew, I will call."],ap:["Had I known, I would have called.","If I would know, I called.","Had I knew, I will call."],c:0},
{q:"Choose the most precise construction.",ps:"تر ټولو دقیقه جمله وټاکه.",a:["No sooner had she arrived than it began to rain.","No sooner she arrived when it began raining.","No sooner had she arrive than rain began."],ap:["No sooner had she arrived than it began to rain.","No sooner she arrived when it began raining.","No sooner had she arrive than rain began."],c:0}
],
vocabulary:[
{q:"What does “big” mean?",ps:"د “big” کلمه څه معنا لري؟",a:["Large","Small","Late"],ap:["لوی","کوچنی","ناوخته"],c:0},
{q:"What does “rapid” mean?",ps:"د “rapid” کلمه څه معنا لري؟",a:["Fast","Quiet","Expensive"],ap:["چټک","غلی","ګران بیه"],c:0},
{q:"Choose the closest meaning of “reliable”.",ps:"د “reliable” کلمې نږدې معنا وټاکه.",a:["Can be trusted","Very famous","Hard to find"],ap:["د باور وړ","ډېر مشهور","موندل یې سخت وي"],c:0},
{q:"What does “reluctant” mean?",ps:"د “reluctant” کلمه څه معنا لري؟",a:["Unwilling or hesitant","Very excited","Completely certain"],ap:["زړه نا زړه یا ناخوښ","ډېر خوشحاله","بشپړ ډاډه"],c:0},
{q:"What does “mitigate” mean?",ps:"د “mitigate” کلمه څه معنا لري؟",a:["Make less severe","Make visible","Repeat exactly"],ap:["شدت کمول","ښکاره کول","عیناً تکرارول"],c:0},
{q:"Choose the closest meaning of “ubiquitous”.",ps:"د “ubiquitous” کلمې نږدې معنا وټاکه.",a:["Present everywhere","Rarely useful","Short-lived"],ap:["هر ځای موجود","ډېر کم ګټور","لنډمهالی"],c:0}
],
reading:[
{q:"Read: “Ali has a red bag.” What colour is the bag?",ps:"ولوله: “Ali has a red bag.” د بکس رنګ څه دی؟",a:["Blue","Red","Green"],ap:["آبي","سور","شین"],c:1},
{q:"Sara missed the bus, so she walked. Why did she walk?",ps:"سارا بس له لاسه ورکړ، نو پلې ولاړه. ولې؟",a:["She missed the bus.","The bus was full.","She wanted exercise."],ap:["بس ترې پاتې شو.","بس ډک و.","هغې ورزش غوښت."],c:0},
{q:"Although it rained, the match continued. What happened?",ps:"باران ورېده، خو لوبه روانه وه. څه پېښ شول؟",a:["The match stopped.","It continued despite rain.","The rain stopped first."],ap:["لوبه ودرېده.","له باران سره سره روانه وه.","لومړی باران ودرېد."],c:1},
{q:"The device is compact, but its battery lasts all day. What is emphasised?",ps:"وسیله کوچنۍ ده، خو بیټرۍ یې ټوله ورځ چلېږي. پر څه ټینګار شوی؟",a:["Its large size","Long battery life","Difficult operation"],ap:["لوی اندازه","د بیټرۍ اوږد دوام","ستونزمن کارول"],c:1},
{q:"The report qualifies its conclusion because the sample was small. Why?",ps:"راپور خپله پایله محدوده بولي، ځکه نمونه کوچنۍ وه. ولې؟",a:["The evidence may not represent everyone.","The result was certainly false.","The study had no question."],ap:["شواهد ښايي د ټولو استازیتوب ونه کړي.","پایله حتماً ناسمه وه.","څېړنه پوښتنه نه لرله."],c:0},
{q:"The author concedes one limitation before defending the broader claim. What is the function?",ps:"لیکوال د خپل عمومي نظر له دفاع مخکې یوه نیمګړتیا مني. موخه یې څه ده؟",a:["To abandon the argument","To acknowledge a counterpoint","To introduce an unrelated topic"],ap:["له استدلاله لاس اخیستل","د مخالف دلیل منل","نااړوند موضوع پیلول"],c:1}
]};
function createSession(){
 return {answers:[],current:null,levels:{grammar:1,vocabulary:1,reading:1},seen:{grammar:[],vocabulary:[],reading:[]},stats:{grammar:{correct:0,total:0,highest:1},vocabulary:{correct:0,total:0,highest:1},reading:{correct:0,total:0,highest:1}},done:false};
}
function next(session){
 if(session.done||session.answers.length>=12)return null;
 const keys=["grammar","vocabulary","reading"];
 const skill=keys[session.answers.length%3],level=Math.max(1,Math.min(6,session.levels[skill]));
 const q=bank[skill][level-1];
 session.current={skill,level,q};return session.current;
}
function answer(session,index){
 if(!session.current||session.done)throw new Error("No active question");
 const {skill,level,q}=session.current;
 if(!Number.isInteger(index)||index<0||index>=q.a.length)throw new Error("Invalid answer");
 const correct=index===q.c,st=session.stats[skill];st.total++;if(correct)st.correct++;
 session.seen[skill].push(level);
 session.levels[skill]=Math.max(1,Math.min(6,level+(correct?1:-1)));
 st.highest=Math.max(st.highest,correct?level:Math.max(1,level-1));
 session.answers.push({skill,level,answer:index,correct});
 session.current=null;
 if(session.answers.length>=12)session.done=true;
 return {correct,finished:session.done};
}
function result(session){
 const skillValues=Object.values(session.stats).map(s=>s.highest);
 const ordered=skillValues.slice().sort((a,b)=>a-b);
 const median=ordered[1]||1;
 const names=["Pre-A1","A1","A2","B1","B2","C1","C2"];
 const level=names[median-1]||"Pre-A1";
 const skills={};
 for(const [key,s] of Object.entries(session.stats))skills[key]={correct:s.correct,total:s.total,estimatedLevel:names[s.highest-1]||"Pre-A1"};
 return {level,skills,answers:session.answers.slice(),score:session.stats.grammar.correct+session.stats.vocabulary.correct+session.stats.reading.correct,total:session.answers.length,method:"adaptive-three-skill-screen-v1",limitations:["Listening has not been directly assessed.","Speaking has not been directly assessed.","Writing has not been directly assessed.","This is an indicative learning placement, not a CEFR certificate."]};
}
window.FikrDiagnostic={levels,createSession,next,answer,result};
})();