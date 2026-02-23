require("dotenv").config();
const fs = require("fs");
const path = require("path");
const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionsBitField,
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

// ===== ENV =====
const VOICE_CATEGORY_ID = process.env.VOICE_CATEGORY_ID || null;
const VOICE_AUTO_DELETE_MIN = Number(process.env.VOICE_AUTO_DELETE_MIN || "300");

// ===== 데이터 저장 =====
const DATA_FILE = path.join(__dirname, "inzz_data.json");
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ attendance:{}, streak:{}, last:{}, title:{} },null,2));
}
const load = ()=> JSON.parse(fs.readFileSync(DATA_FILE));
const save = (d)=> fs.writeFileSync(DATA_FILE, JSON.stringify(d,null,2));

// ===== 유틸 =====
const pick = (a)=>a[Math.floor(Math.random()*a.length)];
const today = ()=> new Date(Date.now()+32400000).toISOString().slice(0,10);

function shuffle(arr){
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function mentions(ids){ return ids.map(id=>`<@${id}>`).join(" "); }
function splitIntoTeamCount(memberIds,teamCount){
  const teams=Array.from({length:teamCount},()=>[]);
  memberIds.forEach((id,idx)=>teams[idx%teamCount].push(id));
  return teams;
}

// ===== 멘트 =====
const PRAISE=[ "오늘 콜 미쳤다","운영 센스 좋다","팀 분위기 살렸다","판단력 레전드","리더감 인정",
"멘탈 강철","에임보다 뇌가 좋다","위기관리 장인","숨은 MVP","지금 폼 좋다",
"타이밍 정확","침착 그 자체","안정감 최고","믿고 간다","캐리각",
"판 읽는 눈 있음","팀 중심","집중력 좋다","폼 올라왔다","너랑 하면 편하다"];

const ROAST=[ "오늘 총은 안 맞는데 말은 많다","핑은 찍는데 적 없음","존재감 미니맵에도 없음",
"혼자 다른 게임 중?","에임 자유분방","자신감만 프로","각만 보고 안 쏨","총보다 입 빠름",
"오늘 키보드 문제지?","방금 전략이었지?","뒤는 보는데 앞 못봄","킬욕심 S급 결과 C급",
"사운드 듣고 이해 못함","워밍업 3시간째","총기 스킨이 더 강함","그래도 귀엽다",
"다음판 기대","손은 빠른데 판단 느림","존재감 숨김모드","오늘은 감성 플레이어"];

const MEME=[ "짤: 한판만 더=3시간","짤: 각 본다→각이 나를봄","짤: 즐겜 선언 후 진지모드",
"짤: 팀원 믿는다→혼자감","짤: 마우스가 문제","짤: 이길판인데 왜졌지",
"짤: 나이스! (아무도 안맞춤)","짤: 오늘은 진짜 집중","짤: 멘탈 안터짐(이미터짐)",
"짤: 파밍만 20분","짤: 교전은 남이","짤: 판단은 좋았는데","짤: 내탓아님",
"짤: 적이 잘함","짤: 핑만 찍는중","짤: 전략적 후퇴","짤: 즐겜이다",
"짤: 실력 숨김중","짤: 운없음","짤: 다음판 진짜"];

const MISSIONS=[ "킬하면 감사합니다 외치기","3분 점프금지","핑없이 말로콜",
"첫킬 양보","3분 단독행동금지","킬하면 춤","교전전 카운트",
"힐쓸때 도핑완료","3분 수비플레이","무조건 합류","킬하면 칭찬",
"소리콜5회","아이템양보","무리금지","돌격1회","숨참고집중",
"팀원케어","자신감멘트","위치공유","멘탈유지"];

const PUNISH=[ "다음판 존댓말","나이스 금지","핑10회제한","3분 돌격",
"킬스틸금지","마이크작게","팀칭찬3회","실수인정","판끝총평",
"힐담당","혼자판단금지","채팅금지3분","웃음금지","다음판리더",
"콜많이하기","판분석","킬양보","수비플레이","멘탈잡기","마지막판선언금지"];

const TITLE=[ "전술 설계자","핑의지배자","교전개시자","수비장인","멘탈요새",
"잠재적MVP","조용한실력자","돌격대장","생존전문가","분위기메이커",
"힐마스터","포지션장인","판단력우수","오늘에이스","잠복전문가",
"전장해설가","위험감지센서","전투조율자","집중력괴물","운영천재"];

const JOIN_MSG=[ "🔊 전투력 +1","🔊 분위기 상승","🔊 멘탈 보호막",
"🔊 승률 변수 등장","🔊 텐션 담당 입장","🔊 돌격본능 활성",
"🔊 파밍속도+5","🔊 오늘 캐리각","🔊 전략모드 ON","🔊 한판만더모드",
"🔊 교전확률상승","🔊 마이크테스트30분","🔊 조용히입장","🔊 파티완료",
"🔊 승리기원","🔊 긴장감상승","🔊 집중모드","🔊 변수등장",
"🔊 텐션버프","🔊 오늘도간다"];

// ===== 음성 입장 효과 =====
client.on("voiceStateUpdate",(oldState,newState)=>{
 if(!oldState.channel && newState.channel){
   newState.channel.send?.(`${pick(JOIN_MSG)} <@${newState.id}> 입장`);
 }
});

// ===== READY =====
client.once("ready",()=>{
 console.log(`🤖 INZZ Bot 실행됨: ${client.user.tag}`);
});

// ===== 메인 =====
client.on("messageCreate",async(message)=>{
 if(message.author.bot||!message.guild) return;
 const msg=message.content.trim();
 const data=load();

 // 도움말
 if(msg==="!명령어"){
  return message.channel.send(
`📌 INZZ BOT

🎮 팀
!팀짜기 2

😈 재미
!칭찬 @닉
!조롱 @닉
!짤
!미션
!벌칙
!출석
!출석랭킹
!칭호
!브리핑`
);
 }

 if(msg.startsWith("!칭찬")){
  const u=message.mentions.users.first();
  if(!u) return message.reply("@닉 태그해");
  return message.channel.send(`✨ ${u} ${pick(PRAISE)}`);
 }

 if(msg.startsWith("!조롱")){
  const u=message.mentions.users.first();
  if(!u) return message.reply("@닉 태그해");
  return message.channel.send(`😈 ${u} ${pick(ROAST)}`);
 }

 if(msg==="!짤") return message.channel.send(pick(MEME));
 if(msg==="!미션") return message.channel.send("🎯 "+pick(MISSIONS));
 if(msg==="!벌칙") return message.channel.send("🎲 "+pick(PUNISH));

 // 출석
 if(msg==="!출석"){
  const id=message.author.id;
  const t=today();
  if(data.last[id]===t) return message.reply("오늘 이미 출석");
  data.attendance[id]=(data.attendance[id]||0)+1;
  data.last[id]=t;
  save(data);
  return message.channel.send(`출석완료 ${message.author} (${data.attendance[id]}회)`);
 }

 if(msg==="!출석랭킹"){
  const arr=Object.entries(data.attendance)
   .sort((a,b)=>b[1]-a[1]).slice(0,10);
  let txt="🏆 출석랭킹\n";
  arr.forEach((v,i)=> txt+=`${i+1}. <@${v[0]}> (${v[1]}회)\n`);
  return message.channel.send(txt);
 }

 if(msg==="!칭호"){
  const t=pick(TITLE);
  return message.channel.send(`🎖 ${message.author}\n오늘의 칭호: ${t}`);
 }

 if(msg==="!브리핑"){
  const vc=message.member.voice.channel;
  if(!vc) return message.reply("음성채널 들어가");
  const members=[...vc.members.values()].filter(m=>!m.user.bot);
  return message.channel.send(
`📋 브리핑
인원:${members.length}
멤버:${members.map(m=>m.displayName).join(", ")}
오늘승률: ${Math.floor(Math.random()*50+50)}%`
);
 }

 // ===== 팀짜기 =====
 if(msg.startsWith("!팀짜기")){
  const parts=msg.split(/\s+/);
  const teamCount=parseInt(parts[1],10);
  if(!teamCount||teamCount<2||teamCount>10) return message.reply("!팀짜기 2");

  const voiceChannel=message.member?.voice?.channel;
  if(!voiceChannel) return message.reply("음성채널 들어가");

  const pool=[...voiceChannel.members.values()]
   .filter(m=>!m.user.bot).map(m=>m.id);

  if(pool.length<teamCount) return message.reply("인원 부족");

  const shuffled=shuffle(pool);
  const teams=splitIntoTeamCount(shuffled,teamCount);

  let text=`🎲 랜덤팀 (${pool.length}명/${teamCount}팀)\n`;
  teams.forEach((t,i)=> text+=`\n팀${i+1}: ${mentions(t)}`);
  await message.channel.send(text);

  for(let i=0;i<teams.length;i++){
   const vc=await message.guild.channels.create({
    name:`INZZ-팀${i+1}`,
    type:ChannelType.GuildVoice,
    parent:VOICE_CATEGORY_ID||null,
   });
   await message.channel.send(`🎧 생성: ${vc}`);
  }
 }
});

client.login(process.env.DISCORD_TOKEN);