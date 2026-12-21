(function(){
"use strict";
let selected=0,student={},completed=[];
const aiHistory=new Map();
const $=id=>document.getElementById(id);
const en=()=>document.documentElement.lang==="en";
const copy=(ps,english)=>en()?english:ps;
const digits=value=>en()?String(value):String(value).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
const sections=[
 ["objective","موخه","Learning goal"],["vocabulary","لغتونه او ژبه","Vocabulary"],["explanation","تشریح او بېلګې","Explanation and examples"],["dialogue","مکالمه","Dialogue"],["listening","اورېدل","Listening"],["reading","لوستل","Reading"],["speaking","خبرې کول","Speaking"],["homework","کورنۍ دنده","Homework"]
];
function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function render(){
 const catalog=window.FikrCurriculum,list=$("courseLessons"),view=$("courseLessonView");
 if(!catalog||!list||!view)return;
 const lessons=catalog.lessons||[];
 $("lessonsHeading").textContent=copy("د انګلیسي لومړی صنف: Beginner 1","English Course 1: Beginner 1");
 $("lessonsStatus").textContent=copy("۱۲ اونۍ · ۴۸ درسونه","12 weeks · 48 lessons");
 $("courseIntro").textContent=copy("دا د فکر د انګلیسي لومړي صنف منظم نصاب دی. هر درس په ترتیب بشپړ کړه؛ موخه، لغتونه، تشریح، مکالمه، اورېدل، لوستل، خبرې او کورنۍ دنده ترسره کړه.","Fikr’s structured first English course. Complete each lesson in order: goals, vocabulary, explanation, dialogue, listening, reading, speaking and homework.");
 $("courseProgressText").textContent=copy(digits(completed.length)+" له "+digits(lessons.length)+" درسونه بشپړ شوي",completed.length+" of "+lessons.length+" lessons completed");
 const pct=Math.round(completed.length/Math.max(lessons.length,1)*100);
 $("courseProgressPct").textContent=digits(pct)+(en()?"%":"٪");$("courseProgressBar").style.width=pct+"%";
 list.innerHTML="";
 lessons.forEach((lesson,index)=>{
  const done=completed.includes(lesson.id),unlocked=index===0||completed.includes(lessons[index-1].id);
  const b=node("button","course-lesson"+(selected===index?" active":""),"");
  b.type="button";b.disabled=!unlocked;
  b.appendChild(node("b","",copy("درس "+lesson.id+": "+lesson.title,"Lesson "+lesson.id+": "+lesson.title)));
  b.appendChild(node("small","",done?copy("بشپړ شوی","Completed"):unlocked?copy("پیل ته چمتو","Available"):copy("لومړی مخکینی درس بشپړ کړه","Complete the previous lesson first")));
  b.addEventListener("click",()=>{selected=index;render();});
  list.appendChild(b);
 });
 showLesson();
}
function showLesson(){
 const lesson=window.FikrCurriculum?.lessons?.[selected],view=$("courseLessonView");
 if(!lesson||!view)return;
 view.innerHTML="";view.classList.remove("hidden");
 view.appendChild(node("h3","",copy("درس "+lesson.id+": "+lesson.title,"Lesson "+lesson.id+": "+lesson.title)));
 sections.forEach(([key,ps,enLabel])=>{
  if(!lesson[key])return;
  const section=node("section","course-book-section");
  section.appendChild(node("h4","",copy(ps,enLabel)));
  section.appendChild(node("p","",lesson[key]));
  view.appendChild(section);
 });
 const assessment=node("section","course-book-section course-assessment-note");
 assessment.appendChild(node("h4","",copy("د زده‌کړې کتنه","Lesson check")));
 assessment.appendChild(node("p","",copy("د دې درس پنځه ارزونې پوښتنې له استاد سره په خپلواکه توګه ځواب کړه. د ځوابونو لارښود یوازې د استاد په جلا کتابچه کې دی.","Answer the five lesson-check questions independently with your teacher. The answer guide is kept in the separate teacher book.")));
 view.appendChild(assessment);
 const chat=node("section","course-ai");
 chat.appendChild(node("h4","",copy("ستاسو شخصي AI ښوونکی","Your personal AI teacher")));
 chat.appendChild(node("p","course-ai-intro",copy("له ښوونکي څخه د دې درس په اړه پوښتنه وکړه. هغه به ستا پوهه هم وازمويي.","Ask your teacher about this lesson. The teacher will also check your understanding.")));
 const transcript=node("div","course-ai-transcript");transcript.setAttribute("aria-live","polite");
 const history=aiHistory.get(lesson.id)||[];
 history.forEach(item=>{const line=node("p",item.role==="user"?"course-ai-user":"course-ai-answer",item.text);transcript.appendChild(line);});
 chat.appendChild(transcript);
 const question=node("textarea","course-ai-input");question.rows=3;question.maxLength=4000;question.placeholder=copy("خپله پوښتنه دلته ولیکه...","Write your question here...");
 question.setAttribute("aria-label",copy("له AI ښوونکي پوښتنه","Ask the AI teacher"));
 chat.appendChild(question);
 const send=node("button","primary course-ai-send",copy("ښوونکي ته واستوه","Send to teacher"));send.type="button";
 const aiStatus=node("p","course-feedback course-ai-status","");aiStatus.setAttribute("role","status");
 send.addEventListener("click",async()=>{
  const message=question.value.trim();if(!message)return;
  if(!window.fikrAskAI){aiStatus.textContent=copy("AI ښوونکی لا نه دی نښلول شوی.","The AI teacher is not connected yet.");return;}
  send.disabled=true;question.disabled=true;aiStatus.textContent=copy("ښوونکی ځواب چمتو کوي...","The teacher is preparing an answer...");
  const conversation=aiHistory.get(lesson.id)||[];
  conversation.push({role:"user",text:message});aiHistory.set(lesson.id,conversation);
  const userLine=node("p","course-ai-user",message);transcript.appendChild(userLine);question.value="";
  try{
   const answer=await window.fikrAskAI({message,history:conversation.slice(-10),lesson:{title:lesson.title,objective:lesson.objective,vocabulary:lesson.vocabulary,explanation:lesson.explanation,dialogue:lesson.dialogue,reading:lesson.reading,speaking:lesson.speaking}});
   conversation.push({role:"assistant",text:answer});aiHistory.set(lesson.id,conversation.slice(-10));
   transcript.appendChild(node("p","course-ai-answer",answer));aiStatus.textContent=copy("ځواب ترلاسه شو. که لا هم پوښتنه لرې، دوام ورکړه.","Answer received. Ask another question whenever you need.");
  }catch(error){conversation.pop();aiHistory.set(lesson.id,conversation);aiStatus.textContent=error.message||copy("اړیکه ناکامه شوه؛ بیا هڅه وکړه.","Connection failed. Please try again.");}
  finally{send.disabled=false;question.disabled=false;}
 });
 chat.appendChild(send);chat.appendChild(aiStatus);view.appendChild(chat);
 const done=completed.includes(lesson.id);
 const action=node("button","primary course-done",done?copy("دا درس بشپړ شوی","Lesson completed"):copy("درس بشپړ کړه او بل درس خلاص کړه","Complete lesson and unlock next"));
 action.type="button";action.disabled=done;
 action.addEventListener("click",completeCurrent);
 view.appendChild(action);
 const status=node("p","course-feedback","");status.id="courseFeedback";view.appendChild(status);
}
async function completeCurrent(){
 const lesson=window.FikrCurriculum.lessons[selected];
 if(!lesson||completed.includes(lesson.id))return;
 completed=[...completed,lesson.id].sort((a,b)=>a-b);
 const status=$("courseFeedback");
 try{
  if(!window.fikrSaveCourseProgress)throw new Error("Cloud save unavailable");
  await window.fikrSaveCourseProgress("beginner1",completed);
  student.courseProgress=student.courseProgress||{};
  student.courseProgress.beginner1={completed};
 }catch(error){
  completed=completed.filter(id=>id!==lesson.id);
  console.error("Beginner 1 progress save failed",error);
  render();
  const message=$("courseFeedback");if(message)message.textContent=copy("پرمختګ آنلاین ثبت نه شو. انټرنېټ او خپل حساب وګوره؛ بیا هڅه وکړه.","Progress could not be saved. Check your connection and sign-in, then try again.");
  window.fikrRenderProgress?.();
  return;
 }
 render();
 const message=$("courseFeedback");if(message)message.textContent=copy("پرمختګ دې خوندي شو؛ راتلونکی درس خلاص شو.","Progress saved. The next lesson is unlocked.");
 window.fikrRenderProgress?.();
}
function init(profile){
 student=profile||{};
 const saved=student.courseProgress?.beginner1?.completed;
 completed=Array.isArray(saved)?saved.filter(id=>Number.isInteger(id)&&id>=1&&id<=48):[];
 selected=Math.min(selected,47);
 render();
}
function summary(){return {completed:completed.length,total:48,percent:Math.round(completed.length/48*100)};}
window.FikrCourseUI={init,render,summary};
})();