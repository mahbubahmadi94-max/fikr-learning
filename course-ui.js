(function(){
"use strict";
let selected=0,passed=false;
const $=id=>document.getElementById(id);
const en=()=>document.documentElement.lang==="en";
const copy=(ps,english)=>en()?english:ps;
let profile=null,level="",lessons=[],completed=[];
function render(){
 const list=$("courseLessons"),view=$("courseLessonView");
 if(!list||!view)return;
 $("courseIntro").textContent=copy("دا ستا د ارزول شوې کچې منظم کورس دی. تشریح ولوله، بېلګې وګوره او د هر درس لنډه ازموینه بریالۍ کړه، څو بل درس خلاص شي.","A structured course for your assessed level. Study the explanation, review examples and pass each lesson check to unlock the next lesson.");
 $("courseProgressText").textContent=copy(completed.length+" له "+lessons.length+" درسونه بشپړ شوي",completed.length+" of "+lessons.length+" lessons completed");
 const pct=Math.round(completed.length/Math.max(lessons.length,1)*100);
 $("courseProgressPct").textContent=pct+"%";$("courseProgressBar").style.width=pct+"%";
 list.innerHTML="";
 lessons.forEach((lesson,index)=>{
  const unlocked=index===0||completed.includes("lesson-"+(index-1)),done=completed.includes("lesson-"+index);
  const b=document.createElement("button");b.type="button";b.className="course-lesson"+(selected===index?" active":"");b.disabled=!unlocked;
  const title=document.createElement("b");title.textContent=copy("درس "+(index+1)+": "+lesson.title[1],"Lesson "+(index+1)+": "+lesson.title[0]);b.appendChild(title);
  const small=document.createElement("small");small.textContent=done?copy("بشپړ شوی","Completed"):unlocked?copy("چمتو دی","Available"):copy("لومړی مخکینی درس بشپړ کړه","Complete the previous lesson first");b.appendChild(small);
  b.addEventListener("click",()=>{selected=index;passed=false;render();});list.appendChild(b);
 });
 showLesson();
}
function showLesson(){
 const lesson=lessons[selected];if(!lesson)return;
 const view=$("courseLessonView");view.classList.remove("hidden");view.innerHTML="";
 const heading=document.createElement("h3");heading.textContent=copy(lesson.title[1],lesson.title[0]);view.appendChild(heading);
 const goal=document.createElement("p");goal.textContent=copy("د زده‌کړې موخه: "+lesson.goal[1],"Learning goal: "+lesson.goal[0]);view.appendChild(goal);
 const explanation=document.createElement("p");explanation.textContent=copy(lesson.explain[1],lesson.explain[0]);view.appendChild(explanation);
 const examples=document.createElement("div");examples.className="course-examples";lesson.examples.forEach(x=>{const p=document.createElement("p");p.textContent=x;examples.appendChild(p);});view.appendChild(examples);
 const question=document.createElement("h4");question.textContent=copy(lesson.task[1],lesson.task[0]);view.appendChild(question);
 const feedback=document.createElement("p");feedback.className="course-feedback";feedback.id="courseFeedback";
 lesson.choices[en()?0:1].forEach((choice,index)=>{
  const b=document.createElement("button");b.type="button";b.className="course-option";b.textContent=choice;
  b.addEventListener("click",()=>{
   view.querySelectorAll(".course-option").forEach(x=>x.disabled=true);
   if(index===lesson.correct){
    passed=true;b.classList.add("correct");feedback.textContent=copy("سم ځواب. "+lesson.why[1],"Correct. "+lesson.why[0]);
    const finish=document.createElement("button");finish.type="button";finish.className="primary course-done";finish.textContent=completed.includes("lesson-"+selected)?copy("درس بشپړ شوی","Lesson completed"):copy("درس بشپړ کړه او بل خلاص کړه","Complete lesson and unlock next");finish.disabled=completed.includes("lesson-"+selected);finish.addEventListener("click",complete);view.appendChild(finish);
   }else{
    b.classList.add("wrong");feedback.textContent=copy("دا ځواب سم نه دی. تشریح بیا ولوله او بیا هڅه وکړه.","Not quite. Review the explanation and try again.");
    const retry=document.createElement("button");retry.type="button";retry.className="primary";retry.textContent=copy("بیا هڅه وکړه","Try again");retry.addEventListener("click",()=>{passed=false;showLesson();});view.appendChild(retry);
   }
  });view.appendChild(b);
 });
 view.appendChild(feedback);
}
async function complete(){
 if(!passed)return;
 const key="lesson-"+selected;if(!completed.includes(key))completed.push(key);
 profile.courseProgress=profile.courseProgress||{};profile.courseProgress[level]={completed,updatedAt:new Date().toISOString()};
 const feedback=$("courseFeedback");
 try{
  if(!window.fikrSaveCourseProgress)throw new Error("Cloud save unavailable");
  await window.fikrSaveCourseProgress(level,completed);
  feedback.textContent=copy("پرمختګ خوندي شو؛ بل درس خلاص شو.","Progress saved. The next lesson is now unlocked.");
 }catch(error){console.error("Course progress save failed",error);feedback.textContent=copy("درس په دې ناسته کې بشپړ شو، خو آنلاین ثبت نه شو. بیا ننوتل وازمویه.","Completed for this session, but cloud saving failed. Please sign in again.");}
 render();
}
function init(assessedLevel,student){
 level=assessedLevel;profile=student||{};lessons=window.FikrCurriculum?.levels?.[level]||[];
 completed=Array.isArray(profile.courseProgress?.[level]?.completed)?profile.courseProgress[level].completed:[];
 selected=Math.min(selected,Math.max(lessons.length-1,0));render();
}
window.FikrCourseUI={render:()=>render(),init};
})();